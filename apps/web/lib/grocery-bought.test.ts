import { describe, expect, it } from 'vitest';
import {
  boughtBefore,
  boughtLine,
  boughtSummary,
  lastGotWords,
  matches,
  recall,
  searchBought,
  untickChoice,
} from './grocery-bought';
import type { Bought } from './grocery-staples';

// [MEAL-32] Bought before and the add field's recall (WP-131, D-163), on made-up things. Every date
// is a calendar date in the household's days; nothing reads the clock.

const TODAY = '2026-10-18';
const b = (name: string, buys: number, last: string, more: Partial<Bought> = {}): Bought => ({
  key: name.toLowerCase().replace(/s$/, ''),
  name,
  buys,
  days: [last],
  last,
  ...more,
});
const BOUGHT = [
  b('Paprika', 2, '2026-09-06', { storeId: 's-kroger', categoryId: 'c-pantry' }),
  b('Milk', 14, '2026-10-14', { amount: '×2', brandId: 'b-kirkland' }),
  b('Paper towels', 3, '2026-09-19'),
  b('Bananas', 13, '2026-10-13'),
  b('Coconut water', 3, '2026-09-12'),
  b('Pasta', 3, '2026-10-17'),
  b('Greek yogurt', 5, '2026-10-10'),
];
const ITEMS = [
  { id: 'i-milk', name: 'Milk ×2', status: 'open' },
  { id: 'i-coco', name: 'Coconut water', status: 'later' },
  { id: 'i-old', name: 'Pasta', status: 'ticked' },
];

describe('the list', () => {
  it('[MEAL-32-c] most bought first, the latest first on a tie, with what each offers', () => {
    const rows = boughtBefore(BOUGHT, ITEMS);
    expect(rows.map((r) => [r.name, r.state.kind])).toEqual([
      ['Milk', 'on-list'],
      ['Bananas', 'add'],
      ['Greek yogurt', 'add'],
      ['Pasta', 'add'],
      ['Paper towels', 'add'],
      ['Coconut water', 'for-later'],
      ['Paprika', 'add'],
    ]);
    expect(rows.find((r) => r.name === 'Coconut water')!.state).toEqual({
      kind: 'for-later',
      itemId: 'i-coco',
    });
    // Last time's details go with it, for Add.
    expect(rows.find((r) => r.name === 'Paprika')).toMatchObject({
      last: '2026-09-06',
      storeId: 's-kroger',
      categoryId: 'c-pantry',
      brandId: null,
      amount: null,
    });
    expect(rows[0]).toMatchObject({ amount: '×2', brandId: 'b-kirkland' });
  });

  it('[MEAL-32-c] nothing bought yet', () => {
    expect(boughtBefore([], ITEMS)).toEqual([]);
    expect(boughtSummary([])).toBe('Nothing bought yet');
  });

  it('[MEAL-32-c] the search covers the whole history: a word’s start, capitals and plurals set aside', () => {
    const rows = boughtBefore(BOUGHT, ITEMS);
    expect(searchBought(rows, 'pa').map((r) => r.name)).toEqual([
      'Pasta',
      'Paper towels',
      'Paprika',
    ]);
    expect(searchBought(rows, 'YOG').map((r) => r.name)).toEqual(['Greek yogurt']);
    expect(searchBought(rows, 'gr yog').map((r) => r.name)).toEqual(['Greek yogurt']);
    expect(searchBought(rows, 'banana').map((r) => r.name)).toEqual(['Bananas']);
    expect(searchBought(rows, 'towel').map((r) => r.name)).toEqual(['Paper towels']);
    expect(searchBought(rows, 'kale')).toEqual([]);
    expect(searchBought(rows, '  ')).toHaveLength(7);
    expect(matches('Milk', '2 gal milk')).toBe(true);
  });

  it('[MEAL-32-c] its words: when it was last got, how many times, last time’s store', () => {
    expect(boughtLine({ last: '2026-10-17', buys: 7 }, TODAY, 'Kroger')).toBe(
      'Last got yesterday · 7 times · Kroger',
    );
    expect(boughtLine({ last: '2026-09-06', buys: 1 }, TODAY, null)).toBe(
      'Last got 6 weeks ago · 1 time',
    );
    expect(
      boughtLine(
        { last: '2026-09-12', buys: 3, state: { kind: 'for-later', itemId: 'x' } },
        TODAY,
        'Costco',
      ),
    ).toBe('For later · 3 times · Costco');
    expect(
      [
        '2026-10-18',
        '2026-10-17',
        '2026-10-12',
        '2026-10-11',
        '2026-10-05',
        '2026-09-04',
        '2026-08-23',
        '2025-12-30',
      ].map((d) => lastGotWords(d, TODAY)),
    ).toEqual([
      'Got today',
      'Last got yesterday',
      'Last got Mon, Oct 12',
      'Last got a week ago',
      'Last got a week ago',
      'Last got 6 weeks ago',
      'Last got Aug 23',
      'Last got Dec 30, 2025',
    ]);
  });

  it('[MEAL-32-c] calendar days across midnight UTC, the end of DST and a year', () => {
    // Days are the household's own: Nov 1 is when Chicago leaves DST.
    expect(lastGotWords('2026-10-31', '2026-11-01')).toBe('Last got yesterday');
    expect(lastGotWords('2026-10-25', '2026-11-01')).toBe('Last got a week ago');
    expect(lastGotWords('2026-12-31', '2027-01-01')).toBe('Last got yesterday');
    expect(lastGotWords('2026-11-20', '2027-01-20')).toBe('Last got Nov 20, 2026');
  });

  it("[MEAL-32-c] the fold's summary", () => {
    const rows = boughtBefore(BOUGHT, ITEMS);
    expect(boughtSummary(rows)).toBe('Milk, Bananas, Greek yogurt and 4 more');
    expect(boughtSummary(rows.slice(0, 2))).toBe('Milk, Bananas');
  });
});

describe('the add field’s recall', () => {
  const rows = boughtBefore(BOUGHT, ITEMS);

  it('[MEAL-32-e] past things matching what is typed, once 2 letters are typed, most bought first', () => {
    expect(recall(rows, 'p')).toEqual([]);
    expect(recall(rows, 'pap').map((r) => r.name)).toEqual(['Paper towels', 'Paprika']);
    expect(recall(rows, 'mi').map((r) => [r.name, r.state.kind])).toEqual([['Milk', 'on-list']]);
  });

  it('[MEAL-32-e] five at most', () => {
    const many = Array.from({ length: 8 }, (_, i) => b(`Tea ${i + 1}`, 8 - i, '2026-10-01'));
    expect(recall(boughtBefore(many, []), 'tea').map((r) => r.name)).toEqual([
      'Tea 1',
      'Tea 2',
      'Tea 3',
      'Tea 4',
      'Tea 5',
    ]);
  });
});

describe('Got recently’s Untick and Add again', () => {
  it('[MEAL-33-i] Untick on the day it was ticked, Add again from the next day', () => {
    expect(untickChoice('2026-10-18', TODAY)).toBe('untick');
    expect(untickChoice('2026-10-17', TODAY)).toBe('add-again');
    expect(untickChoice('2026-10-11', TODAY)).toBe('add-again');
    // Household days, across the end of DST and a year.
    expect(untickChoice('2026-10-31', '2026-11-01')).toBe('add-again');
    expect(untickChoice('2026-12-31', '2027-01-01')).toBe('add-again');
  });
});

// [NFR-13-o] Got recently's circle on the redesign (WP-134, D-166 (1)): a thing got today unticks with
// its green circle; one got on an earlier household day keeps Add again, its circle no button.
describe('[NFR-13-o] Got recently’s circle', () => {
  it('[NFR-13-o] today’s tick unticks; an earlier day’s is Add again', () => {
    expect(untickChoice('2026-12-18', '2026-12-18')).toBe('untick');
    expect(untickChoice('2026-12-17', '2026-12-18')).toBe('add-again');
  });
});
