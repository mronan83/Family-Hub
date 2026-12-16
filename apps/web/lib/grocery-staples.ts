import { itemKey } from './grocery-merge';

/**
 * [MEAL-21][US-716] Staples by how often they run out (WP-106, D-138 (7), D-150), learned by rhythm
 * ([MEAL-33][US-726] WP-131, D-163). From the ticks in each thing's history FamilyWise learns the
 * rhythm it is bought at, allowing up to 2 skips in 90 days; a thing due again and not on the list is
 * suggested under Running low? on Groceries, and Home's card says how many. Nothing is added by
 * itself. All the day maths is on the household's calendar dates ("YYYY-MM-DD"), never on the clock.
 */

/** [MEAL-33] A staple needs this many buys in its window (D-163 (3)). */
export const MIN_BUYS = 3;
/** [MEAL-33] The window: this many days up to its last buy (D-163, the owner's Q4). */
export const WINDOW_DAYS = 90;
/** [MEAL-33] At most this many skipped rhythms in the window, and late by no more than this. */
export const MAX_SKIPS = 2;

/**
 * A thing's buys, as `grocery_bought()` reads them from its history (D-150): a tick is a buy, at a
 * board too; an untick takes it back; one a household day; a removal or a park never.
 */
export interface Bought {
  /** Its merge key (capitals, plural and amount set aside), and the name at its latest buy. */
  key: string;
  name: string;
  /** How many buys ever, and the days of those in the 90 days up to its latest, oldest first. */
  buys: number;
  days: string[];
  /** [MEAL-32] Its latest buy's day, and that item's aisle, store, brand and amount (Bought before). */
  last?: string;
  categoryId?: string | null;
  storeId?: string | null;
  brandId?: string | null;
  amount?: string | null;
}

/** Days from one calendar date to another ("2026-10-09" → "2026-10-18" is 9), DST or not. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** A calendar date plus some days. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** [MEAL-33] Near the rhythm: within a quarter of it, rounded up, at least a day (weekly: 5 to 9). */
export function near(rhythm: number): number {
  return Math.max(1, Math.ceil(rhythm / 4));
}

/**
 * [MEAL-33] The skips a gap counts against a rhythm (D-163): 0 near 1×, 1 near 2×, 2 near 3×; a gap
 * between those counts the skips it covers, rounded up (10 days on a weekly is 1). A gap too short
 * to be near the rhythm is an extra trip: null, left out (the owner's Q5).
 */
export function skipsIn(gap: number, rhythm: number): number | null {
  const t = near(rhythm);
  if (gap < rhythm - t) return null;
  if (gap <= rhythm + t) return 0;
  return Math.ceil((gap - t) / rhythm) - 1;
}

export type Learned =
  /** Fewer than 3 buys in its window, or its rhythm not yet seen twice. */
  | { state: 'learning'; buys: number; gap?: number; skips?: number }
  /** Its rhythm seen twice, but more than 2 skips in the window. */
  | { state: 'irregular'; buys: number; gap: number; skips: number }
  | { state: 'learned'; buys: number; gap: number; skips: number; last: string };

/**
 * [MEAL-33] What a thing's buys teach (D-163). `days` are its buy days, oldest first, one a day;
 * only the 90 days up to the latest count, and at least 3 buys there. The rhythm is the gap most gaps
 * land near (then the one with the fewest gaps falling short, the fewest skips, seen most, first).
 * It is a staple once its rhythm is seen twice (2 gaps near 1×) with at most 2 skips; an extra trip
 * is left out. `gap` is the rhythm, in days.
 */
export function learn(days: readonly string[]): Learned {
  const last = days.at(-1);
  const inWindow = last ? days.filter((d) => daysBetween(d, last) < WINDOW_DAYS) : [];
  const buys = inWindow.length;
  if (buys < MIN_BUYS) return { state: 'learning', buys };
  const gaps = inWindow.slice(1).map((d, i) => daysBetween(inWindow[i]!, d));
  const score = (r: number) => {
    let at1 = 0;
    let short = 0;
    let skips = 0;
    for (const g of gaps) {
      if (Math.abs(g - r) <= near(Math.min(g, r))) at1 += 1;
      else if (g < r) short += 1;
      else skips += Math.ceil((g - near(r)) / r) - 1;
    }
    return {
      r,
      at1,
      short,
      skips,
      seen: gaps.filter((g) => g === r).length,
      first: gaps.indexOf(r),
    };
  };
  const best = [...new Set(gaps)]
    .filter((r) => r >= 1)
    .map(score)
    .sort(
      (a, b) =>
        b.at1 - a.at1 ||
        a.short - b.short ||
        a.skips - b.skips ||
        b.seen - a.seen ||
        a.first - b.first,
    )[0];
  if (!best) return { state: 'learning', buys };
  const gap = best.r;
  const counted = gaps.map((g) => skipsIn(g, gap)).filter((k): k is number => k !== null);
  const at1 = counted.filter((k) => k === 0).length;
  const skips = counted.reduce((a, k) => a + k, 0);
  if (at1 < 2) return { state: 'learning', buys, gap, skips };
  if (skips > MAX_SKIPS) return { state: 'irregular', buys, gap, skips };
  return { state: 'learned', buys, gap, skips, last: last! };
}

/** [MEAL-33] Stopped once more than 2 skips late: past the near range of 3× its rhythm (D-163 (7)). */
export function stopped(last: string, gap: number, today: string): boolean {
  return daysBetween(last, today) > (MAX_SKIPS + 1) * gap + near(gap);
}

/** [MEAL-21] Due a day before the gap is up; two days before for a gap over a week (D-138 (7)). */
export function dueDay(last: string, gap: number): string {
  return addDays(last, gap - (gap > 7 ? 2 : 1));
}

/** [MEAL-21] "every 5 days", "every week", "every 2 weeks": a gap as Groceries says it. */
export function gapWords(gap: number): string {
  if (gap === 1) return 'every day';
  if (gap === 7) return 'every week';
  if (gap < 14) return `every ${gap} days`;
  return `every ${Math.round(gap / 7)} weeks`;
}

/** The household's choice for a thing (`grocery_staple`): Not now until a day, or Don't suggest. */
export interface StapleChoice {
  key: string;
  /** Not now: hidden until this day (D-150: one more gap). */
  notNowUntil: string | null;
  /** Don't suggest: when it was chosen; none while suggested. */
  offAt: string | null;
}

export type StapleStatus =
  | { kind: 'on-list' }
  /** [MEAL-31] Under For later: Add back is there, so it isn't suggested too (D-160 (5)). */
  | { kind: 'for-later' }
  | { kind: 'asked' }
  | { kind: 'running-low'; due: string }
  | { kind: 'due'; due: string }
  | { kind: 'not-now'; until: string }
  | { kind: 'stopped' };

export interface Staple {
  key: string;
  name: string;
  /** Its rhythm, in days, and the skips in its window (D-163). */
  gap: number;
  skips: number;
  last: string;
  status: StapleStatus;
}

/** [MEAL-33] Why a thing isn't a staple yet: too few buys, its rhythm seen once, or too many skips. */
export interface StillLearning {
  key: string;
  name: string;
  buys: number;
  /** Buys in its window; the rhythm if one is seen, and its skips against it. */
  inWindow: number;
  gap?: number;
  skips?: number;
  irregular: boolean;
}

export interface StaplesView {
  /** Running low?: due, not on the list, not asked for, not Not now, most overdue first. */
  runningLow: Staple[];
  /** Every thing learned, A to Z, with its status; those turned off are in `off` instead. */
  learned: Staple[];
  /** Still learning: too few buys in 90 days, its rhythm seen once, or too many skips; most bought first. */
  learning: StillLearning[];
  /** Don't suggest: until Suggest again. */
  off: { key: string; name: string; offAt: string }[];
}

/**
 * [MEAL-21] Every thing's state on a day. `open` and `asked` are the merge keys open on the list and
 * of the asks waiting for a grown-up (a waiting ask holds its thing back, D-150 Q4); `later`, those
 * under For later (held back too, D-160 (5)). A thing is
 * running low once its due day has come, until more than 2 skips late (stopped; its next buy starts
 * it again, D-163). Not now hides it until its day; Don't suggest until Suggest again.
 */
export function staples(
  bought: readonly Bought[],
  choices: readonly StapleChoice[],
  today: string,
  open: ReadonlySet<string>,
  asked: ReadonlySet<string> = new Set(),
  later: ReadonlySet<string> = new Set(),
): StaplesView {
  const choiceOf = new Map(choices.map((c) => [c.key, c]));
  const out: StaplesView = { runningLow: [], learned: [], learning: [], off: [] };
  for (const b of bought) {
    const l = learn(b.days);
    const choice = choiceOf.get(b.key);
    if (choice?.offAt) {
      out.off.push({ key: b.key, name: b.name, offAt: choice.offAt });
      continue;
    }
    if (l.state !== 'learned') {
      out.learning.push({
        key: b.key,
        name: b.name,
        buys: b.buys,
        inWindow: l.buys,
        ...(l.gap ? { gap: l.gap } : {}),
        ...(l.skips !== undefined ? { skips: l.skips } : {}),
        irregular: l.state === 'irregular',
      });
      continue;
    }
    const due = dueDay(l.last, l.gap);
    const status: StapleStatus = open.has(b.key)
      ? { kind: 'on-list' }
      : later.has(b.key)
        ? { kind: 'for-later' }
        : asked.has(b.key)
          ? { kind: 'asked' }
          : stopped(l.last, l.gap, today)
            ? { kind: 'stopped' }
            : today < due
              ? { kind: 'due', due }
              : choice?.notNowUntil && today < choice.notNowUntil
                ? { kind: 'not-now', until: choice.notNowUntil }
                : { kind: 'running-low', due };
    const s: Staple = {
      key: b.key,
      name: b.name,
      gap: l.gap,
      skips: l.skips,
      last: l.last,
      status,
    };
    out.learned.push(s);
    if (status.kind === 'running-low') out.runningLow.push(s);
  }
  const az = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  out.learned.sort(az);
  out.off.sort(az);
  out.learning.sort((a, b) => b.buys - a.buys || az(a, b));
  out.runningLow.sort((a, b) => {
    const da = a.status.kind === 'running-low' ? a.status.due : '';
    const db = b.status.kind === 'running-low' ? b.status.due : '';
    return da.localeCompare(db) || az(a, b);
  });
  return out;
}

/** [MEAL-21] Not now hides a thing until one more gap has passed, from today (D-138 (7)). */
export function notNowUntil(today: string, gap: number): string {
  return addDays(today, gap);
}

/** [MEAL-21] Home's Groceries card: "3 running low", or nothing when none is due (D-150 Q2). */
export function runningLowLine(n: number): string | null {
  return n > 0 ? `${n} running low` : null;
}

/** [MEAL-33] "1 skip in 90 days", "2 skips in 90 days", or nothing with none. */
export function skipWords(skips: number): string | null {
  if (skips <= 0) return null;
  return `${skips} ${skips === 1 ? 'skip' : 'skips'} in 90 days`;
}

/** [MEAL-33] A learned staple's rhythm in Staples: "Every 2 weeks · 1 skip in 90 days". */
export function rhythmWords(s: Pick<Staple, 'gap' | 'skips'>): string {
  const every = gapWords(s.gap);
  return [every[0]!.toUpperCase() + every.slice(1), skipWords(s.skips)].filter(Boolean).join(' · ');
}

/**
 * [MEAL-33] Why a thing is still being learned (D-163): "2 buys in 90 days", "every week, seen once:
 * one more on time makes it a staple", "every week, but 4 skips in 90 days; 2 at most", "no steady
 * rhythm yet" (its gaps fit no rhythm seen even once with 2 skips or fewer).
 */
export function learningWords(
  l: Pick<StillLearning, 'inWindow' | 'gap' | 'skips' | 'irregular'>,
): string {
  if (l.inWindow < MIN_BUYS) return `${l.inWindow} ${l.inWindow === 1 ? 'buy' : 'buys'} in 90 days`;
  if (l.irregular && l.gap) {
    return `${gapWords(l.gap)}, but ${l.skips} skips in 90 days; ${MAX_SKIPS} at most`;
  }
  if (l.gap && (l.skips ?? 0) <= MAX_SKIPS) {
    return `${gapWords(l.gap)}, seen once: one more on time makes it a staple`;
  }
  return 'no steady rhythm yet';
}

/** [MEAL-21] Staples' fold while closed: "8 learned · 23 still learning · 1 not suggested". */
export function staplesSummary(v: StaplesView): string {
  const parts = [`${v.learned.length} learned`, `${v.learning.length} still learning`];
  if (v.off.length) parts.push(`${v.off.length} not suggested`);
  return parts.join(' · ');
}

const dayFormat = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });
/** "Fri, Oct 9" for "2026-10-09". */
export const shortDay = (iso: string) =>
  dayFormat(iso, { weekday: 'short', month: 'short', day: 'numeric' });
/** "Oct 29" for "2026-10-29". */
export const monthDay = (iso: string) => dayFormat(iso, { month: 'short', day: 'numeric' });

/** [MEAL-21] A Running low? row's second line: "Usually every 9 days · last got Fri, Oct 9 · Kroger". */
export function runningLowWords(s: Pick<Staple, 'gap' | 'last'>, store: string | null): string {
  return [`Usually ${gapWords(s.gap)}`, `last got ${shortDay(s.last)}`, store]
    .filter(Boolean)
    .join(' · ');
}

/** [MEAL-21] A learned staple's state in Staples: "On the list", "Due Oct 29", … */
export function statusWords(s: Pick<Staple, 'status' | 'last'>): string {
  const st = s.status;
  switch (st.kind) {
    case 'on-list':
      return 'On the list';
    case 'for-later':
      return 'For later';
    case 'asked':
      return 'Asked for';
    case 'running-low':
      return 'Running low';
    case 'due':
      return `Due ${monthDay(st.due)}`;
    case 'not-now':
      return `Not now, until ${monthDay(st.until)}`;
    case 'stopped':
      return `Not got since ${monthDay(s.last)}, so not suggested`;
  }
}

/**
 * [MEAL-21] How many staples are running low for Home's line (D-150 Q2), from Groceries' data: its
 * open items and waiting asks hold their things back.
 */
export function runningLowCount(
  data: {
    items: readonly { name: string; status: string }[];
    asks?: readonly { name: string }[];
    bought?: readonly Bought[];
    stapleChoices?: readonly StapleChoice[];
  },
  today: string,
): number {
  return staples(
    data.bought ?? [],
    data.stapleChoices ?? [],
    today,
    new Set(data.items.filter((i) => i.status === 'open').map((i) => itemKey(i.name))),
    new Set((data.asks ?? []).map((a) => itemKey(a.name))),
    new Set(data.items.filter((i) => i.status === 'later').map((i) => itemKey(i.name))),
  ).runningLow.length;
}
