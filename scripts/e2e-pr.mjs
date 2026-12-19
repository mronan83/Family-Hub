#!/usr/bin/env node
// [NFR-12][WP-143][D-169] e2e on a pull request, on request: Actions → e2e → Run workflow, with the
// PR's number (.github/workflows/e2e.yml, the `pr-*` jobs). A worker whose PR changes a spec under
// e2e/tests/ starts it once before asking the owner to approve (.claude/skills/deliver/SKILL.md).
// It is never a required check and never blocks a merge or a deploy (D-108).
//
//   node scripts/e2e-pr.mjs plan      decide what runs, or why nothing does; then wait in line
//   node scripts/e2e-pr.mjs comment   post or update the one result comment on the PR
//   node scripts/e2e-pr.mjs load      one reading of the test database's activity counters
//   node scripts/e2e-pr.mjs measure BEFORE AFTER STARTED   the run's time and load, in words
//
// plan reads only GitHub's API and the test database's migration history: it runs none of the PR's
// code. It refuses a fork's PR (its code never reaches the test database's credentials), a closed PR,
// a head with no ready Vercel preview, a preview environment holding the Supabase secret key or the
// job signing secret, and a PR whose own migration is not on the test database unless the owner said
// so (D-169: `apply_migrations`). It runs only the specs the PR adds or changes under e2e/tests/, each
// with its own household (D-137). It never resets the test database: only scripts/preview-db.sh does.
// Then it waits until every e2e run started before it has finished, so it joins the `demo-family`
// group only when nothing waits there: GitHub cancels a waiting job when a newer one joins.
//
// Reads REPO, PR, RUN_ID, REF, APPLY_MIGRATIONS, SUPABASE_DB_URL, VERCEL_TOKEN, VERCEL_ORG_ID,
// VERCEL_PROJECT_ID and GITHUB_OUTPUT (plan); REPO, PR, RUN_URL, PLAN, E2E, RESULTS, SUMMARY and
// MEASURED (comment): RESULTS is the e2e job's outcomes as JSON (scripts/e2e-run.mjs --results). Calls `gh api` (GH_TOKEN).
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { redact } from './e2e-infra.mjs';

/** The hidden line that marks the one comment this workflow keeps on a PR. */
export const MARKER = '<!-- e2e-on-pr (WP-143) -->';

/** Keys a preview must never hold (D-37, D-85). */
export const FORBIDDEN = ['SUPABASE_SECRET_KEY', 'JOB_SIGNING_SECRET'];

/** [NFR-12-o] Why this PR may not run at all, or null. */
export function prRefusal({ pr, repo }) {
  if (!pr) return 'No such pull request.';
  if (pr.state !== 'open') return `PR #${pr.number} is ${pr.state}: only an open PR runs.`;
  if (pr.head?.repo?.full_name !== repo)
    return `PR #${pr.number} comes from a fork (${pr.head?.repo?.full_name ?? 'a deleted repository'}): its code never runs with the test database's credentials (D-48).`;
  return null;
}

/**
 * [NFR-12-n] The PR's files under e2e/tests/: the specs it adds or changes run; removed specs and
 * other files there don't. files: [{ filename, status }] from the PR's files.
 */
export function specsOf(files) {
  const run = [];
  const removed = [];
  const other = [];
  for (const f of files) {
    const m = /^e2e\/tests\/([^/]+\.spec\.ts)$/.exec(f.filename);
    if (!f.filename.startsWith('e2e/tests/')) continue;
    if (!m) other.push(f.filename);
    else if (f.status === 'removed') removed.push(m[1]);
    else run.push(m[1]);
  }
  return { run: run.sort(), removed, other };
}

/**
 * [NFR-12-n] A spec runs on its own household (D-137): it calls ownHousehold(), or it is
 * auth.spec.ts, which tests the demo family's sign-ins themselves and writes nothing.
 */
export function ownsItsData(name, text) {
  return name === 'auth.spec.ts' || /\bownHousehold\s*\(/.test(text);
}

/**
 * [NFR-12-p] The head's migrations the test database lacks, split into the PR's own (added by the
 * PR) and main's (merged since the last nightly reset). headFiles: migration file names at the head;
 * applied: versions in supabase_migrations.schema_migrations; prAdded: file names the PR adds.
 */
export function migrationPlan({ headFiles, applied, prAdded }) {
  const have = new Set(applied.map(String));
  const own = new Set(prAdded);
  const pending = headFiles.filter((f) => /^\d{14}_/.test(f) && !have.has(f.slice(0, 14))).sort();
  return {
    prPending: pending.filter((f) => own.has(f)),
    mainPending: pending.filter((f) => !own.has(f)),
  };
}

/** [NFR-12-p] Why the PR's own migrations stop the run, or null (D-169). */
export function migrationRefusal({ prPending, allowed }) {
  if (!prPending.length || allowed) return null;
  return `This PR adds ${prPending.length === 1 ? 'a migration' : `${prPending.length} migrations`} the test database doesn't have (${prPending.join(', ')}). D-169: it runs only when the owner says so. With their word, start it again with "apply_migrations" ticked; the next nightly run's reset puts the test database back to main's migrations.`;
}

/** [NFR-12-t] Keys of the project's preview environment a preview must never hold. envs: Vercel's. */
export function previewKeys(envs) {
  return [
    ...new Set(
      envs
        .filter((e) => FORBIDDEN.includes(e.key))
        .filter((e) => [e.target ?? []].flat().includes('preview'))
        .map((e) => e.key),
    ),
  ];
}

/**
 * [NFR-12-q] The e2e runs this one waits for: every run of the workflow started before it that has
 * not finished. Waiting only for earlier runs keeps two runs on PRs from waiting on each other.
 */
export function earlier(runs, self) {
  return runs.filter((r) => Number(r.id) < Number(self) && r.status !== 'completed');
}

/** [NFR-12-o] The Vercel preview of exactly this commit, built by Vercel's Git integration. */
export function previewOf(deployments) {
  const ok = deployments
    .filter((d) => d.environment === 'Preview' && d.creator === 'vercel[bot]')
    .find((d) => d.state === 'success' && d.url);
  return ok?.url ?? null;
}

const OUTCOME = { pass: 'pass', fail: 'fail', infra: 'infra', 'not run': 'not run' };
const cell = (s) =>
  String(s ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ');

/**
 * [NFR-12-r] The one comment's body: the verdict, each test with pass, fail or infra, and the run.
 * plan: { verdict: 'run' | 'refused' | 'nothing', why, sha, specs, notRun, ref, mainPending, prPending };
 * e2e: the e2e job's result (success, failure, cancelled, skipped); results: [{ test, outcome, cause, then }];
 * summary: the run summary, shown only when there are no results (a PR's older e2e-run.mjs).
 */
export function commentBody({ plan, e2e, results, runUrl, measured, summary }) {
  const lines = [MARKER, ''];
  const sha = plan.sha ? ` on \`${plan.sha.slice(0, 7)}\`` : '';
  const head = (s) => lines.push(`### e2e on this PR${sha}: ${s}`, '');
  if (plan.verdict === 'refused') head('not run');
  else if (plan.verdict === 'nothing') head('nothing to run');
  else if (e2e === 'cancelled') head('cancelled');
  else if (!results?.length && summary) head(/## e2e: green/.test(summary) ? 'green' : 'red');
  else if (!results?.length) head('not finished');
  else {
    const reds = results.filter((r) => r.outcome !== 'pass').length;
    head(
      reds
        ? `red (${reds} of ${results.length} tests)`
        : `green (${results.length} of ${results.length} tests)`,
    );
  }
  if (plan.why) lines.push(plan.why, '');
  if (plan.verdict === 'run' && e2e === 'cancelled')
    lines.push(
      'The run was cancelled before it finished, by hand or by another job joining the `demo-family` group. Start it again: Actions → e2e → Run workflow, with this PR number.',
      '',
    );
  else if (plan.verdict === 'run' && !results?.length && summary)
    lines.push(
      "No per-test results: this PR's `scripts/e2e-run.mjs` predates `--results` (merge main into it). Its run summary:",
      '',
      '<details><summary>The run summary</summary>',
      '',
      redact(summary),
      '',
      '</details>',
      '',
    );
  else if (plan.verdict === 'run' && !results?.length)
    lines.push('The run ended before the specs reported; see the run for the failing step.', '');
  if (results?.length) {
    lines.push('| Test | Result | Cause | Then |', '|---|---|---|---|');
    for (const r of results)
      lines.push(
        `| ${cell(r.test)} | ${OUTCOME[r.outcome] ?? cell(r.outcome)} | ${cell(redact(r.cause)) || '—'} | ${cell(r.then) || '—'} |`,
      );
    lines.push('');
  }
  const facts = [];
  if (plan.specs?.length) facts.push(`Specs: ${plan.specs.map((s) => `\`${s}\``).join(', ')}`);
  for (const n of plan.notRun ?? []) facts.push(`Not run: ${n}`);
  if (plan.mainPending?.length)
    facts.push(
      `Applied main's migrations the test database lacked: ${plan.mainPending.join(', ')}`,
    );
  if (plan.prPending?.length && plan.verdict === 'run')
    facts.push(
      `Applied this PR's migrations at the owner's word (D-169): ${plan.prPending.join(', ')}`,
    );
  if (plan.ref && plan.ref !== 'refs/heads/main')
    facts.push(`The workflow came from \`${plan.ref.replace(/^refs\/heads\//, '')}\`, not main.`);
  if (measured) facts.push(measured);
  for (const f of facts) lines.push(`- ${f}`);
  if (facts.length) lines.push('');
  lines.push(
    `[The run](${runUrl}). Not a required check: it never blocks a merge or a deploy (D-108). Re-running it updates this comment.`,
  );
  return `${lines.join('\n')}\n`;
}

/** The test database's counters for its activity: one line, `transactions written fetched`. */
export const LOAD_SQL =
  'select xact_commit + xact_rollback, tup_inserted + tup_updated + tup_deleted, tup_fetched from pg_stat_database where datname = current_database()';

/**
 * [NFR-12-r] The run's time and its load on the test database, in words, from two readings of
 * LOAD_SQL taken before the migrations and after the specs. Counts are the whole test database's
 * over that time; nothing else runs e2e then, but a preview someone has open adds to them.
 */
export function measuredWords(before, after, started, now) {
  const nums = (s) =>
    String(s ?? '')
      .trim()
      .split(/[\s|]+/)
      .map(Number);
  const [t0, w0, f0] = nums(before);
  const [t1, w1, f1] = nums(after);
  const parts = [];
  if (started && now) {
    const s = Math.max(0, Math.round(now - Number(started)));
    parts.push(`the specs took ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  }
  if ([t0, w0, f0, t1, w1, f1].every(Number.isFinite) && nums(before).length === 3)
    parts.push(
      `the test database did ${(t1 - t0).toLocaleString('en')} transactions, wrote ${(w1 - w0).toLocaleString('en')} rows and read ${(f1 - f0).toLocaleString('en')} meanwhile`,
    );
  return parts.length ? `Measured: ${parts.join('; ')}.` : '';
}

/** [NFR-12-r] The comment to update: this workflow's own, by its marker. */
export function ourComment(comments) {
  return comments.find((c) => c.body?.startsWith(MARKER)) ?? null;
}

// ---- GitHub, Vercel and the database ----

function gh(args, input) {
  const r = spawnSync('gh', ['api', ...args], { encoding: 'utf8', input });
  if (r.status !== 0) throw new Error(`gh api ${args[0]}: ${r.stderr.trim()}`);
  return r.stdout ? JSON.parse(r.stdout) : null;
}

/** Every page of a list endpoint (100 a page; --paginate can stop after the first). */
function all(path) {
  const out = [];
  for (let page = 1; page < 50; page++) {
    const got = gh([`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`]);
    out.push(...got);
    if (got.length < 100) break;
  }
  return out;
}

function psql(sql) {
  const r = spawnSync('psql', [process.env.SUPABASE_DB_URL, '-X', '-A', '-t', '-q', '-c', sql], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(`the test database: ${redact(r.stderr.trim())}`);
  return r.stdout.trim();
}

async function vercelEnvs() {
  const { VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID } = process.env;
  const r = await fetch(
    `https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/env?teamId=${VERCEL_ORG_ID}`,
    { headers: { authorization: `Bearer ${VERCEL_TOKEN}` } },
  );
  if (!r.ok) throw new Error(`Vercel's project environment answered ${r.status}`);
  return (await r.json()).envs ?? [];
}

function deploymentsOf(repo, sha) {
  return gh([`repos/${repo}/deployments?sha=${sha}&per_page=20`]).map((d) => {
    const s = gh([`repos/${repo}/deployments/${d.id}/statuses?per_page=1`])[0];
    return {
      environment: d.environment,
      creator: d.creator?.login,
      state: s?.state,
      url: s?.environment_url,
    };
  });
}

function output(values) {
  const text = Object.entries(values)
    .map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join('\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${text}\n`);
  console.log(text);
}

async function plan() {
  const { REPO, PR, RUN_ID, REF } = process.env;
  const allowed = process.env.APPLY_MIGRATIONS === 'true';
  const base = { verdict: 'refused', ref: REF, sha: '' };
  const refuse = (why, more = {}) => {
    const p = { ...base, ...more, why };
    console.log(`::notice::${why}`);
    output({ verdict: p.verdict, plan: p });
  };

  if (!/^\d+$/.test(PR ?? '')) return refuse(`"${PR}" is not a PR number.`);
  let pr;
  try {
    pr = gh([`repos/${REPO}/pulls/${PR}`]);
  } catch {
    pr = null;
  }
  const why = prRefusal({ pr, repo: REPO });
  if (why) return refuse(why);
  const sha = pr.head.sha;

  const files = all(`repos/${REPO}/pulls/${PR}/files`);
  const { run, removed, other } = specsOf(files);
  const notRun = [
    ...removed.map((s) => `\`${s}\` (removed)`),
    ...other.map((f) => `\`${f}\` (not a spec)`),
  ];
  const specs = [];
  for (const s of run) {
    const file = gh([`repos/${REPO}/contents/e2e/tests/${s}?ref=${sha}`]);
    const text = Buffer.from(file.content, 'base64').toString('utf8');
    if (ownsItsData(s, text)) specs.push(s);
    else
      notRun.push(
        `\`${s}\` (no household of its own, D-137: it would write to the demo family that previews share)`,
      );
  }
  if (!specs.length)
    return refuse(
      run.length
        ? 'No changed spec has a household of its own (D-137).'
        : 'This PR changes no spec under `e2e/tests/`: the nightly run covers it.',
      { verdict: 'nothing', sha, notRun },
    );

  // The preview: Vercel's own build of this commit, given up to 10 minutes to be ready.
  let url = null;
  for (let i = 0; i < 20 && !url; i++) {
    url = previewOf(deploymentsOf(REPO, sha));
    if (!url) await delay(30_000);
  }
  if (!url)
    return refuse(`No ready Vercel preview of \`${sha.slice(0, 7)}\` after 10 minutes.`, {
      sha,
      specs,
      notRun,
    });
  const held = previewKeys(await vercelEnvs());
  if (held.length)
    return refuse(
      `The preview environment holds ${held.join(' and ')}: a preview must never (D-37, D-85). Nothing ran.`,
      { sha, specs, notRun },
    );

  const headFiles = gh([`repos/${REPO}/contents/supabase/migrations?ref=${sha}`]).map(
    (f) => f.name,
  );
  const applied = psql('select version from supabase_migrations.schema_migrations')
    .split('\n')
    .filter(Boolean);
  const prAdded = files
    .filter((f) => f.status === 'added' && f.filename.startsWith('supabase/migrations/'))
    .map((f) => f.filename.slice('supabase/migrations/'.length));
  const { prPending, mainPending } = migrationPlan({ headFiles, applied, prAdded });
  const stop = migrationRefusal({ prPending, allowed });
  if (stop) return refuse(stop, { sha, specs, notRun, prPending });

  // In line: every e2e run started before this one finishes first (the nightly run included).
  for (;;) {
    const ahead = earlier(
      gh([`repos/${REPO}/actions/workflows/e2e.yml/runs?per_page=50`]).workflow_runs,
      RUN_ID,
    );
    if (!ahead.length) break;
    console.log(`Waiting for ${ahead.map((r) => r.html_url).join(', ')} to finish.`);
    await delay(60_000);
  }

  output({
    verdict: 'run',
    sha,
    url,
    // Anchored for a PR whose scripts/e2e-run.mjs predates exact() (NFR-12-v).
    specs: specs.map((x) => `/${x}`).join(' '),
    plan: { verdict: 'run', ref: REF, sha, specs, notRun, mainPending, prPending },
  });
}

function comment() {
  const { REPO, PR, RUN_URL } = process.env;
  const plan = JSON.parse(process.env.PLAN || '{}');
  if (!plan.verdict)
    Object.assign(plan, {
      verdict: 'refused',
      why: 'The run stopped before it decided what to run; see the run.',
    });
  let results = null;
  try {
    results = process.env.RESULTS ? JSON.parse(process.env.RESULTS) : null;
  } catch {
    results = null;
  }
  if (!/^\d+$/.test(PR ?? '')) return;
  const body = commentBody({
    plan,
    e2e: process.env.E2E,
    results,
    runUrl: RUN_URL,
    measured: process.env.MEASURED,
    summary: process.env.SUMMARY,
  });
  const mine = ourComment(all(`repos/${REPO}/issues/${PR}/comments`));
  const payload = JSON.stringify({ body });
  if (mine)
    gh([`repos/${REPO}/issues/comments/${mine.id}`, '-X', 'PATCH', '--input', '-'], payload);
  else gh([`repos/${REPO}/issues/${PR}/comments`, '-X', 'POST', '--input', '-'], payload);
  console.log(`${mine ? 'Updated' : 'Posted'} the e2e comment on PR #${PR}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const what = process.argv[2];
  if (what === 'plan') await plan();
  else if (what === 'comment') comment();
  else if (what === 'load') console.log(psql(LOAD_SQL));
  else if (what === 'measure') {
    const read = (f) => {
      try {
        return readFileSync(f, 'utf8');
      } catch {
        return '';
      }
    };
    console.log(
      measuredWords(
        read(process.argv[3]),
        read(process.argv[4]),
        process.argv[5],
        Math.round(Date.now() / 1000),
      ),
    );
  } else {
    console.error('usage: e2e-pr.mjs plan|comment|load|measure');
    process.exit(2);
  }
}
