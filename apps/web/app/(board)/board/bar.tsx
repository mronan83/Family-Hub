import type { ReactNode } from 'react';
import { day, time } from '@/lib/format';
import { HealthLines } from './health-lines';

/**
 * [BRD-01][NFR-13][D-172] The board's top bar (WP-139): the date as its title, with the family's
 * name, the board's name (D-74) and the connection's status under it; then the bar's lines (offline
 * and old data, and what the home screen's empty cards say); the weather; and the clock, its digits
 * large with am or pm smaller. One line sits in the bar; more take a row of their own under it (the
 * styles count them), so nothing is squeezed.
 */
export function BoardBar({
  household,
  device,
  now,
  timeZone,
  hydrated = true,
  live,
  weather,
  health,
  lines,
}: {
  household: string;
  device: string;
  now: Date;
  timeZone: string;
  /** The health lines wait for the browser (they depend on its clock and connection). */
  hydrated?: boolean;
  /** [DEV-05] Live, Connecting… or Reconnecting… (a paired board only). */
  live?: ReactNode;
  /** [BRD-04] The weather beside the clock, unless the layout turns it off. */
  weather?: ReactNode;
  health: { offline: string | null; stale: string | null };
  /** [BRD-05] The home screen's cards' lines. */
  lines?: ReactNode;
}) {
  const shown = hydrated ? health : { offline: null, stale: null };
  // "11:00 am": the digits, then am or pm smaller. The words read as they always did.
  const [digits, ...rest] = time(now, timeZone).split(' ');
  return (
    <header className="fw-board__bar">
      <div className="fw-board__title">
        <p className="fw-board__date" suppressHydrationWarning>
          {day(now, timeZone)}
        </p>
        <div className="fw-board__sub">
          <h1>{household}</h1>
          {/* Which board this is, beside the family's name (D-74). */}
          <span className="fw-board__device"> · {device}</span>
          {live}
        </div>
      </div>
      <div className="fw-board__lines">
        <HealthLines offline={shown.offline} stale={shown.stale} />
        {lines}
      </div>
      <div className="fw-board__status">
        <div className="fw-board__now">
          {weather}
          <time className="fw-board__clock" dateTime={now.toISOString()} suppressHydrationWarning>
            {digits}
            {rest.length ? <small> {rest.join(' ')}</small> : null}
          </time>
        </div>
      </div>
    </header>
  );
}
