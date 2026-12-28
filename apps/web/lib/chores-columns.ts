// [BRD-07-g][US-1006] Where each person's column stands on the board's Chores screen (WP-140, D-174),
// on a grid twelve wide. Up to four people are side by side. More take a second row, and the family's
// goals the room left at its end; with no room left, a row of their own under everyone.

export interface ChoresColumns {
  /** How many of the twelve each person's column takes, in the board's order. */
  spans: number[];
  /** `grid-column` of the family's goals. */
  '--goals': string;
  /** `grid-template-rows`. */
  '--rows': string;
}

export function choresColumns(people: number, goals: boolean): ChoresColumns {
  // One person has half the width, so a row isn't 1,600 px long; goals or not.
  const across =
    people <= 4 ? Math.max(2, people) : Math.min(4, Math.ceil((people + (goals ? 1 : 0)) / 2));
  const last = people % across;
  const rows = Math.max(1, Math.ceil(people / across));
  const beside = goals && last > 0;
  return {
    // With no goals to fill it, a short second row shares its width.
    spans: Array.from({ length: people }, (_, n) =>
      !goals && rows > 1 && last > 0 && n >= people - last ? 12 / last : 12 / across,
    ),
    '--goals': beside ? `span ${((across - last) * 12) / across}` : '1 / -1',
    // Two rows share the height by what they hold, so a full one is never short beside an empty one.
    '--rows':
      (rows > 1 ? `repeat(${rows}, minmax(220px, auto))` : 'minmax(0, 1fr)') +
      (goals && !beside ? ' auto' : ''),
  };
}
