'use client';

import { Icon } from '@familywise/ui';
import { type RefObject, useLayoutEffect, useRef, useState } from 'react';

/** What a part that holds more than fits has out of sight: how many of its rows, below and above. */
export interface Hidden {
  /** Rows that start out of sight. */
  below: number;
  /** The rest of the last row in view, one taller than the part. */
  rest: boolean;
  above: number;
}

const NONE: Hidden = { below: 0, rest: false, above: 0 };
/** Rounding: a row whose foot is within this of the edge is whole. */
const EPS = 1.5;

/** What counts as a row in a part, and what is never cut through (see `wholeRows`). */
export interface RowsOf {
  /** Finds its rows. */
  units: string;
  /** Finds the lines of a row, for one taller than the part. */
  lines?: string;
  /**
   * What stands across rows and is never cut through: now's time, in the column before the rows'
   * own (its width is where that column ends).
   */
  keep?: string;
  /** Things in a row that may be shown without the rest of it (an hour's events). */
  parts?: string;
  /** Words that stand across rows (a block over two hours): the cut moves up clear of their lines. */
  across?: string;
  /** Rows that are cards: their own room under their words shows too. */
  boxed?: boolean;
  /** The height its "N more" button covers at the bottom. */
  foot?: number;
}

/**
 * [BRD-09-c] A part of Home that scrolls never shows a line cut through (WP-145): at rest it starts
 * at a row's top and ends at a row's foot, and what doesn't fit is out of sight and counted (`show`).
 *
 * The part keeps its place and size; only what is drawn is clipped, so nothing here can move the
 * layout it measures. A row taller than the part is cut between its own lines instead.
 */
function wholeRows(
  el: HTMLElement,
  { units, lines, keep, parts, across, boxed, foot = 0 }: RowsOf,
  show: (next: (was: Hidden) => Hidden) => void,
) {
  /** Where it last came to rest, and where the next rows start: a row not shown whole is next. */
  let rested = { at: 0, next: 0 };
  let still: ReturnType<typeof setTimeout> | undefined;

  const fit = () => {
    const spacer = el.querySelector<HTMLElement>(':scope > .fw-more__room');
    const height = el.clientHeight;
    const zoom = el.getBoundingClientRect().height / (el.offsetHeight || 1) || 1;
    const { top, left } = el.getBoundingClientRect();
    const spans = (within: Element, sel: string, box = false) =>
      [...within.querySelectorAll<HTMLElement>(sel)]
        .map((n) => {
          const r = n.getBoundingClientRect();
          // A row's own room under its words may go; its words may not (nor any of a drawn `box`).
          const under = box ? 0 : parseFloat(getComputedStyle(n).paddingBottom) || 0;
          return {
            el: n,
            right: (r.right - left) / zoom,
            from: (r.top - top) / zoom + el.scrollTop,
            to: (r.bottom - top) / zoom + el.scrollTop - under,
          };
        })
        .filter((r) => r.to > r.from);
    const rows = spans(el, units, boxed);
    const end = rows.length ? Math.max(...rows.map((r) => r.to)) : 0;
    const same = (h: Hidden) => (p: Hidden) =>
      p.below === h.below && p.rest === h.rest && p.above === h.above ? p : h;
    if (end <= height + EPS || height === 0) {
      el.style.clipPath = '';
      if (spacer) spacer.style.height = '0px';
      if (el.scrollTop) el.scrollTop = 0;
      rested = { at: 0, next: 0 };
      show(same(NONE));
      return;
    }
    const room = height - foot;
    // Room after the last row, so it can be scrolled clear of the button and to a row's top.
    const lastPage = rows.find((r) => end - r.from <= room + EPS) ?? rows.at(-1)!;
    // A last row taller than the part ends at its own last lines, or they could never be read.
    const ending =
      lines && end - lastPage.from > room + EPS
        ? spans(lastPage.el, lines).filter((r) => r.from > lastPage.from + EPS)
        : [];
    const max = (ending.find((r) => end - r.from <= room + EPS) ?? ending.at(-1) ?? lastPage).from;
    if (spacer) spacer.style.height = `${Math.ceil(max + height)}px`;
    // Rest on the nearest row's top.
    const at = Math.min(el.scrollTop, max);
    const kept = keep ? spans(el, keep) : [];
    // The lines of what stands across rows, one by one: the cut may pass between two of them.
    const words = across
      ? [...el.querySelectorAll(across)].flatMap((n) => {
          const range = document.createRange();
          range.selectNodeContents(n);
          return [...range.getClientRects()].map((r) => ({
            from: (r.top - top) / zoom + el.scrollTop,
            to: (r.bottom - top) / zoom + el.scrollTop,
          }));
        })
      : [];
    const sliced = (y: number) => words.some((w) => w.from < y - EPS && w.to > y + EPS);
    const starts = rows.map((r) => r.from).filter((f) => f <= max + EPS && !sliced(f));
    // A row taller than the part is read line by line: any place inside it may be a start.
    const tall = rows.find((r) => r.to - r.from > room && at > r.from + EPS && at < r.to);
    const inner = tall && lines ? spans(tall.el, lines).map((r) => r.from) : [];
    const rest = [0, ...starts, ...inner].reduce((a, b) =>
      Math.abs(b - at) < Math.abs(a - at) ? b : a,
    );
    if (Math.abs(rest - el.scrollTop) > 1) el.scrollTop = rest;
    const from = el.scrollTop;
    // The last row that is whole; failing one, the last whole line of the row at the top.
    let cut = Math.max(0, ...rows.filter((r) => r.to <= from + room + EPS).map((r) => r.to));
    if (cut <= from + EPS) {
      const first = rows.find((r) => r.to > from + EPS);
      const own = first && lines ? spans(first.el, lines) : [];
      cut = Math.max(from, ...own.filter((r) => r.to <= from + room + EPS).map((r) => r.to));
    }
    // Up past each line it would slice, until it slices none.
    while (cut > from + EPS && sliced(cut)) {
      cut = Math.min(
        ...words.filter((w) => w.from < cut - EPS && w.to > cut + EPS).map((w) => w.from),
      );
    }
    // Of the next row, what of it is whole: everything above the first thing that isn't.
    if (parts) {
      const next = spans(el, parts, true).filter((r) => r.to > cut + EPS);
      const over = next.filter((r) => r.to > from + room + EPS);
      const whole = Math.min(...over.map((r) => r.from));
      const held = next.filter((r) => r.to <= whole + EPS && r.to <= from + room + EPS);
      cut = Math.max(cut, ...held.map((r) => r.to));
    }
    const after = rows.find((r) => r.to > cut + EPS)?.from ?? cut;
    rested = { at: from, next: after > from + EPS ? after : cut };
    // What is kept stands in a column of its own beside the rows. Across the foot it is drawn whole,
    // past the rows' own foot; across the top it is out of sight, not half in it. Clockwise from the
    // rows' top left: the rows, then that column.
    const y = (n: number) => `${Math.max(0, n - from).toFixed(1)}px`;
    const tab = kept.find((k) => k.from < cut && k.to > cut && k.to <= from + room)?.to ?? cut;
    const head = kept.find((k) => k.from < from - EPS && k.to > from)?.to ?? from;
    const x = `${(kept[0]?.right ?? 0).toFixed(1)}px`;
    el.style.clipPath = kept.length
      ? `polygon(${x} 0px, 100% 0px, 100% ${y(cut)}, ${x} ${y(cut)}, ${x} ${y(tab)}, 0px ${y(tab)}, 0px ${y(head)}, ${x} ${y(head)})`
      : `inset(0 0 ${Math.max(0, from + height - cut).toFixed(1)}px 0)`;
    show(
      same({
        below: rows.filter((r) => r.from >= cut - EPS).length,
        rest: rows.some((r) => r.from < cut - EPS && r.to > cut + EPS),
        above: rows.filter((r) => r.from < from - EPS).length,
      }),
    );
  };

  // While a finger or a wheel moves it, all of it shows; at rest, whole rows.
  const moving = () => {
    // The scroll the fit itself made: it is at rest already.
    if (Math.abs(el.scrollTop - rested.at) < 1) return;
    el.style.clipPath = '';
    clearTimeout(still);
    still = setTimeout(fit, 160);
  };
  const sizes = new ResizeObserver(fit);
  sizes.observe(el);
  for (const child of el.children) sizes.observe(child);
  el.addEventListener('scroll', moving, { passive: true });
  fit();
  void document.fonts?.ready.then(fit);

  return {
    /** The next rows out of sight, or the first again: at once and at rest, so a second press starts
     * from what is in view. */
    next: (toFirst: boolean) => {
      el.scrollTop = toFirst ? 0 : Math.max(rested.next, rested.at + 40);
      fit();
    },
    stop: () => {
      sizes.disconnect();
      clearTimeout(still);
      el.removeEventListener('scroll', moving);
    },
  };
}

/** [BRD-09-c] Keeps a part on whole rows, and says what it has out of sight. */
export function useWholeRows(
  box: RefObject<HTMLElement | null>,
  /** What it draws: a change of it is measured before the next paint. */
  holds: unknown,
  rows: RowsOf,
) {
  const [hidden, setHidden] = useState<Hidden>(NONE);
  const part = useRef<ReturnType<typeof wholeRows> | null>(null);
  // Not on every draw: what is counted is drawn too, and must never be able to ask for another count.
  useLayoutEffect(() => {
    if (!box.current) return;
    const mine = wholeRows(box.current, rows, setHidden);
    part.current = mine;
    return () => mine.stop();
  }, [box, holds, rows]);
  const next = () => part.current?.next(hidden.below === 0 && !hidden.rest);
  return { hidden, next };
}

/** Room after a part's last row, so it can rest on a row's top; it takes no place in the layout. */
export function MoreRoom() {
  return <span className="fw-more__room" aria-hidden />;
}

/**
 * [BRD-09-c] "3 more", a button that brings the next rows into view, by touch or by mouse, and at the
 * end goes back to the first; nothing when it all fits. `what` names the part for a screen reader.
 */
export function More({
  hidden,
  onNext,
  what,
  noun = '',
  children,
}: {
  hidden: Hidden;
  onNext: () => void;
  what: string;
  /** What is counted, one of it, when the part's name doesn't say ("2 more hours"). */
  noun?: string;
  /** What stands in its place when everything fits. */
  children?: React.ReactNode;
}) {
  if (!hidden.below && !hidden.rest && !hidden.above) return children ?? null;
  const end = hidden.below === 0 && !hidden.rest;
  const words = noun ? ` ${noun}${hidden.below === 1 ? '' : 's'}` : '';
  const counted = hidden.below ? `${hidden.below} more${words}` : 'More';
  return (
    <button
      type="button"
      className="fw-more fw-press"
      aria-label={
        end
          ? `Back to the first of ${what}`
          : `Show ${hidden.below || 'the rest'} ${hidden.below ? 'more ' : ''}of ${what}`
      }
      onClick={onNext}
    >
      {end ? 'Back to top' : counted}
      <Icon name="chevron-right" size={28} className={end ? 'fw-more__up' : 'fw-more__down'} />
    </button>
  );
}
