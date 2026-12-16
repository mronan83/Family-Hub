import { describe, expect, it } from 'vitest';
import {
  addDays,
  dueDay,
  learn,
  learningWords,
  near,
  rhythmWords,
  skipsIn,
  skipWords,
  staples,
  stopped,
  type Bought,
} from './grocery-staples';

// [MEAL-33] Staples by rhythm (WP-131, D-163), on made-up histories: at least 3 buys in the 90 days
// up to the last, the rhythm seen twice, gaps near 1×, 2× or 3× of it, at most 2 skips. Every date
// is a calendar date; nothing reads the clock.

/** Buy days from a last day and the gaps before it, oldest first. */
function history(last: string, gaps: number[]): string[] {
  const days = [last];
  for (const g of [...gaps].reverse()) days.unshift(addDays(days[0]!, -g));
  return days;
}
const thing = (key: string, days: string[]): Bought => ({
  key,
  name: key[0]!.toUpperCase() + key.slice(1),
  buys: days.length,
  days,
});
const at = (gaps: number[]) => learn(history('2026-10-18', gaps));

describe("the owner's examples", () => {
  it('[MEAL-33-b] Milk 7, 7, 14, 6: weekly with 1 skip, a staple', () => {
    expect(at([7, 7, 14, 6])).toEqual({
      state: 'learned',
      buys: 5,
      gap: 7,
      skips: 1,
      last: '2026-10-18',
    });
  });

  it('[MEAL-33-b] Butter 14, 13, 28: every 2 weeks with 1 skip, a staple', () => {
    expect(at([14, 13, 28])).toMatchObject({ state: 'learned', gap: 14, skips: 1 });
  });

  it('[MEAL-33-b] Paper towels 30, 33: monthly, a staple', () => {
    expect(at([30, 33])).toMatchObject({ state: 'learned', gap: 30, skips: 0 });
  });

  it('[MEAL-33-b] Eggs 7, 21, 7, 21: weekly but 4 skips, not a staple', () => {
    expect(at([7, 21, 7, 21])).toEqual({ state: 'irregular', buys: 5, gap: 7, skips: 4 });
  });

  it('[MEAL-33-b] Birthday candles 40, 12: no rhythm seen twice, not a staple', () => {
    expect(at([40, 12])).toMatchObject({ state: 'learning', buys: 3 });
  });

  it('[MEAL-33-b] Yogurt 7, 14: its rhythm seen once, still learning', () => {
    expect(at([7, 14])).toEqual({ state: 'learning', buys: 3, gap: 7, skips: 1 });
  });
});

describe('the rule', () => {
  it('[MEAL-33-c] near is a quarter of the rhythm rounded up, at least a day: weekly fits at 5 to 9', () => {
    expect([1, 4, 5, 7, 14, 30].map(near)).toEqual([1, 1, 2, 2, 4, 8]);
    expect([4, 5, 9, 10, 11, 12, 16, 17, 19, 23, 24].map((g) => skipsIn(g, 7))).toEqual([
      null,
      0,
      0,
      1,
      1,
      1,
      1,
      2,
      2,
      2,
      3,
    ]);
  });

  it('[MEAL-33-c] the window is the 90 days up to its last buy, with at least 3 buys in it', () => {
    // Bought every 30 days: the 4th buy back is 90 days before the last, out of the window.
    expect(at([30, 30, 30])).toMatchObject({ state: 'learned', buys: 3 });
    expect(at([95, 30])).toMatchObject({ state: 'learning', buys: 2 });
    // The window ends at the last buy, not today: a monthly staple keeps its 3 buys until due.
    const towels = history('2026-09-19', [30, 33]);
    const v = staples([thing('paper towels', towels)], [], '2026-10-17', new Set());
    expect(v.runningLow.map((s) => s.key)).toEqual(['paper towels']);
  });

  it('[MEAL-33-c] the rhythm must be seen twice: 3 buys count only with no skip between them', () => {
    expect(at([7, 7])).toMatchObject({ state: 'learned', gap: 7, skips: 0 });
    expect(at([7, 14])).toMatchObject({ state: 'learning' });
    expect(at([14, 7])).toMatchObject({ state: 'learning' });
  });

  it('[MEAL-33-c] an extra trip is left out: it neither proves nor breaks the rhythm', () => {
    expect(at([7, 3, 4, 7, 7])).toMatchObject({ state: 'learned', gap: 7, skips: 0 });
    expect(at([7, 2, 7])).toMatchObject({ state: 'learned', gap: 7 });
  });

  it('[MEAL-33-c] a gap between the multiples counts the skips it covers, rounded up', () => {
    expect(at([7, 10, 7, 7])).toMatchObject({ state: 'learned', gap: 7, skips: 1 });
    expect(at([7, 17, 7])).toMatchObject({ state: 'learned', gap: 7, skips: 2 });
    expect(at([7, 24, 7])).toMatchObject({ state: 'irregular', gap: 7, skips: 3 });
    // Two skips spread over the window still count together.
    expect(at([7, 14, 7, 14, 7])).toMatchObject({ state: 'learned', skips: 2 });
    expect(at([7, 14, 7, 14, 7, 14])).toMatchObject({ state: 'irregular', skips: 3 });
  });
});

describe('when it is suggested', () => {
  it('[MEAL-33-d] due a rhythm after the last buy, a day early, two for a rhythm over a week', () => {
    expect(dueDay('2026-10-11', 7)).toBe('2026-10-17');
    expect(dueDay('2026-10-04', 14)).toBe('2026-10-16');
    const milk = thing('milk', history('2026-10-11', [7, 7, 14, 6]));
    expect(staples([milk], [], '2026-10-16', new Set()).runningLow).toEqual([]);
    expect(staples([milk], [], '2026-10-17', new Set()).runningLow).toHaveLength(1);
  });

  it('[MEAL-33-d] it stops once more than 2 skips late: weekly after 23 days', () => {
    expect(stopped('2026-10-01', 7, '2026-10-24')).toBe(false);
    expect(stopped('2026-10-01', 7, '2026-10-25')).toBe(true);
    // Monthly: 3 × 30 + 8 days.
    expect(stopped('2026-09-01', 30, '2026-12-08')).toBe(false);
    expect(stopped('2026-09-01', 30, '2026-12-09')).toBe(true);
  });

  it('[MEAL-33-d] calendar days across the end of DST, a month and a year', () => {
    // Nov 1, 2026 is when Chicago leaves DST: weekly from Oct 25 to Dec 20, over the year's end.
    const across = history('2026-12-27', [7, 7, 7, 7, 7, 7, 7, 7]);
    expect(learn(across)).toMatchObject({ state: 'learned', gap: 7 });
    expect(dueDay('2026-12-27', 7)).toBe('2027-01-02');
    expect(stopped('2026-12-27', 7, '2027-01-19')).toBe(false);
  });
});

describe('the words', () => {
  it("[MEAL-33-e] a staple's rhythm and skips in Staples", () => {
    expect(rhythmWords({ gap: 14, skips: 1 })).toBe('Every 2 weeks · 1 skip in 90 days');
    expect(rhythmWords({ gap: 7, skips: 0 })).toBe('Every week');
    expect(rhythmWords({ gap: 21, skips: 2 })).toBe('Every 3 weeks · 2 skips in 90 days');
    expect(skipWords(0)).toBeNull();
  });

  it('[MEAL-33-e] why a thing is still being learned', () => {
    const why = (gaps: number[]) => {
      const v = staples([thing('x', history('2026-10-18', gaps))], [], '2026-10-18', new Set());
      return learningWords(v.learning[0]!);
    };
    expect(why([7, 14])).toBe('every week, seen once: one more on time makes it a staple');
    expect(why([7, 21, 7, 21])).toBe('every week, but 4 skips in 90 days; 2 at most');
    expect(why([12])).toBe('2 buys in 90 days');
    expect(why([])).toBe('1 buy in 90 days');
    expect(why([40, 12])).toBe('no steady rhythm yet');
  });
});
