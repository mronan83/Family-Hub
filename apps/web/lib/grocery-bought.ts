import { itemKey } from './grocery-merge';
import { daysBetween, monthDay, shortDay, type Bought } from './grocery-staples';

/**
 * [MEAL-32][US-725] Bought before (WP-131, D-163): everything the household has ever bought, with no
 * 7-day cut-off, to put back on this week's list in one tap as last time; and the add field's
 * recall of past things as a parent types. All day maths is on the household's calendar dates.
 */

/** Bought before shows this many rows before Show all (the owner's Q3). */
export const FIRST_ROWS = 10;
/** The add field offers at most this many past things. */
export const RECALL_MAX = 5;
/** ... once at least this many letters are typed. */
export const RECALL_MIN = 2;

/** What a row offers: Add; On the list (already open); Add back (under For later, D-160). */
export type BoughtState =
  { kind: 'add' } | { kind: 'on-list' } | { kind: 'for-later'; itemId: string };

export interface BoughtRow {
  key: string;
  name: string;
  buys: number;
  /** Its latest buy's day, and that item's details, put back by Add. */
  last: string;
  amount: string | null;
  categoryId: string | null;
  storeId: string | null;
  brandId: string | null;
  state: BoughtState;
}

/** The words of a name, lower case, for matching. */
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}%&']+/u)
    .filter(Boolean);

/**
 * [MEAL-32] Whether a name matches what's typed: every typed word starts a word of the name, its
 * capitals set aside ("pap" finds Paprika and Paper towels; "gr yog" finds Greek yogurt), or the
 * typed thing is the same thing (its plural or amount set aside: "2 lb tomato" finds Tomatoes).
 */
export function matches(name: string, typed: string): boolean {
  const q = words(typed);
  if (q.length === 0) return false;
  const w = words(name);
  if (q.every((t) => w.some((x) => x.startsWith(t)))) return true;
  const k = itemKey(typed);
  return k !== '' && k === itemKey(name);
}

/**
 * [MEAL-32] Bought before's rows (the owner's Q1 to Q3): every thing ever bought, most bought first,
 * the latest first on a tie; one open on the list says On the list; one under For later offers Add
 * back; anything else Add. `items` are the list's items (open and under For later).
 */
export function boughtBefore(
  bought: readonly Bought[],
  items: readonly { id: string; name: string; status: string }[],
): BoughtRow[] {
  const open = new Set(items.filter((i) => i.status === 'open').map((i) => itemKey(i.name)));
  const later = new Map(
    items.filter((i) => i.status === 'later').map((i) => [itemKey(i.name), i.id] as const),
  );
  return bought
    .filter((b) => b.buys > 0 && (b.last ?? b.days.at(-1)))
    .map((b): BoughtRow => {
      const laterId = later.get(b.key);
      return {
        key: b.key,
        name: b.name,
        buys: b.buys,
        last: (b.last ?? b.days.at(-1))!,
        amount: b.amount ?? null,
        categoryId: b.categoryId ?? null,
        storeId: b.storeId ?? null,
        brandId: b.brandId ?? null,
        state: open.has(b.key)
          ? { kind: 'on-list' }
          : laterId
            ? { kind: 'for-later', itemId: laterId }
            : { kind: 'add' },
      };
    })
    .sort(
      (a, b) =>
        b.buys - a.buys ||
        b.last.localeCompare(a.last) ||
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    );
}

/** [MEAL-32] Bought before searched: the rows whose name matches, in the same order. */
export function searchBought(rows: readonly BoughtRow[], typed: string): BoughtRow[] {
  return typed.trim() ? rows.filter((r) => matches(r.name, typed)) : [...rows];
}

/**
 * [MEAL-32] The add field's recall: past things matching what's typed, once 2 letters are typed,
 * most bought first, 5 at most. One already on the list is offered as On the list, with no Add.
 */
export function recall(rows: readonly BoughtRow[], typed: string): BoughtRow[] {
  if (typed.trim().length < RECALL_MIN) return [];
  return searchBought(rows, typed).slice(0, RECALL_MAX);
}

/**
 * [MEAL-32] When it was last got, from the household's today: "Got today", "Last got yesterday",
 * "Last got Fri, Oct 9" (this week), "Last got a week ago", "Last got 3 weeks ago" (to 8 weeks), then
 * "Last got Sep 12", with the year when it isn't this year's.
 */
export function lastGotWords(last: string, today: string): string {
  const d = daysBetween(last, today);
  if (d <= 0) return 'Got today';
  if (d === 1) return 'Last got yesterday';
  if (d < 7) return `Last got ${shortDay(last)}`;
  if (d < 14) return 'Last got a week ago';
  if (d < 56) return `Last got ${Math.floor(d / 7)} weeks ago`;
  return `Last got ${monthDay(last)}${last.slice(0, 4) === today.slice(0, 4) ? '' : `, ${last.slice(0, 4)}`}`;
}

/**
 * [MEAL-32] A Bought before row's second line: "Last got yesterday · 7 times · Kroger"; one under For
 * later says so first: "For later · 3 times · Costco".
 */
export function boughtLine(
  row: Pick<BoughtRow, 'last' | 'buys'> & { state?: BoughtState },
  today: string,
  store: string | null,
): string {
  const when = row.state?.kind === 'for-later' ? 'For later' : lastGotWords(row.last, today);
  return [when, `${row.buys} ${row.buys === 1 ? 'time' : 'times'}`, store]
    .filter(Boolean)
    .join(' · ');
}

/** [MEAL-32] Bought before's fold while closed: "Milk, Bananas, Eggs and 61 more", or none yet. */
export function boughtSummary(rows: readonly Pick<BoughtRow, 'name'>[]): string {
  if (rows.length === 0) return 'Nothing bought yet';
  const first = rows.slice(0, 3).map((r) => r.name);
  const rest = rows.length - first.length;
  return rest > 0 ? `${first.join(', ')} and ${rest} more` : first.join(', ');
}

/**
 * [MEAL-33] Got recently's button for a thing (the owner's Q8, D-163): Untick on the day it was
 * ticked, which takes the buy back (an undo); Add again from the next day, which puts it back on the
 * list and keeps the buy ("needed again", Q7). Days are the household's.
 */
export function untickChoice(tickedDay: string, today: string): 'untick' | 'add-again' {
  return tickedDay < today ? 'add-again' : 'untick';
}
