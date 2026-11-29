import { describe, expect, it } from 'vitest';
import {
  forLater,
  forLaterSummary,
  type GroceryItem,
  gotRecently,
  laterLine,
  parkedLine,
  sections,
  storeChips,
  whyLines,
} from './groceries';
import { runningLowCount, staples, statusWords, addDays, type Bought } from './grocery-staples';

// [MEAL-31] Not this week, and For later (WP-127, D-160), on made-up items. Times are fixed instants;
// nothing reads the clock.

const ALEX = { id: 'm1', name: 'Alex', userId: 'u1', avatarKey: null, color: 'member-1' };
const SAM = { id: 'm2', name: 'Sam', userId: 'u2', avatarKey: null, color: 'member-2' };
const PEOPLE = [ALEX, SAM];
const TZ = 'America/Chicago';
// Sun, Oct 18, 2026, 4:22 pm in Chicago.
const NOW = Date.parse('2026-10-18T21:22:00Z');

let n = 0;
const item = (name: string, o: Partial<GroceryItem> = {}): GroceryItem => ({
  id: `i${(n += 1)}`,
  name,
  amount: null,
  categoryId: 'c1',
  storeId: null,
  brandId: null,
  status: 'open',
  tickedAt: null,
  tickedBy: null,
  createdAt: '2026-10-01T12:00:00Z',
  reasons: [],
  ...o,
});
const parked = (name: string, at: string, by = 'u1', o: Partial<GroceryItem> = {}) =>
  item(name, { status: 'later', parkedAt: at, parkedBy: by, ...o });

describe('For later', () => {
  const coconut = parked('Coconut water', '2026-10-11T15:00:00Z', 'u1', { amount: '×2' });
  const shells = parked('Taco shells', '2026-10-04T15:00:00Z', 'u2');
  const peanut = parked('Peanut butter', '2026-10-18T21:21:00Z');
  const milk = item('Milk');
  const coffee = item('Coffee', { status: 'ticked', tickedAt: '2026-10-17T21:00:00Z' });
  const all = [milk, coconut, shells, peanut, coffee];

  it('[MEAL-31-h] lists what is parked, newest first, and nothing else', () => {
    expect(forLater(all).map((i) => i.name)).toEqual([
      'Peanut butter',
      'Coconut water',
      'Taco shells',
    ]);
  });

  it('[MEAL-31-h] a parked thing is off the list, its store chips and Got recently', () => {
    const cats = [
      { id: 'c1', name: 'Pantry', icon: 'x', starterKey: null, isOther: false, sortOrder: 1 },
    ];
    expect(sections(all, cats).flatMap((s) => s.items.map((i) => i.name))).toEqual(['Milk']);
    expect(storeChips(all, [])[0]!.count).toBe(1);
    expect(gotRecently(all, NOW).map((i) => i.name)).toEqual(['Coffee']);
  });

  it('[MEAL-31-h] the fold while closed: the newest, the next, and how many more', () => {
    expect(forLaterSummary(forLater(all))).toEqual({
      first: 'Peanut butter',
      rest: ', Coconut water, and 1 more',
    });
    expect(forLaterSummary([peanut])).toEqual({ first: 'Peanut butter', rest: '' });
    expect(forLaterSummary([peanut, coconut])).toEqual({
      first: 'Peanut butter',
      rest: ', Coconut water',
    });
    expect(forLaterSummary([])).toBeNull();
  });

  it('[MEAL-31-h] when and by whom, in the household’s days', () => {
    expect(parkedLine(peanut, PEOPLE, TZ, NOW)).toBe('For later today · Alex');
    expect(parkedLine(coconut, PEOPLE, TZ, NOW)).toBe('Since Oct 11 · Alex');
    expect(parkedLine(shells, PEOPLE, TZ, NOW)).toBe('Since Oct 4 · Sam');
    // 11:30 pm on Oct 17 in Chicago is Oct 18 in UTC: still Oct 17 for the family.
    expect(parkedLine(parked('Late', '2026-10-18T04:30:00Z'), PEOPLE, TZ, NOW)).toBe(
      'Since Oct 17 · Alex',
    );
    // Midnight UTC is still the evening before in Chicago, so not "today".
    expect(parkedLine(parked('Edge', '2026-10-18T00:00:00Z'), PEOPLE, TZ, NOW)).toBe(
      'Since Oct 17 · Alex',
    );
    // Across the end of DST (Nov 1, 2026): the day is the family's.
    const afterDst = Date.parse('2026-11-02T18:00:00Z');
    expect(parkedLine(parked('Dst', '2026-11-01T06:30:00Z'), PEOPLE, TZ, afterDst)).toBe(
      'Since Nov 1 · Alex',
    );
    expect(parkedLine(parked('Gone', '2026-10-11T15:00:00Z', 'u9'), PEOPLE, TZ, NOW)).toBe(
      'Since Oct 11',
    );
  });

  it('[MEAL-31-h] a meal taken off the plan while parked says so', () => {
    const offPlan = parked('Taco shells', '2026-10-04T15:00:00Z', 'u2', {
      reasons: [
        {
          kind: 'meal',
          byUser: 'u2',
          memberId: null,
          mealPlanEntryId: null,
          label: 'Tacos, Oct 6',
          amount: '×2',
          createdAt: '2026-10-01T12:00:00Z',
        },
      ],
    });
    expect(whyLines(offPlan, PEOPLE)).toEqual([
      { kind: 'meal', label: 'Tacos, Oct 6 · off the plan' },
    ]);
  });

  it('[MEAL-31-h] typing a parked thing says adding brings that one back', () => {
    expect(laterLine('coconut waters', all)?.has).toBe('Coconut water ×2');
    expect(laterLine('milk', all)).toBeNull();
    expect(laterLine('', all)).toBeNull();
  });
});

describe('For later and staples', () => {
  const TODAY = '2026-10-18';
  const butter: Bought = {
    key: 'butter',
    name: 'Butter',
    buys: 5,
    days: [36, 27, 19, 9, 0].map((d) => addDays('2026-10-09', -d)),
  };

  it('[MEAL-31-f] a staple under For later is not suggested, and Staples says For later', () => {
    const free = staples([butter], [], TODAY, new Set());
    expect(free.runningLow.map((s) => s.key)).toEqual(['butter']);
    const held = staples([butter], [], TODAY, new Set(), new Set(), new Set(['butter']));
    expect(held.runningLow).toEqual([]);
    expect(held.learned[0]!.status).toEqual({ kind: 'for-later' });
    expect(statusWords(held.learned[0]!)).toBe('For later');
  });

  it('[MEAL-31-f] Home’s count holds a parked staple back too', () => {
    const data = { items: [{ name: 'Butter', status: 'later' }], bought: [butter] };
    expect(runningLowCount(data, TODAY)).toBe(0);
    expect(runningLowCount({ items: [], bought: [butter] }, TODAY)).toBe(1);
  });
});
