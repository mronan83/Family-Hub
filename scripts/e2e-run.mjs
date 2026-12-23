#!/usr/bin/env node
// [NFR-14][D-110] Runs e2e against a preview and decides the result (01 §9.5):
//
// 1. Runs the chosen specs once (all of them when none is named), then each burnt-in spec five times
//    in a row (--repeat-each=5): a burnt-in spec must pass all five.
// 2. While they run, probes the test database every 5 s (saying how much of a slow reading was the
//    database's own time) and the preview's /api/health and /api/health/db (its own way to the test
//    database) every 15 s, and keeps each reading that was slow or failed.
// 3. Classifies each failed test (scripts/e2e-infra.mjs). An infrastructure failure (a statement
//    timeout, a refused or reset connection, a 5xx from Supabase or the preview's gateway, or the
//    database or preview slow or down while it ran) re-runs once, that test only (its whole file when
//    the file is serial); its spec makes its own household afresh as it starts (D-137), so nothing is
//    loaded again first. An assertion failure never re-runs.
// 4. Writes what ran, each failure with its cause, re-runs, timings and any test with less than 3×
//    headroom under its time limit to the run summary. Exits 1 unless every test passed, first time
//    or on its one infrastructure re-run.
//
//   node scripts/e2e-run.mjs [--specs "a.spec.ts b.spec.ts"] [--burn-in "a.spec.ts"] [--summary FILE]
//                            [--reds FILE] [--findings FILE] [--results FILE]
//
// --reds writes each spec that ended red, with each red test's kind (infra or assertion) and cause,
// as JSON ([{ spec, tests: [{ test, kind, cause, then }] }]): the nightly run opens or updates one
// "E2E red on main: <spec>" issue from each (.github/workflows/e2e.yml). A run error or a pass that
// wrote no report is listed as the spec "set-up". --findings writes every failed test, those that
// passed on their re-run included, as the findings log's entries (scripts/e2e-findings.mjs, WP-98).
// --results writes every test's outcome, in run order, as JSON ([{ test, outcome, cause, then }],
// outcome pass, fail, infra or not run): the run on a pull request posts them on the PR (WP-143, D-169).
//
// Reads SUPABASE_DB_URL and E2E_BASE_URL (both optional: no probe without them),
// VERCEL_AUTOMATION_BYPASS_SECRET and GITHUB_STEP_SUMMARY.
import { spawn } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  classify,
  dbHealthReading,
  errorText,
  failureOf,
  healthReading,
  hookEnd,
  probeReading,
  redact,
  serverLogReadings,
  signInWords,
  waitingWords,
} from './e2e-infra.mjs';
import { entriesOf } from './e2e-findings.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BURN_IN = 5;

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? (process.argv[i + 1] ?? '') : undefined;
};
// Another config and its spec folder, for this script's own test (scripts/e2e-run.selftest.mjs).
const CONFIG = arg('--config') ?? 'e2e';
const SPECS = arg('--dir') ?? join(ROOT, 'e2e/tests');
const words = (s) => (s ?? '').split(/\s+/).filter(Boolean);

/** Readings of the test database and the preview that were slow or failed: [{ at, what }]. */
export function startProbe({
  db = process.env.SUPABASE_DB_URL,
  base = process.env.E2E_BASE_URL,
} = {}) {
  const degraded = [];
  const notes = [];
  const bad = (what) => degraded.push({ at: Date.now(), what });
  const timers = [];
  let psql;
  let pending = null;

  const open = () => {
    psql = spawn('psql', [db, '-X', '-A', '-t', '-q'], { stdio: ['pipe', 'pipe', 'pipe'] });
    psql.stdin.write("set statement_timeout = '10s';\n");
    let out = '';
    psql.stdout.on('data', (d) => {
      out += d;
      let nl;
      while ((nl = out.indexOf('\n')) >= 0) {
        const line = out.slice(0, nl).trim();
        out = out.slice(nl + 1);
        if (line.startsWith('probe') && pending !== null) {
          const ms = Date.now() - pending;
          pending = null;
          // [NFR-12-a] The query's own time, from inside it: the rest is the way to the database.
          const reading = probeReading(ms, Number(line.split(' ')[2]));
          if (reading) bad(reading);
        }
      }
    });
    psql.stderr.on('data', (d) => {
      const text = String(d).trim().split('\n')[0];
      if (text) bad(`the test database: ${text}`);
      pending = null;
    });
    psql.on('exit', () => {
      psql = null;
      pending = null;
    });
    psql.stdin.on('error', () => {});
  };

  if (db) {
    open();
    timers.push(
      setInterval(() => {
        if (pending !== null) {
          bad('the test database did not answer a probe within 5 s');
          pending = null;
        }
        if (!psql) {
          bad('the probe lost its connection to the test database');
          open();
        }
        pending = Date.now();
        psql.stdin.write(
          "select 'probe ' || count(*) || ' ' || round(extract(epoch from clock_timestamp() - statement_timestamp()) * 1000) from pg_class;\n",
        );
      }, 5_000),
    );
  } else notes.push('no test database probe (SUPABASE_DB_URL not set)');

  if (base) {
    const headers = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
      ? { 'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET }
      : {};
    timers.push(
      setInterval(async () => {
        try {
          const at = Date.now();
          const r = await fetch(new URL('/api/health', base), {
            headers,
            signal: AbortSignal.timeout(10_000),
          });
          await r.arrayBuffer();
          const reading = healthReading(r.status, Date.now() - at);
          if (reading) bad(reading);
        } catch (e) {
          bad(
            `the preview did not answer /api/health (${e.name === 'TimeoutError' ? 'in 10 s' : e.message})`,
          );
        }
        // [NFR-12-c] The preview's own way to the test database, which every save takes (WP-113).
        try {
          const r = await fetch(new URL('/api/health/db', base), {
            headers,
            signal: AbortSignal.timeout(10_000),
          });
          const body = await r.json().catch(() => null);
          const reading = dbHealthReading(r.status, body);
          if (reading) bad(reading);
        } catch (e) {
          bad(
            `the preview did not answer /api/health/db (${e.name === 'TimeoutError' ? 'in 10 s' : e.message})`,
          );
        }
      }, 15_000),
    );
  } else notes.push('no preview probe (E2E_BASE_URL not set)');

  // [NFR-12-g] The preview's own server errors (WP-119). A page the preview renders on the server
  // fails there when Supabase answers it 5xx, and the browser sees only the error page (#183: "502
  // Bad Gateway" to Insights' household lookup). So once a minute, and once more before each verdict
  // (flush()), the run reads the preview's error-level runtime log with the Vercel CLI the job
  // installs (Hobby keeps an hour of it), and each error naming the infrastructure is a bad reading
  // at its own time. Each read starts a minute before the last one ended, for lines that arrive late.
  const token = process.env.VERCEL_TOKEN;
  let readLogs = async () => {};
  if (base && token) {
    const seen = new Set();
    let from = Date.now();
    let reads = 0;
    let lines = 0;
    let named = 0;
    let failures = 0;
    let firstFailure = '';
    let pendingRead = null;
    const hide = (text) => redact(text).split(token).join('***');
    readLogs = () => {
      if (pendingRead) return pendingRead;
      const until = Date.now();
      pendingRead = new Promise((resolve) => {
        const args = ['logs', base, '--since', new Date(from - 60_000).toISOString()];
        args.push('--level', 'error', '--json', '--limit', '100', '--token', token);
        const child = spawn('vercel', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        let err = '';
        child.stdout.on('data', (d) => (out += d));
        child.stderr.on('data', (d) => (err += d));
        const timer = setTimeout(() => child.kill(), 30_000);
        let finished = false;
        const done = (ok, why) => {
          if (finished) return; // 'error' and 'close' can both come
          finished = true;
          clearTimeout(timer);
          if (ok) {
            reads += 1;
            from = until;
            lines += out.split('\n').filter((l) => l.trim().startsWith('{')).length;
            const found = serverLogReadings(out, seen);
            named += found.length;
            degraded.push(...found);
          } else {
            failures += 1;
            firstFailure ||= hide(why).split('\n').find(Boolean)?.slice(0, 160) ?? '';
          }
          pendingRead = null;
          resolve();
        };
        child.on('error', (e) => done(false, e.message));
        child.on('close', (code) => done(code === 0, err || `exit ${code}`));
      });
      return pendingRead;
    };
    timers.push(setInterval(() => void readLogs(), 60_000));
    notes.push(() =>
      failures
        ? `the preview's error log: read ${reads} time(s), ${failures} read(s) failed (${firstFailure}); ${named} error(s) naming the infrastructure`
        : `the preview's error log: read ${reads} time(s), ${lines} error line(s) (overlapping reads count again), ${named} naming the infrastructure`,
    );
  } else notes.push("no read of the preview's error log (E2E_BASE_URL or VERCEL_TOKEN not set)");

  return {
    degraded,
    notes,
    /** [NFR-12-g] Reads the preview's error log up to now, before a verdict is made from it. */
    flush: () => readLogs(),
    stop() {
      for (const t of timers) clearInterval(t);
      psql?.stdin.end();
      psql?.kill();
    },
  };
}

/**
 * [NFR-12-v] A spec, or a spec:line, as a Playwright filter that names that file only. Playwright
 * matches a filter anywhere in a file's path, so `meals.spec.ts` alone also ran `board-meals.spec.ts`
 * (WP-143's dry run); a leading `/` anchors it at the file name. Flags pass through.
 */
export function exact(arg) {
  return arg.startsWith('-') || arg.startsWith('/') ? arg : `/${arg}`;
}

/** Runs Playwright; resolves with its JSON report (or null if it wrote none). */
function playwright(args, label, dir) {
  const json = join(dir, `${label}.json`);
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn('pnpm', ['exec', 'playwright', 'test', '-c', CONFIG, ...args.map(exact)], {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, E2E_JSON: json },
    });
    child.on('exit', (code) => {
      const report = existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')) : null;
      resolve({ label, code, report, ms: Date.now() - started, end: Date.now() });
    });
  });
}

/** Every test result in a report: [{ file, line, title, test, result }]. */
export function resultsOf(report) {
  const out = [];
  const visit = (suite, path) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        for (const result of test.results ?? []) {
          out.push({
            file: spec.file,
            line: spec.line,
            title: [...path, spec.title].filter(Boolean).join(' › '),
            test,
            result,
          });
        }
        if (!test.results?.length) {
          out.push({
            file: spec.file,
            line: spec.line,
            title: [...path, spec.title].join(' › '),
            test,
            result: null,
          });
        }
      }
    }
    for (const s of suite.suites ?? []) visit(s, s.file === s.title ? path : [...path, s.title]);
  };
  for (const s of report?.suites ?? []) visit(s, []);
  return out;
}

const failed = (r) => r.result && ['failed', 'timedOut', 'interrupted'].includes(r.result.status);
const notRun = (r) =>
  !r.result || (r.result.status === 'skipped' && r.test.expectedStatus !== 'skipped');
const serial = (file) => /mode:\s*'serial'/.test(readFileSync(join(SPECS, file), 'utf8'));
const limitOf = (r) => {
  const a = [...(r.result?.annotations ?? []), ...(r.test.annotations ?? [])].find(
    (x) => x.type === 'limit',
  );
  return a ? Number(a.description) : null;
};
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
const mins = (ms) =>
  `${Math.floor(ms / 60_000)}:${String(Math.round((ms % 60_000) / 1000)).padStart(2, '0')}`;

/**
 * [NFR-12-x] Where a test's time went, in words: its steps (`test.step`) from the slowest, those
 * of a second or more and five at most, then what ran outside any step (signing in, set-up, the
 * put-back). '' for a test with no steps. So a test near its limit says which part of it is slow.
 */
export function timeIn(result) {
  const steps = (result?.steps ?? []).filter((s) => typeof s.duration === 'number');
  if (!steps.length) return '';
  const inSteps = steps.reduce((sum, s) => sum + s.duration, 0);
  const parts = [...steps]
    .sort((a, b) => b.duration - a.duration)
    .filter((s) => s.duration >= 1000)
    .slice(0, 5)
    .map((s) => `${s.title.replace(/\|/g, '\\|')} ${secs(s.duration)}`);
  const outside = result.duration - inSteps;
  if (outside >= 1000) parts.push(`outside its steps ${secs(outside)}`);
  return parts.join('; ');
}

/** Each failed test in a pass's results, classified: [{ ...result, verdict }]. */
export function failuresIn(results, degraded) {
  return results.filter(failed).map((r) => ({
    ...r,
    verdict: classify(
      failureOf(
        r.result,
        r.test,
        hookEnd(
          r,
          results.filter((o) => o.pass === r.pass),
          r.passEnd ?? null,
        ),
      ),
      degraded,
    ),
  }));
}

/**
 * Settles each failure against its one re-run (rerun: Map "file:line" -> result): sets `after` on
 * each infrastructure failure, and returns the ones that ended red. An assertion failure is red.
 */
export function settle(failures, rerun, degraded) {
  const reds = [];
  for (const f of failures) {
    if (f.verdict.kind === 'assertion') {
      reds.push(f);
      continue;
    }
    const second = rerun.get(`${f.file}:${f.line}`);
    if (!second || failed(second) || notRun(second)) {
      const why =
        second && failed(second)
          ? classify(
              failureOf(
                second.result,
                second.test,
                hookEnd(second, [...rerun.values()], second.passEnd ?? null),
              ),
              degraded,
            )
          : null;
      f.after =
        !second || notRun(second)
          ? 'did not run again'
          : `failed again: ${why.kind === 'infra' ? why.cause : 'assertion failure'}`;
      reds.push(f);
    } else f.after = `passed on its re-run (${secs(second.result.duration)})`;
  }
  return reds;
}

/**
 * [NFR-12-m] What the infrastructure failures re-run: each test on its own, or its whole file when the
 * file is serial or a hook's failure left tests of it not run in that pass (WP-128: a beforeAll's
 * pairing failed, and the file's other tests were counted red without a re-run). `whole`: those files.
 */
export function rerunPlan(infra, results, isSerial = serial) {
  const whole = new Set(
    infra
      .filter(
        (f) =>
          isSerial(f.file) ||
          results.some((r) => r.file === f.file && r.pass === f.pass && notRun(r)),
      )
      .map((f) => f.file),
  );
  const units = [
    ...new Set(infra.map((f) => (whole.has(f.file) ? f.file : `${f.file}:${f.line}`))),
  ];
  return { whole, units };
}

/**
 * [NFR-12-m] The tests that did not run, settled against their file's re-run: one in a file re-run
 * whole is not run only if it did not run again either; one that failed then is red, with its cause.
 * `notRunReds`: those, as failures settle() would leave them.
 */
export function settleNotRun(results, rerun, whole, degraded) {
  const skipped = [];
  const notRunReds = [];
  for (const r of results.filter(notRun)) {
    const second = whole.has(r.file) ? rerun.get(`${r.file}:${r.line}`) : null;
    if (!second || notRun(second)) skipped.push(r);
    else if (failed(second)) {
      const verdict = classify(
        failureOf(
          second.result,
          second.test,
          hookEnd(second, [...rerun.values()], second.passEnd ?? null),
        ),
        degraded,
      );
      notRunReds.push({
        ...second,
        verdict,
        after: `did not run first; failed on its file's re-run (${verdict.kind})`,
      });
    }
  }
  return { skipped, notRunReds };
}

/**
 * A failure's cause in words: the infrastructure it names, or the assertion's first line, with what
 * the test's browser was still waiting for from the preview when it ended (NFR-12-d), if anything.
 */
export function causeOf(f) {
  if (f.verdict.kind === 'infra') return f.verdict.cause;
  const first = errorText(f.result.errors?.[0] ?? f.result.error)
    .split('\n')[0]
    .slice(0, 160);
  const waiting = waitingWords(
    [...(f.result.annotations ?? []), ...(f.test?.annotations ?? [])]
      .filter((a) => a.type === 'waiting')
      .flatMap((a) => {
        try {
          return [JSON.parse(a.description)];
        } catch {
          return [];
        }
      }),
  );
  return waiting ? `${first}; ${waiting}` : first;
}

/**
 * [NFR-12-s] Every test's outcome, once each, in the order the run met it (WP-143, D-169): `pass`
 * (first time, or on its one infrastructure re-run, whose cause `then` names), `fail` (an assertion
 * failure, red), `infra` (red after its infrastructure re-run) or `not run`. Causes go through redact().
 */
export function outcomesOf(results, failures, reds, skipped) {
  const key = (r) => `${r.file}:${r.line} ${r.title}`;
  const out = new Map();
  for (const r of results) {
    if (!out.has(key(r))) out.set(key(r), { test: key(r), outcome: 'pass', cause: '', then: '' });
  }
  const red = new Set(reds.map(key));
  for (const f of [...failures, ...reds]) {
    const cause = redact(causeOf(f));
    out.set(
      key(f),
      red.has(key(f))
        ? {
            test: key(f),
            outcome: f.verdict.kind === 'infra' ? 'infra' : 'fail',
            cause,
            then: f.after ?? 'red: not re-run',
          }
        : { test: key(f), outcome: 'pass', cause, then: f.after ?? '' },
    );
  }
  for (const r of skipped)
    out.set(key(r), { test: key(r), outcome: 'not run', cause: 'did not run', then: '' });
  return [...out.values()];
}

async function main() {
  const specs = words(arg('--specs'));
  const burnIn = words(arg('--burn-in'));
  const dir = mkdtempSync(join(tmpdir(), 'e2e-run-'));
  const started = Date.now();
  const probe = startProbe();
  const lines = [];
  const say = (s = '') => lines.push(s);

  // 1. The chosen specs once, then the burnt-in ones five times each.
  const all = readdirSync(SPECS).filter((f) => f.endsWith('.spec.ts'));
  const once = (specs.length ? specs : all).filter((s) => !burnIn.includes(s));
  const passes = [];
  if (once.length)
    passes.push(await playwright(specs.length || burnIn.length ? once : [], 'run', dir));
  if (burnIn.length) {
    passes.push(await playwright([...burnIn, `--repeat-each=${BURN_IN}`], 'burn-in', dir));
  }

  const results = passes.flatMap((p) =>
    resultsOf(p.report).map((r) => ({ ...r, pass: p.label, passEnd: p.end })),
  );
  await probe.flush();
  const failures = failuresIn(results, probe.degraded);
  const globalErrors = passes.flatMap((p) =>
    (p.report?.errors ?? []).map((e) => redact(e.message ?? String(e))),
  );
  const missingReport = passes.filter((p) => !p.report);

  // 2. Infrastructure failures re-run once: that test, or its whole file when the file is serial or
  // a hook's failure left tests of it not run (rerunPlan).
  const infra = failures.filter((f) => f.verdict.kind === 'infra');
  const rerun = new Map();
  const { whole, units } = rerunPlan(infra, results);
  if (infra.length) {
    const again = await playwright(units, 'rerun', dir);
    for (const r of resultsOf(again.report).map((x) => ({ ...x, passEnd: again.end }))) {
      const key = `${r.file}:${r.line}`;
      const prev = rerun.get(key);
      if (!prev || failed(r)) rerun.set(key, r);
    }
    if (!again.report) missingReport.push(again);
    await probe.flush();
  }
  probe.stop();

  // 3. The verdict.
  const { skipped, notRunReds } = settleNotRun(results, rerun, whole, probe.degraded);
  const reds = [...settle(failures, rerun, probe.degraded), ...notRunReds];
  const passed = results.filter((r) => r.result?.status === 'passed').length;
  const green = !reds.length && !globalErrors.length && !missingReport.length && !skipped.length;

  say(`## e2e: ${green ? 'green' : 'red'}`);
  say();
  say('| | |');
  say('|---|---|');
  say(
    `| Specs | ${specs.length ? `${specs.length} of ${all.length} (named)` : `all ${all.length}`} |`,
  );
  if (burnIn.length) say(`| Burn-in | ${burnIn.join(', ')}, ${BURN_IN} runs each |`);
  say(
    `| Tests | ${passed} passed, ${failures.length} failed (${infra.length} infrastructure, ${failures.length - infra.length} assertion), ${failures.filter((f) => f.after?.startsWith('passed')).length} passed on a re-run, ${skipped.length} did not run |`,
  );
  say(`| Re-runs | ${infra.length ? `${rerun.size} test(s), once each` : 'none'} |`);
  say(`| Time | ${mins(Date.now() - started)} |`);
  // [NFR-14-z][D-137] Each spec signs in to its own household, so the run's sign-ins are counted.
  const signIns = signInWords(
    [...results, ...rerun.values()].flatMap((r) => [
      ...(r.result?.annotations ?? []),
      ...(r.test.annotations ?? []),
    ]),
  );
  say(`| Sign-ins | ${signIns ?? 'none'} |`);
  say(
    `| Probe | ${probe.degraded.length ? `${probe.degraded.length} slow or failed reading(s)` : 'the test database and the preview answered every probe in time'} |`,
  );
  if (failures.length) {
    say();
    say('### Failures');
    say();
    say('| Test | Kind | Cause | Then |');
    say('|---|---|---|---|');
    for (const f of [...failures, ...notRunReds]) {
      const first = errorText(f.result.errors?.[0] ?? f.result.error)
        .split('\n')[0]
        .replace(/\|/g, '\\|');
      say(
        `| ${f.file}:${f.line} ${f.title.replace(/\|/g, '\\|')} | ${f.verdict.kind} | ${f.verdict.kind === 'infra' ? f.verdict.cause : first.slice(0, 160)} | ${f.after ?? 'red: not re-run'} |`,
      );
    }
  }
  for (const e of globalErrors) say(`\nRun error: ${e.split('\n')[0]}`);
  for (const p of missingReport) say(`\nThe ${p.label} pass wrote no report (exit ${p.code}).`);
  if (skipped.length) {
    say();
    say(`### Did not run (${skipped.length})`);
    for (const r of skipped.slice(0, 20)) say(`- ${r.file}:${r.line} ${r.title}`);
  }
  if (probe.degraded.length) {
    say();
    say('### Probe readings that were slow or failed');
    // [NFR-12-m] Every one: a red's cause may be the 21st (WP-128: run 297's 16:56:55 was not shown).
    for (const d of probe.degraded)
      say(`- ${new Date(d.at).toISOString().slice(11, 19)} UTC: ${d.what}`);
  }
  const timed = results.filter((r) => r.result && r.result.status === 'passed');
  const tight = timed.filter((r) => limitOf(r) && r.result.duration * 3 > limitOf(r));
  if (tight.length) {
    say();
    say('### Under 3× headroom (time taken × 3 is over the test’s limit)');
    // [NFR-12-x] With where its time went, so the report says why, not only how long.
    for (const r of tight) {
      say(`- ${r.file}:${r.line} ${r.title}: ${secs(r.result.duration)} of ${secs(limitOf(r))}`);
      if (timeIn(r.result)) say(`  - ${timeIn(r.result)}`);
    }
  }
  say();
  say('<details><summary>Slowest tests</summary>');
  say();
  for (const r of [...timed].sort((a, b) => b.result.duration - a.result.duration).slice(0, 15)) {
    say(
      `- ${secs(r.result.duration)}${limitOf(r) ? ` of ${secs(limitOf(r))}` : ''}: ${r.file}:${r.line} ${r.title}`,
    );
    if (timeIn(r.result)) say(`  - ${timeIn(r.result)}`);
  }
  say();
  say('</details>');
  for (const n of probe.notes) say(`\n_${typeof n === 'function' ? n() : n}_`);

  const text = `${lines.join('\n')}\n`;
  process.stdout.write(`\n${text}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  const file = arg('--summary');
  if (file) writeFileSync(file, text);
  const redsFile = arg('--reds');
  if (redsFile) {
    const bySpec = new Map();
    const add = (spec, entry) => bySpec.set(spec, [...(bySpec.get(spec) ?? []), entry]);
    for (const f of reds) {
      add(f.file, {
        test: `${f.file}:${f.line} ${f.title}`,
        kind: f.verdict.kind,
        cause: causeOf(f),
        then: f.after ?? 'red: not re-run',
      });
    }
    for (const r of skipped) {
      add(r.file, {
        test: `${r.file}:${r.line} ${r.title}`,
        kind: 'not run',
        cause: 'did not run',
        then: '',
      });
    }
    for (const e of globalErrors) {
      add('set-up', { test: 'the run', kind: 'run error', cause: e.split('\n')[0], then: '' });
    }
    for (const p of missingReport) {
      add('set-up', {
        test: `the ${p.label} pass`,
        kind: 'run error',
        cause: `wrote no report (exit ${p.code})`,
        then: '',
      });
    }
    writeFileSync(redsFile, JSON.stringify([...bySpec].map(([spec, tests]) => ({ spec, tests }))));
  }
  const resultsFile = arg('--results');
  if (resultsFile)
    writeFileSync(resultsFile, JSON.stringify(outcomesOf(results, failures, reds, skipped)));
  const findingsFile = arg('--findings');
  if (findingsFile) {
    const entries = entriesOf({
      failures: [...failures, ...notRunReds].map((f) => ({ ...f, cause: causeOf(f) })),
      notRun: skipped,
      runErrors: [
        ...globalErrors.map((e) => ({ test: 'the run', cause: e.split('\n')[0] })),
        ...missingReport.map((p) => ({
          test: `the ${p.label} pass`,
          cause: `wrote no report (exit ${p.code})`,
        })),
      ],
    });
    writeFileSync(findingsFile, JSON.stringify(entries));
  }
  process.exit(green ? 0 : 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
