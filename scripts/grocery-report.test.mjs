// [MEAL-33] Tests for scripts/grocery-report.mjs: the two rules on the owner's examples, made-up
// histories only, and a report of counts only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counts, d150, d163, near, report } from './grocery-report.mjs';

/** Buy days from gaps, oldest first, the last buy on `last`. */
const fromGaps = (gaps, last = 0) => {
  const days = [last];
  for (const g of [...gaps].reverse()) days.unshift(days[0] - g);
  return days;
};

test('[MEAL-33-a] near is a quarter of the rhythm rounded up, at least a day', () => {
  assert.deepEqual([1, 4, 7, 14, 30].map(near), [1, 1, 2, 4, 8]);
});

test("[MEAL-33-a] D-163 on the owner's examples", () => {
  const at = (gaps) => d163(fromGaps(gaps), 0);
  assert.deepEqual(
    [at([7, 7, 14, 6])].map((x) => [x.state, x.rhythm, x.skips]),
    [['learned', 7, 1]],
    'Milk 7,7,14,6: weekly, 1 skip',
  );
  assert.deepEqual(
    [at([14, 13, 28])].map((x) => [x.state, x.rhythm, x.skips]),
    [['learned', 14, 1]],
    'Butter 14,13,28: every 2 weeks, 1 skip',
  );
  assert.deepEqual(
    [at([30, 33])].map((x) => [x.state, x.rhythm, x.skips]),
    [['learned', 30, 0]],
    'Paper towels 30,33: monthly',
  );
  assert.deepEqual(
    [at([7, 21, 7, 21])].map((x) => [x.state, x.rhythm, x.skips]),
    [['irregular', 7, 4]],
    'Eggs 7,21,7,21: 4 skips, not a staple',
  );
  assert.equal(at([40, 12]).state, 'learning', 'Birthday candles 40,12: no rhythm seen twice');
  assert.equal(at([7, 14]).state, 'learning', 'Yogurt 7,14: still learning');
});

test('[MEAL-33-a] D-163: an extra trip is left out; a long gap counts the skips it covers', () => {
  const extra = d163(fromGaps([7, 3, 4, 7, 7]), 0);
  assert.deepEqual([extra.state, extra.rhythm, extra.extra, extra.skips], ['learned', 7, 2, 0]);
  const ten = d163(fromGaps([7, 10, 7, 7]), 0);
  assert.deepEqual([ten.state, ten.rhythm, ten.skips], ['learned', 7, 1]);
});

test('[MEAL-33-a] D-163: the window up to the last buy keeps a monthly staple due; up to today loses it', () => {
  const towels = fromGaps([30, 33], 0); // bought on days -63, -33 and 0
  assert.equal(d163(towels, 28, { end: 'last' }).due, true, 'due 28 days after, by its last buy');
  assert.equal(
    d163(towels, 28, { end: 'today' }).state,
    'learning',
    'its first buy is out of the 90 days',
  );
  assert.equal(
    d163(fromGaps([7, 7, 7]), 23).stopped,
    false,
    'weekly: 23 days late is still 2 skips',
  );
  assert.equal(d163(fromGaps([7, 7, 7]), 24).stopped, true, '... and 24 is past them');
  assert.equal(d163(fromGaps([7, 7, 7]), 6).due, true, 'due a day early');
  assert.equal(d163(fromGaps([14, 14, 14]), 12).due, true, 'two days early over a week');
  assert.equal(d163(fromGaps([14, 14, 14]), 11).due, false);
});

test("[MEAL-33-a] today's rule (D-150): 4 buys at a steady gap", () => {
  assert.equal(
    d150(fromGaps([7, 7, 14, 6]), 0).state,
    'learned',
    'Milk: the middle half is 7 and 7',
  );
  assert.equal(
    d150(fromGaps([7, 21, 7, 21]), 0).state,
    'irregular',
    'Eggs: 7 to 21 is no steady gap',
  );
  assert.equal(d150(fromGaps([30, 33]), 0).state, 'learning', 'Paper towels: 3 buys');
});

test('[MEAL-33-a] the report counts and names nothing', () => {
  const hh = {
    h: 'H1',
    historyDays: 120,
    thingsAdded: 9,
    things: [
      [0, 7, 14, 28, 34], // Milk, as days before today
      [0, 7, 28, 35, 56], // Eggs
      [0, 30, 63], // Paper towels
      [0, 7, 21], // Yogurt
      [5], // bought once
    ],
    events: { added: 20, ticked: 16, removed: 3 },
    events90: { ticked: 12 },
    // Q7: Milk's re-adds kept as buys; 2 unticks the same day, 3 on later days.
    thingsKeep: [[0, 7, 14, 21, 28], [5]],
    untickSameDay: 2,
    untickLaterDay: 3,
    untickLaterDays: [6, 7, 8],
  };
  const c = counts(hh);
  assert.equal(c.thingsBought, 5);
  assert.equal(c.buys3in90, 4);
  assert.equal(c.buys4in90, 2);
  assert.equal(c.d150Learned, 1, 'Milk');
  assert.equal(c.d163Learned, 2, 'Milk and Paper towels');
  assert.equal(c.d163Irregular, 1, 'Eggs');
  const text = report([hh]);
  assert.match(text, /\| Things with 3\+ buys in the last 90 days \| 4 \|/);
  assert.match(text, /\| ticked \| 16 \| 12 \|/);
  assert.match(text, /\| removed \| 3 \| 0 \|/);
  assert.equal(c.untickLaterDay, 3);
  assert.equal(c.untickLaterMedianDays, 7);
  assert.equal(c.keepBuys3in90, 1);
  assert.equal(c.keepD163, 1);
  assert.match(text, /\| Unticks on a later day than their tick \(a re-add\) \| 3 \|/);
  assert.equal(report([]), 'No households.');
});
