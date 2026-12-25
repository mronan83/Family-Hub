/** The height of a card's part besides its rows: its name, the gap under it, and its own edges. */
const PART_HEAD = 43;
/** Rounding: a px or two kept, so a row that just fits still does. */
const EASE = 3;

const px = (n: string) => parseFloat(n) || 0;

/** The rows of a part of the card, without the room after them. */
const rowsOf = (ul: HTMLElement) =>
  [...ul.children].filter((c): c is HTMLElement => !c.classList.contains('fw-more__room'));

/** What Today's meals needs to show every line, in its card. */
function mealsNeed(card: HTMLElement): number {
  const css = getComputedStyle(card);
  const head = card.querySelector<HTMLElement>('.fw-dash__head');
  const lines = card.querySelector<HTMLElement>('.fw-meals');
  return Math.ceil(
    px(css.paddingTop) +
      px(css.paddingBottom) +
      px(css.rowGap) +
      (head?.offsetHeight ?? 0) +
      (lines?.scrollHeight ?? 0),
  );
}

/** The height a part has for its rows, less the rows that are whole in it. */
function spareIn(ul: HTMLElement, height: number): number {
  const rows = rowsOf(ul);
  const feet = rows.map((r) => r.offsetTop + r.offsetHeight).filter((y) => y <= height + 1);
  // Not even the first: it is read line by line, and wants all there is.
  return feet.length ? Math.max(0, height - Math.max(...feet)) : 0;
}

/**
 * [BRD-09-d] Shares Home's left column between the calendar and what is under it (WP-145): sets the
 * least the part under it needs (`--below-min`: all of Today's meals, 460 px at most), keeps the
 * first goal whole (`--goal-min`), and gives back to the calendar's hours the height left under
 * Goals or Coming up that no further row of theirs would fit.
 */
export function shareColumn(column: HTMLElement) {
  const below = column.querySelector<HTMLElement>('.fw-dash__below');
  if (!below) return;
  const parts = [...below.querySelectorAll<HTMLElement>('.fw-dash__scroll')];
  const meals = below.querySelector<HTMLElement>('.fw-dash__meals');
  const goal = below.querySelector<HTMLElement>('.fw-today__goal');
  if (goal) column.style.setProperty('--goal-min', `${goal.offsetHeight + 41}px`);

  // No meals: a few rows of the cards, or all they hold when that is less.
  const least = meals
    ? Math.min(460, mealsNeed(meals))
    : Math.min(
        300,
        Math.max(
          0,
          ...parts.map((ul) => rowsOf(ul).reduce((sum, r) => sum + r.offsetHeight + 4, 76)),
        ),
      );
  column.style.setProperty('--below-min', `${least}px`);

  below.style.maxHeight = '';
  const height = below.clientHeight;
  // At larger text the column has no box of its own: the screen scrolls.
  if (!height || !parts.length) return;
  const side = getComputedStyle(parts[0]!.closest('.fw-dash__cards')!).flexDirection === 'row';
  const spare = side
    ? Math.min(...parts.map((ul) => spareIn(ul, ul.parentElement!.clientHeight - PART_HEAD)))
    : parts.reduce((sum, ul) => sum + spareIn(ul, ul.clientHeight), 0);
  if (spare > 2 * EASE) below.style.maxHeight = `${Math.max(least, height - spare + EASE)}px`;
}
