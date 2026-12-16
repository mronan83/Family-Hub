#!/usr/bin/env node
// [MEAL-33] Counts what each household's grocery history can teach (grocery-report workflow, WP-131,
// D-163). Reads the JSON lines scripts/grocery-report.sql prints (a thing is only its buy days, as days
// before the household's today) and prints counts only: how many things have 3 or more buys in the
// last 90 days, how many pass today's rule (D-150) and how many would pass D-163, and the history's
// ticks against its removals. Nothing here can name a thing: the input has no names.
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

// --- Today's rule (D-150, as lib/grocery-staples.ts has it) ------------------------------------

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * D-150: 4 buys at least; the gap is the median of the gaps between the last 8 buys, and the middle
 * half of those gaps spans no more than half of it. `days` are day numbers, oldest first.
 */
export function d150(days, today) {
  if (days.length < 4) return { state: 'learning' };
  const last8 = days.slice(-8);
  const gaps = last8.slice(1).map((d, i) => d - last8[i]);
  const mid = median(gaps);
  const sorted = [...gaps].sort((a, b) => a - b);
  const cut = Math.floor(sorted.length / 4);
  const middle = sorted.slice(cut, sorted.length - cut);
  if (mid < 1 || middle.at(-1) - middle[0] > mid / 2) return { state: 'irregular' };
  const gap = Math.round(mid);
  const last = days.at(-1);
  const stopped = today - last >= 3 * gap;
  const due = last + gap - (gap > 7 ? 2 : 1);
  return { state: 'learned', gap, stopped, due: !stopped && today >= due };
}

// --- D-163, as proposed to the owner -------------------------------------------------------------

/** Near: within a quarter of the rhythm, rounded up, at least a day (weekly: 5 to 9 days). */
export const near = (r) => Math.max(1, Math.ceil(r / 4));

/** Choosing the rhythm: how many gaps land near it, how many fall short, how many skips. */
function score(gaps, r) {
  let at1 = 0;
  let short = 0;
  let skips = 0;
  for (const g of gaps) {
    if (Math.abs(g - r) <= near(Math.min(g, r))) at1 += 1;
    else if (g < r) short += 1;
    else skips += Math.ceil((g - near(r)) / r) - 1;
  }
  return { at1, short, skips };
}

/**
 * D-163 on a thing's buy days (day numbers, oldest first, one a day). The window is the 90 days up to
 * `end` (its last buy, as recommended to the owner, or today): at least 3 buys in it. The rhythm is
 * the gap most gaps land near (then the fewest short gaps, the fewest skips, the gap seen most, the
 * first). Against it a gap lands near 1×, 2× (1 skip) or 3× (2 skips); a gap between those counts the
 * skips it covers, rounded up; a gap too short to be near the rhythm (an extra trip) is left out. A
 * staple has the rhythm seen twice (2 gaps near 1×) and at most 2 skips. Due a rhythm after its last
 * buy, a day early (two for a rhythm over a week); stopped once more than 2 skips late.
 */
export function d163(days, today, { end = 'last' } = {}) {
  const last = days.at(-1);
  const to = end === 'last' ? last : today;
  const inWindow = days.filter((d) => d > to - 90 && d <= to);
  if (inWindow.length < 3) return { state: 'learning', buys: inWindow.length };
  const gaps = inWindow.slice(1).map((d, i) => d - inWindow[i]);
  const seen = (r) => gaps.filter((g) => g === r).length;
  const [best] = [...new Set(gaps)]
    .map((r) => ({ r, ...score(gaps, r), seen: seen(r), first: gaps.indexOf(r) }))
    .sort(
      (a, b) =>
        b.at1 - a.at1 ||
        a.short - b.short ||
        a.skips - b.skips ||
        b.seen - a.seen ||
        a.first - b.first,
    );
  const r = best.r;
  const t = near(r);
  let at1 = 0;
  let skips = 0;
  let extra = 0;
  for (const g of gaps) {
    if (g < r - t) extra += 1;
    else if (g <= r + t) at1 += 1;
    else skips += Math.ceil((g - t) / r) - 1;
  }
  const base = { buys: inWindow.length, rhythm: r, at1, skips, extra };
  if (at1 < 2) return { state: 'learning', ...base };
  if (skips > 2) return { state: 'irregular', ...base };
  const stopped = today - last > 3 * r + t;
  const due = last + r - (r > 7 ? 2 : 1);
  return { state: 'learned', ...base, stopped, due: !stopped && today >= due };
}

// --- The report ----------------------------------------------------------------------------------

/** A household's counts, from its line of JSON. `things` are lists of days before today. */
export function counts(hh) {
  const today = 0;
  const things = hh.things.map((ago) => [...new Set(ago)].map((a) => -a).sort((a, b) => a - b));
  const in90 = (days) => days.filter((d) => d > today - 90).length;
  const n = (pred) => things.filter(pred).length;
  const old = things.map((d) => d150(d, today));
  const byLast = things.map((d) => d163(d, today, { end: 'last' }));
  const byToday = things.map((d) => d163(d, today, { end: 'today' }));
  const k = (xs, pred) => xs.filter(pred).length;
  return {
    h: hh.h,
    historyDays: hh.historyDays,
    thingsAdded: hh.thingsAdded,
    thingsBought: things.length,
    buys3in90: n((d) => in90(d) >= 3),
    buys4in90: n((d) => in90(d) >= 4),
    buys4ever: n((d) => d.length >= 4),
    d150Learned: k(old, (x) => x.state === 'learned'),
    d150Irregular: k(old, (x) => x.state === 'irregular'),
    d150Due: k(old, (x) => x.due),
    d163Learned: k(byLast, (x) => x.state === 'learned'),
    d163Irregular: k(byLast, (x) => x.state === 'irregular'),
    d163Due: k(byLast, (x) => x.due),
    d163TodayLearned: k(byToday, (x) => x.state === 'learned'),
    events: hh.events ?? {},
    events90: hh.events90 ?? {},
    ...keepCounts(hh),
  };
}

/** [MEAL-33] The planner's Q7: unticks on the tick's day or later, and the counts read that way. */
function keepCounts(hh) {
  const today = 0;
  const things = (hh.thingsKeep ?? []).map((ago) =>
    [...new Set(ago)].map((a) => -a).sort((a, b) => a - b),
  );
  const in90 = (days) => days.filter((d) => d > today - 90).length;
  const later = hh.untickLaterDays ?? [];
  const mid = later.length ? later[Math.floor(later.length / 2)] : null;
  return {
    untickSameDay: hh.untickSameDay ?? 0,
    untickLaterDay: hh.untickLaterDay ?? 0,
    untickLaterMedianDays: mid,
    keepBuys3in90: things.filter((d) => in90(d) >= 3).length,
    keepD150: things.filter((d) => d150(d, today).state === 'learned').length,
    keepD163: things.filter((d) => d163(d, today, { end: 'last' }).state === 'learned').length,
    keepD163Due: things.filter((d) => d163(d, today, { end: 'last' }).due).length,
  };
}

const KINDS = ['added', 'ticked', 'unticked', 'removed', 'parked', 'unparked', 'merged', 'changed'];

/** The report as markdown tables: counts only. */
export function report(lines) {
  const out = [];
  for (const line of lines) {
    const c = counts(line);
    const row = (label, v) => out.push(`| ${label} | ${v ?? 0} |`);
    out.push(
      `## ${c.h}: grocery history of ${c.historyDays ?? 0} days`,
      '',
      '| What | Count |',
      '|---|---|',
    );
    row('Things ever on the list', c.thingsAdded);
    row('Things ever ticked (Bought before would list these)', c.thingsBought);
    row('Things with 3+ buys in the last 90 days', c.buys3in90);
    row('Things with 4+ buys in the last 90 days', c.buys4in90);
    row('Things with 4+ buys ever', c.buys4ever);
    row("Pass today's rule (D-150): a steady gap", c.d150Learned);
    row("Today's rule: 4+ buys at no steady gap", c.d150Irregular);
    row("Today's rule: due now, before the list or a choice holds it back", c.d150Due);
    row('Would pass D-163 (90 days up to its last buy)', c.d163Learned);
    row('D-163: rhythm seen twice but more than 2 skips', c.d163Irregular);
    row('D-163: due now, before the list or a choice holds it back', c.d163Due);
    row('Would pass D-163 (90 days up to today)', c.d163TodayLearned);
    row('Unticks on the same day as their tick (an undo)', c.untickSameDay);
    row('Unticks on a later day than their tick (a re-add)', c.untickLaterDay);
    row('... days from tick to that untick, the median', c.untickLaterMedianDays ?? '-');
    row('Q7, a later-day untick keeps its buy: things with 3+ buys in 90 days', c.keepBuys3in90);
    row("Q7: pass today's rule (D-150)", c.keepD150);
    row('Q7: would pass D-163 (90 days up to its last buy)', c.keepD163);
    row('Q7: D-163 due now', c.keepD163Due);
    out.push('', '| Event | All time | Last 90 days |', '|---|---|---|');
    for (const kind of KINDS)
      out.push(`| ${kind} | ${c.events[kind] ?? 0} | ${c.events90[kind] ?? 0} |`);
    out.push('');
  }
  if (!lines.length) out.push('No households.');
  return out.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const lines = readFileSync(0, 'utf8')
    .split('\n')
    .filter((l) => l.trim().startsWith('{'))
    .map((l) => JSON.parse(l));
  console.log(report(lines));
}
