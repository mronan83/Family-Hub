import { measure, type Page } from './test';

/**
 * [BRD-09-h][D-174] What the screen under the bar (or the sheet over it) cuts, for the Calendar, Chores
 * and a person's screen (WP-140): a line of text with a part of it out of sight, words outside their
 * event's block, a goal shown in part, a part that could scroll sideways (the kiosk draws a bar for it,
 * a headless browser none), and, unless `scrolls`, a screen that scrolls.
 */
export const cutsOn = (page: Page, scrolls = false) =>
  measure(
    page,
    (scrolls) => {
      const screen = document.querySelector<HTMLElement>('.fw-today__screen')!;
      const root = document.querySelector<HTMLElement>('dialog[open] .fw-bsheet__panel') ?? screen;
      const found = new Set<string>();
      // Where an element ends what is drawn in it: its box, less its clip (in the board's own px).
      const ends = (el: HTMLElement) => {
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        const zoom = box.height / (el.offsetHeight || box.height);
        const px = [...s.clipPath.matchAll(/([\d.]+)px/g)].map((m) => Number(m[1]) * zoom);
        if (s.clipPath.startsWith('inset')) {
          return { top: box.top, bottom: box.bottom - (px.length > 2 ? px[2]! : (px[0] ?? 0)) };
        }
        if (s.clipPath.startsWith('polygon')) {
          const y = s.clipPath
            .split(',')
            .map((p) => parseFloat(p.trim().split(' ').at(-1)!) * zoom);
          return { top: box.top, bottom: box.top + y[2]! };
        }
        return s.overflowY === 'visible' ? null : { top: box.top, bottom: box.bottom };
      };
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const words = n.textContent!.trim();
        const at = n.parentElement!;
        // Now's time stands in the hours' column, drawn whole past their foot.
        if (!words || at.closest('.fw-visually-hidden, .fw-tgrid__now-tag')) continue;
        const seenAs = getComputedStyle(at);
        if (seenAs.visibility === 'hidden' || seenAs.clipPath === 'inset(50%)') continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        let top = 0;
        let bottom = innerHeight;
        for (
          let el: HTMLElement | null = at;
          el && el !== root.parentElement;
          el = el.parentElement
        ) {
          if (scrolls && el === screen) break;
          const e = ends(el);
          if (e) [top, bottom] = [Math.max(top, e.top), Math.min(bottom, e.bottom)];
        }
        for (const line of range.getClientRects()) {
          const seen = Math.min(line.bottom, bottom) - Math.max(line.top, top);
          // A line's box is a few px taller than its letters.
          if (!scrolls && seen > 5 && seen < line.height - 5) found.add(`cut: ${words}`);
        }
        if (seenAs.textOverflow === 'ellipsis' && at.scrollWidth > at.clientWidth) {
          found.add(`ends in …: ${words}`);
        }
      }
      for (const block of root.querySelectorAll('.fw-tgrid__col .fw-tgrid__event')) {
        const words = block.querySelector('.fw-tgrid__in')!.getBoundingClientRect();
        if (words.bottom > block.getBoundingClientRect().bottom + 1) {
          found.add(`outside its block: ${block.textContent}`);
        }
      }
      for (const goal of root.querySelectorAll('.fw-today__goal')) {
        const list = goal.closest<HTMLElement>('.fw-dash__scroll');
        const e = list && ends(list);
        const box = goal.getBoundingClientRect();
        // Its room under its last line may go.
        if (e && box.top < e.bottom - 2 && box.bottom > e.bottom + 14) {
          found.add(`a goal in part: ${goal.textContent}`);
        }
      }
      for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
        if (/auto|scroll/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth) {
          found.add(`scrolls sideways: ${el.className}`);
        }
      }
      if (!scrolls && screen.scrollHeight > screen.clientHeight + 1)
        found.add('the screen scrolls');
      return [...found];
    },
    scrolls,
  );
