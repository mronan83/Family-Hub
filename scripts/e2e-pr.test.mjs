// [NFR-12][WP-143][D-169] e2e on a pull request, on request (scripts/e2e-pr.mjs and the `pr-*` jobs
// of .github/workflows/e2e.yml).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  MARKER,
  commentBody,
  earlier,
  measuredWords,
  migrationPlan,
  migrationRefusal,
  ourComment,
  ownsItsData,
  prRefusal,
  previewKeys,
  previewOf,
  specsOf,
} from './e2e-pr.mjs';
import { refusal } from './e2e-guard.mjs';
import { exact, outcomesOf } from './e2e-run.mjs';

const root = join(import.meta.dirname, '..');
const workflow = readFileSync(join(root, '.github/workflows/e2e.yml'), 'utf8');
const job = (name) => {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  assert.ok(start >= 0, `job ${name}`);
  const next = workflow.slice(start + 1).search(/\n {2}[a-z-]+:\n/);
  return workflow.slice(start, next < 0 ? undefined : start + 1 + next);
};
const repo = 'mronan83/family-hub';
const pr = (over = {}) => ({
  number: 12,
  state: 'open',
  head: { sha: 'abc1234def', repo: { full_name: repo } },
  ...over,
});

test('[NFR-12-n] only the specs the PR adds or changes under e2e/tests/ run', () => {
  const got = specsOf([
    { filename: 'e2e/tests/meals.spec.ts', status: 'modified' },
    { filename: 'e2e/tests/new-thing.spec.ts', status: 'added' },
    { filename: 'e2e/tests/moved.spec.ts', status: 'renamed' },
    { filename: 'e2e/tests/gone.spec.ts', status: 'removed' },
    { filename: 'e2e/tests/fixtures/data.json', status: 'modified' },
    { filename: 'e2e/support/test.ts', status: 'modified' },
    { filename: 'e2e/ui/menus.spec.ts', status: 'modified' },
    { filename: 'apps/web/app/page.tsx', status: 'modified' },
  ]);
  assert.deepEqual(got.run, ['meals.spec.ts', 'moved.spec.ts', 'new-thing.spec.ts']);
  assert.deepEqual(got.removed, ['gone.spec.ts']);
  assert.deepEqual(got.other, ['e2e/tests/fixtures/data.json']);
  assert.deepEqual(specsOf([{ filename: 'e2e/support/test.ts', status: 'modified' }]).run, []);
});

test('[NFR-12-n] a spec runs only on a household of its own (D-137); auth.spec.ts writes nothing', () => {
  assert.equal(ownsItsData('meals.spec.ts', "const family = ownHousehold('meals');"), true);
  assert.equal(ownsItsData('meals.spec.ts', "await signIn(page, 'Alex');"), false);
  assert.equal(ownsItsData('auth.spec.ts', "await page.getByRole('button')"), true);
});

test('[NFR-12-o] a closed PR, a missing one and a fork’s PR are refused before anything runs', () => {
  assert.equal(prRefusal({ pr: pr(), repo }), null);
  assert.match(prRefusal({ pr: pr({ state: 'closed' }), repo }), /PR #12 is closed/);
  assert.match(prRefusal({ pr: null, repo }), /No such pull request/);
  assert.match(
    prRefusal({ pr: pr({ head: { sha: 'x', repo: { full_name: 'someone/fork' } } }), repo }),
    /from a fork \(someone\/fork\).*never runs with the test database's credentials/,
  );
  assert.match(prRefusal({ pr: pr({ head: { sha: 'x', repo: null } }), repo }), /deleted/);
});

test('[NFR-12-o] the preview is Vercel’s own build of this commit, and only once it is ready', () => {
  const vercel = { environment: 'Preview', creator: 'vercel[bot]' };
  assert.equal(previewOf([{ ...vercel, state: 'pending', url: 'https://a' }]), null);
  assert.equal(previewOf([{ ...vercel, state: 'success', url: 'https://b' }]), 'https://b');
  assert.equal(
    previewOf([{ environment: 'Preview', creator: 'someone', state: 'success', url: 'https://c' }]),
    null,
  );
  assert.equal(
    previewOf([{ ...vercel, environment: 'Production', state: 'success', url: 'https://d' }]),
    null,
  );
});

test('[NFR-12-p] the PR’s own migrations need the owner’s word; main’s missing ones are applied', () => {
  const plan = migrationPlan({
    headFiles: ['20261201000000_a.sql', '20261210000000_main_new.sql', '20261219000000_pr_own.sql'],
    applied: ['20261201000000'],
    prAdded: ['20261219000000_pr_own.sql'],
  });
  assert.deepEqual(plan.mainPending, ['20261210000000_main_new.sql']);
  assert.deepEqual(plan.prPending, ['20261219000000_pr_own.sql']);
  assert.match(
    migrationRefusal({ prPending: plan.prPending, allowed: false }),
    /adds a migration the test database doesn't have \(20261219000000_pr_own.sql\).*owner says so.*apply_migrations/,
  );
  assert.equal(migrationRefusal({ prPending: plan.prPending, allowed: true }), null);
  assert.equal(migrationRefusal({ prPending: [], allowed: false }), null);
  // Already applied (an earlier run at the owner's word): nothing pending, nothing refused.
  const again = migrationPlan({
    headFiles: ['20261219000000_pr_own.sql'],
    applied: ['20261219000000'],
    prAdded: ['20261219000000_pr_own.sql'],
  });
  assert.deepEqual(again, { prPending: [], mainPending: [] });
});

test('[NFR-12-p] the run on a PR never resets the test database: only scripts/preview-db.sh does', () => {
  for (const name of ['pr-plan', 'pr-e2e', 'pr-comment']) {
    const text = job(name);
    assert.doesNotMatch(text, /preview-db\.sh|test-db-reset/, name);
  }
  assert.match(job('pr-e2e'), /MIGRATIONS_DIR=.*bash \.trusted\/scripts\/db-migrate\.sh/);
});

test('[NFR-12-q] a run on a PR waits for every earlier e2e run, never for a later one', () => {
  const runs = [
    { id: 5, status: 'completed' },
    { id: 7, status: 'in_progress' },
    { id: 8, status: 'queued' },
    { id: 9, status: 'in_progress' },
    { id: 11, status: 'queued' },
  ];
  assert.deepEqual(
    earlier(runs, 9).map((r) => r.id),
    [7, 8],
  );
  assert.deepEqual(earlier(runs, '6'), []);
});

test('[NFR-12-q] it shares the nightly run’s group, queued and never cancelling, and the nightly by hand waits for it', () => {
  assert.match(job('nightly'), /group: demo-family\n\s+cancel-in-progress: false/);
  assert.match(job('pr-e2e'), /group: demo-family\n\s+cancel-in-progress: false/);
  assert.match(job('pr-e2e'), /needs: pr-plan/);
  // The nightly run by hand counts a run on a PR as any other e2e run (same workflow).
  const prRun = {
    databaseId: 4,
    status: 'in_progress',
    url: 'https://run/4',
    event: 'workflow_dispatch',
  };
  assert.match(
    refusal({ ref: 'refs/heads/main', runs: [prRun], self: 9 }),
    /Another e2e run is going \(https:\/\/run\/4\)/,
  );
});

test('[NFR-12-r] one comment: each test pass, fail or infra, the run’s link, updated in place', () => {
  const body = commentBody({
    plan: {
      verdict: 'run',
      sha: 'abc1234def',
      specs: ['meals.spec.ts'],
      ref: 'refs/heads/main',
      notRun: [],
    },
    e2e: 'failure',
    results: [
      { test: 'meals.spec.ts:10 adds a meal', outcome: 'pass', cause: '', then: '' },
      {
        test: 'meals.spec.ts:40 moves | a meal',
        outcome: 'pass',
        cause: 'database statement timeout',
        then: 'passed on its re-run (3.1 s)',
      },
      {
        test: 'meals.spec.ts:70 copies',
        outcome: 'fail',
        cause: 'expect(locator).toHaveText',
        then: 'red: not re-run',
      },
      {
        test: 'meals.spec.ts:90 removes',
        outcome: 'infra',
        cause: 'postgresql://user:pw@host/db refused',
        then: 'failed again',
      },
    ],
    runUrl: 'https://github.com/x/actions/runs/1',
    measured: 'Measured: the specs took 2:05.',
  });
  assert.ok(body.startsWith(MARKER));
  assert.match(body, /### e2e on this PR on `abc1234`: red \(2 of 4 tests\)/);
  assert.match(body, /\| meals\.spec\.ts:10 adds a meal \| pass \| — \| — \|/);
  assert.match(
    body,
    /moves \\\| a meal \| pass \| database statement timeout \| passed on its re-run/,
  );
  assert.match(body, /\| meals\.spec\.ts:70 copies \| fail \|/);
  assert.match(body, /\| meals\.spec\.ts:90 removes \| infra \| postgresql:\/\/\*\*\* refused/);
  assert.doesNotMatch(body, /pw@host/);
  assert.match(body, /\[The run\]\(https:\/\/github\.com\/x\/actions\/runs\/1\)/);
  assert.match(body, /Not a required check/);
  assert.match(body, /Measured: the specs took 2:05\./);

  const green = commentBody({
    plan: { verdict: 'run', sha: 'abc1234def', specs: ['a.spec.ts'], ref: 'refs/heads/claude/x' },
    e2e: 'success',
    results: [{ test: 'a.spec.ts:1 t', outcome: 'pass', cause: '', then: '' }],
    runUrl: 'u',
  });
  assert.match(green, /green \(1 of 1 tests\)/);
  assert.match(green, /The workflow came from `claude\/x`, not main/);

  const comments = [
    { id: 1, body: 'LGTM' },
    { id: 2, body: `${MARKER}\nold` },
  ];
  assert.equal(ourComment(comments).id, 2);
  assert.equal(ourComment([{ id: 1, body: 'x' }]), null);
});

test('[NFR-12-r] a refusal, nothing to run and a cancelled run each say so on the PR', () => {
  const refused = commentBody({
    plan: { verdict: 'refused', why: 'PR #12 is closed: only an open PR runs.' },
    e2e: 'skipped',
    results: null,
    runUrl: 'u',
  });
  assert.match(refused, /: not run\n\nPR #12 is closed/);
  const nothing = commentBody({
    plan: {
      verdict: 'nothing',
      sha: 'abc1234',
      why: 'This PR changes no spec',
      notRun: ['`e2e/tests/x.json` (not a spec)'],
    },
    e2e: 'skipped',
    runUrl: 'u',
  });
  assert.match(nothing, /nothing to run/);
  assert.match(nothing, /- Not run: `e2e\/tests\/x\.json` \(not a spec\)/);
  const cancelled = commentBody({
    plan: { verdict: 'run', sha: 'abc1234', specs: ['a.spec.ts'] },
    e2e: 'cancelled',
    runUrl: 'u',
  });
  assert.match(cancelled, /: cancelled\n/);
  assert.match(cancelled, /Start it again: Actions → e2e → Run workflow/);
  const older = commentBody({
    plan: { verdict: 'run', sha: 'abc1234', specs: ['a.spec.ts'] },
    e2e: 'failure',
    results: null,
    summary: '## e2e: red\n\nRun error: postgresql://u:p@h/db',
    runUrl: 'u',
  });
  assert.match(older, /: red\n/);
  assert.match(older, /predates `--results`/);
  assert.match(older, /postgresql:\/\/\*\*\*/);
  assert.doesNotMatch(older, /u:p@h/);
});

test('[NFR-12-r] the run’s time and its load on the test database, measured', () => {
  assert.equal(
    measuredWords('100|2000|50000', '1600|9000|250000', 1000, 1185),
    'Measured: the specs took 3:05; the test database did 1,500 transactions, wrote 7,000 rows and read 200,000 meanwhile.',
  );
  assert.equal(measuredWords('', '', '', 5), '');
});

test('[NFR-12-t] a preview environment holding the secret key or the job secret is refused', () => {
  assert.deepEqual(
    previewKeys([
      { key: 'NEXT_PUBLIC_SUPABASE_URL', target: ['preview', 'production'] },
      { key: 'SUPABASE_SECRET_KEY', target: ['production'] },
      { key: 'JOB_SIGNING_SECRET', target: 'production' },
    ]),
    [],
  );
  assert.deepEqual(
    previewKeys([
      { key: 'SUPABASE_SECRET_KEY', target: ['production', 'preview'] },
      { key: 'JOB_SIGNING_SECRET', target: 'preview' },
    ]),
    ['SUPABASE_SECRET_KEY', 'JOB_SIGNING_SECRET'],
  );
});

test('[NFR-12-t] only someone who can push starts it, never a pull_request trigger, and the PR’s code gets no write token', () => {
  const on = workflow.slice(workflow.indexOf('\non:\n'), workflow.indexOf('\npermissions:'));
  assert.doesNotMatch(on, /pull_request/);
  assert.match(on, /workflow_dispatch:\n\s+inputs:\n\s+pr:/);
  assert.match(workflow, /^permissions:\n {2}contents: read/m);
  const e2e = job('pr-e2e');
  assert.match(e2e, /permissions:\n\s+contents: read\n\s+outputs:/);
  assert.doesNotMatch(e2e, /GH_TOKEN|github\.token/);
  assert.match(e2e, /ref: \$\{\{ needs\.pr-plan\.outputs\.sha \}\}\n\s+persist-credentials: false/);
  // The nightly jobs stay out of a run on a PR, and the PR jobs out of the nightly run.
  assert.match(job('guard'), /if: \$\{\{ !inputs\.pr \}\}/);
  assert.match(job('nightly'), /if: \$\{\{ !inputs\.pr \}\}/);
  assert.match(job('pr-plan'), /if: \$\{\{ inputs\.pr \}\}/);
  assert.match(job('pr-comment'), /if: \$\{\{ always\(\) && inputs\.pr \}\}/);
});

test('[NFR-12-u] the deliver skill has a worker start it, and wait, when its PR changes a nightly spec', () => {
  const skill = readFileSync(join(root, '.claude/skills/deliver/SKILL.md'), 'utf8');
  assert.match(skill, /e2e on a PR/);
  assert.match(skill, /e2e\/tests\//);
  assert.match(skill, /before asking for approval|before you ask for approval/);
});

test('[NFR-12-s] each test has one outcome: pass, pass on its infrastructure re-run, infra, fail or not run', () => {
  const t = (line, status) => ({
    file: 'meals.spec.ts',
    line,
    title: `t${line}`,
    test: { annotations: [] },
    result: {
      status,
      errors: [{ message: `Error: expect(locator).toHaveText at ${line}` }],
      annotations: [],
    },
  });
  const results = [t(1, 'passed'), t(2, 'failed'), t(3, 'failed'), t(4, 'failed'), t(5, 'skipped')];
  const infra = { kind: 'infra', cause: 'database statement timeout (postgresql://u:p@h/db)' };
  const failures = [
    { ...results[1], verdict: infra, after: 'passed on its re-run (2.0 s)' },
    { ...results[2], verdict: infra, after: 'failed again: database statement timeout' },
    { ...results[3], verdict: { kind: 'assertion' } },
  ];
  const reds = [failures[1], { ...failures[2], after: undefined }];
  const got = outcomesOf(results, failures, reds, [results[4]]);
  assert.deepEqual(
    got.map((r) => [r.test, r.outcome]),
    [
      ['meals.spec.ts:1 t1', 'pass'],
      ['meals.spec.ts:2 t2', 'pass'],
      ['meals.spec.ts:3 t3', 'infra'],
      ['meals.spec.ts:4 t4', 'fail'],
      ['meals.spec.ts:5 t5', 'not run'],
    ],
  );
  assert.equal(got[0].cause, '');
  assert.equal(got[1].cause, 'database statement timeout (postgresql://***');
  assert.equal(got[1].then, 'passed on its re-run (2.0 s)');
  assert.equal(got[2].then, 'failed again: database statement timeout');
  assert.match(got[3].cause, /toHaveText at 4/);
  assert.equal(got[3].then, 'red: not re-run');
});

test('[NFR-12-v] a named spec runs that file only: meals.spec.ts is not board-meals.spec.ts', () => {
  const files = ['/w/e2e/tests/meals.spec.ts', '/w/e2e/tests/board-meals.spec.ts'];
  const hits = (filter) => files.filter((f) => new RegExp(filter).test(f));
  assert.deepEqual(hits('meals.spec.ts').length, 2); // what Playwright did with the bare name
  assert.deepEqual(hits(exact('meals.spec.ts')), ['/w/e2e/tests/meals.spec.ts']);
  assert.equal(exact('meals.spec.ts:40'), '/meals.spec.ts:40');
  assert.equal(exact('/meals.spec.ts'), '/meals.spec.ts');
  assert.equal(exact('--repeat-each=5'), '--repeat-each=5');
});
