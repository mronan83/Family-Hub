'use client';

import { Icon } from '@familywise/ui';
import { type RefObject, useCallback, useEffect, useLayoutEffect, useState } from 'react';

/** What a part that holds more than fits has out of sight: how many of its rows, below and above. */
export interface Hidden {
  below: number;
  above: number;
}

const NONE: Hidden = { below: 0, above: 0 };
/** Rounding: a row whose foot is within this of the edge is whole. */
const EPS = 1.5;

/**
 * [BRD-09-c] A part of Home that scrolls never shows a line cut through (WP-145): at rest it starts
 * at a row's top and ends at a row's foot, and what doesn't fit is out of sight and counted.
 *
 * The part keeps its place and size; only what is drawn is clipped, so nothing here can move the
 * layout it measures. `units` finds its rows; a row taller than the part is cut between its own
 * lines (`lines`) instead. It never starts at a row whose top cuts through `keep` (now's time). `foot` is the height its "N more" button covers at the bottom.
 */
export function useWholeRows(
  box: RefObject<HTMLElement | null>,
  /** What it draws: a change of it is measured before the next paint. */
  holds: unknown,
  { units, lines, keep, foot = 0 }: { units: string; lines?: string; keep?: string; foot?: number },
) {
  const [hidden, setHidden] = useState<Hidden>(NONE);

  const fit = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const spacer = el.querySelector<HTMLElement>(':scope > .fw-more__room');
    const height = el.clientHeight;
    const zoom = el.getBoundingClientRect().height / (el.offsetHeight || 1) || 1;
    const top = el.getBoundingClientRect().top;
    const spans = (within: Element, sel: string) =>
      [...within.querySelectorAll<HTMLElement>(sel)]
        .map((n) => {
          const r = n.getBoundingClientRect();
          // A row's own room under its words may go; its words may not.
          const under = parseFloat(getComputedStyle(n).paddingBottom) || 0;
          return {
            el: n,
            from: (r.top - top) / zoom + el.scrollTop,
            to: (r.bottom - top) / zoom + el.scrollTop - under,
          };
        })
        .filter((r) => r.to > r.from);
    const rows = spans(el, units);
    const end = rows.length ? Math.max(...rows.map((r) => r.to)) : 0;
    const same = (h: Hidden) => (p: Hidden) => (p.below === h.below && p.above === h.above ? p : h);
    if (end <= height + EPS || height === 0) {
      el.style.clipPath = '';
      if (spacer) spacer.style.height = '0px';
      if (el.scrollTop) el.scrollTop = 0;
      setHidden(same(NONE));
      return;
    }
    const room = height - foot;
    // Room after the last row, so it can be scrolled clear of the button and to a row's top.
    const lastPage = rows.find((r) => end - r.from <= room + EPS) ?? rows.at(-1)!;
    if (spacer) spacer.style.height = `${Math.ceil(lastPage.from + height)}px`;
    // Rest on the nearest row's top.
    const max = lastPage.from;
    const at = Math.min(el.scrollTop, max);
    const kept = keep ? spans(el, keep) : [];
    const starts = rows
      .map((r) => r.from)
      .filter((f) => f <= max + EPS && !kept.some((k) => k.from < f - EPS && k.to > f + EPS));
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
    // What is kept whole across that edge is drawn to its own foot when there is room.
    const across = kept.find((k) => k.from < cut && k.to > cut && k.to <= from + room);
    if (across) cut = across.to;
    el.style.clipPath = `inset(0 0 ${Math.max(0, from + height - cut).toFixed(1)}px 0)`;
    setHidden(
      same({
        below: rows.filter((r) => r.to > cut + EPS).length,
        above: rows.filter((r) => r.from < from - EPS).length,
      }),
    );
  }, [box, units, lines, keep, foot]);

  // Before the first paint, and again when what it holds changes. Not on every draw: what is counted
  // here is drawn too, and must never be able to ask for another count.
  useLayoutEffect(() => fit(), [fit, holds]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const sizes = new ResizeObserver(() => fit());
    sizes.observe(el);
    for (const child of el.children) sizes.observe(child);
    void document.fonts?.ready.then(() => fit());
    // While a finger or a wheel moves it, all of it shows; at rest, whole rows.
    let still: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(still);
      fit();
    };
    const moving = () => {
      el.style.clipPath = '';
      clearTimeout(still);
      still = setTimeout(settle, 160);
    };
    el.addEventListener('scroll', moving, { passive: true });
    return () => {
      sizes.disconnect();
      clearTimeout(still);
      el.removeEventListener('scroll', moving);
    };
  }, [box, fit, holds]);

  /** Shows the next rows out of sight below; from the last, back to the first. */
  const next = useCallback(() => {
    const el = box.current;
    if (!el) return;
    if (hidden.below === 0) {
      el.scrollTop = 0;
      return;
    }
    const clip = Number(/inset\(0(?:px)? 0(?:px)? ([\d.]+)px/.exec(el.style.clipPath)?.[1] ?? 0);
    const step = el.clientHeight - clip;
    el.scrollTop += Math.max(step, 40);
  }, [box, hidden.below]);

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
  /** What is counted, when the part's name doesn't say ("2 more hours"). */
  noun?: string;
  /** What stands in its place when everything fits. */
  children?: React.ReactNode;
}) {
  if (!hidden.below && !hidden.above) return children ?? null;
  const end = hidden.below === 0;
  return (
    <button
      type="button"
      className="fw-more fw-press"
      aria-label={end ? `Back to the first of ${what}` : `Show ${hidden.below} more of ${what}`}
      onClick={onNext}
    >
      {end ? 'Back to top' : `${hidden.below} more ${noun}`.trim()}
      <Icon name="chevron-right" size={28} className={end ? 'fw-more__up' : 'fw-more__down'} />
    </button>
  );
}
