// [NFR-12-x][WP-144] scripts/e2e-run.mjs: a test near its time limit says where its time went.
//
//   node --test scripts/e2e-run.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeIn } from './e2e-run.mjs';

test('[NFR-12-x] a test’s time is told by its steps, the slowest first, then what ran outside them', () => {
  assert.equal(
    timeIn({
      duration: 33_000,
      steps: [
        { title: 'Settings: off, then on', duration: 9_100 },
        { title: 'Home: two penalties', duration: 14_250 },
        { title: 'a tap', duration: 400 },
        { title: 'Leo’s page', duration: 5_000 },
      ],
    }),
    'Home: two penalties 14.3 s; Settings: off, then on 9.1 s; Leo’s page 5.0 s; outside its steps 4.3 s',
  );
});

test('[NFR-12-x] five steps at most, none under a second; a test without steps says nothing', () => {
  const steps = [7, 6, 5, 4, 3, 2].map((s) => ({ title: `step ${s}`, duration: s * 1000 }));
  assert.equal(
    timeIn({ duration: 27_500, steps }),
    'step 7 7.0 s; step 6 6.0 s; step 5 5.0 s; step 4 4.0 s; step 3 3.0 s',
  );
  assert.equal(timeIn({ duration: 20_000, steps: [] }), '');
  assert.equal(timeIn({ duration: 20_000 }), '');
  assert.equal(timeIn(null), '');
});

test('[NFR-12-x] a step’s name can’t break the summary’s table', () => {
  assert.equal(
    timeIn({ duration: 2000, steps: [{ title: 'a | b', duration: 2000 }] }),
    'a \\| b 2.0 s',
  );
});
