import { useLayoutEffect, type RefObject } from 'react';

/** Who gets a row first when they can't all have one: what waits for an answer, then today. */
const FIRST = ['me-asks', 'me-events', 'me-owes', 'me-points'];
/** Then the rest, a row each in turn. */
const THEN = ['me-events', 'me-owes', 'me-points', 'me-asks'];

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
      // At larger text the screen scrolls and every row shows.
      if (getComputedStyle(el).display === 'contents') return;
      for (const { ul } of lists.values()) ul.style.height = '0px';
      const cards = [...el.children] as HTMLElement[];
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0;
      let room =
        el.clientHeight -
        cards.reduce((sum, c) => sum + c.scrollHeight, 0) -
        gap * (cards.length - 1);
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
    };
    share();
    const sizes = new ResizeObserver(share);
    sizes.observe(el);
    void document.fonts?.ready.then(share);
    return () => sizes.disconnect();
  }, [column, holds]);
}
