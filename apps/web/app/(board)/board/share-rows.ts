import { useLayoutEffect, type RefObject } from 'react';

/** Who gets a row first when they can't all have one: what waits for an answer, then today. */
const FIRST = ['me-asks', 'me-events', 'me-owes', 'me-points'];
/** Then the rest, a row each in turn. */
const THEN = ['me-events', 'me-owes', 'me-points', 'me-asks'];

/** The most the gap between the cards gives up so that one more whole row fits. */
const SPARE = 6;

/**
 * [BRD-09-d] Shares a column's height between its lists in whole rows (WP-140): each list is as tall as
 * the rows it is given, so none shows a gap while another is short of a row that would fit in it.
 */
export function useShareRows(column: RefObject<HTMLElement | null>, holds: unknown) {
  useLayoutEffect(() => {
    const el = column.current;
    if (!el) return;
    const share = () => {
      const lists = new Map(
        [...el.querySelectorAll<HTMLElement>('.fw-dash__scroll')].map((ul) => {
          const rows = [...ul.children].filter(
            (c): c is HTMLElement => !c.classList.contains('fw-more__room'),
          );
          return [ul.closest('section')!.getAttribute('aria-labelledby')!, { ul, rows, given: 0 }];
        }),
      );
      for (const { ul } of lists.values()) ul.style.height = '';
      el.style.removeProperty('row-gap');
      // At larger text the screen scrolls and every row shows.
      if (getComputedStyle(el).display === 'contents') return;
      for (const { ul } of lists.values()) ul.style.height = '0px';
      const cards = [...el.children] as HTMLElement[];
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
      const spare = cards.length > 1 ? SPARE : 0;
      let room =
        spare +
        el.clientHeight -
        cards.reduce((sum, c) => sum + c.scrollHeight, 0) -
        gap * (cards.length - 1) -
        lists.size; // the px each list has over its rows, so rounding never cuts the last
      const heightOf = (l: { rows: HTMLElement[] }, n: number) =>
        n ? l.rows[n - 1]!.offsetTop + l.rows[n - 1]!.offsetHeight - l.rows[0]!.offsetTop : 0;
      const give = (id: string) => {
        const l = lists.get(id);
        if (!l || l.given >= l.rows.length) return false;
        const more = heightOf(l, l.given + 1) - heightOf(l, l.given);
        if (more > room) return false;
        l.given++;
        room -= more;
        return true;
      };
      FIRST.forEach(give);
      while (THEN.map(give).some(Boolean));
      for (const l of lists.values()) l.ul.style.height = `${heightOf(l, l.given) + 1}px`;
      if (room < spare) {
        el.style.setProperty('row-gap', `${gap - (spare - room) / (cards.length - 1)}px`);
      }
    };
    share();
    const sizes = new ResizeObserver(share);
    sizes.observe(el);
    void document.fonts?.ready.then(share);
    return () => sizes.disconnect();
  }, [column, holds]);
}

/** What today's meals keep when a goal takes their room: their name, a few lines and "N more". */
const MEALS_LEAST = 250;
/** Room left under the goals that is worth giving to the next one. */
const BLANK = 120;

/**
 * [BRD-09-i] Goals over today's meals (WP-140): as many goals as fit, whole, with the meals whole under
 * them; when that would leave a blank and the next goal would fit with the meals cut to a few lines, it
 * is shown. The first is always whole. Sets the goals' least height (`--goals-least`).
 */
export function useGoalsRoom(column: RefObject<HTMLElement | null>, holds: unknown) {
  useLayoutEffect(() => {
    const el = column.current;
    if (!el) return;
    const fit = () => {
      const goals = el.querySelector<HTMLElement>(':scope > .fw-today__goals');
      const rows = [...(goals?.querySelectorAll<HTMLElement>('.fw-today__goal') ?? [])];
      if (!goals || !rows.length) return;
      const first = rows[0]!.offsetTop;
      const upTo = (n: number) => rows[n - 1]!.offsetTop + rows[n - 1]!.offsetHeight - first;
      // The goals' own name and edges.
      const HEAD = 71;
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
      const meals = el.querySelector<HTMLElement>(':scope > .fw-dash__meals');
      const lines = meals?.querySelector<HTMLElement>('.fw-meals');
      // The least it takes to show every line: its name, the lines, and its edges.
      const says = [...(lines?.querySelectorAll<HTMLElement>('dt, dd') ?? [])];
      const top = Math.min(...says.map((d) => d.offsetTop));
      const mealsWhole = says.length
        ? Math.max(...says.map((d) => d.offsetTop + d.offsetHeight)) - top + 76
        : 0;
      const room = (under: number) => el.clientHeight - HEAD - (under ? under + gap : 0);
      let shown = 1;
      while (shown < rows.length && upTo(shown + 1) <= room(mealsWhole)) shown++;
      const blank = room(mealsWhole) - upTo(shown);
      if (meals && shown < rows.length && blank > BLANK && upTo(shown + 1) <= room(MEALS_LEAST)) {
        shown++;
      }
      goals.style.setProperty('--goals-least', `${upTo(shown) + HEAD}px`);
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(el);
    for (const g of el.querySelectorAll('.fw-today__goal')) sizes.observe(g);
    void document.fonts?.ready.then(fit);
    return () => sizes.disconnect();
  }, [column, holds]);
}
