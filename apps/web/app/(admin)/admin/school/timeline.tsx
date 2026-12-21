import { DAY_TYPES, type DayType } from '@/lib/chores';
import { calendarDay } from '@/lib/chores';
import { countDayTypes, DAY_TYPE_NAMES, monthGrid, weekdayHeadings, type Day } from '@/lib/school';

/**
 * [SCH-01] A school year as month grids, each day shaded by its type (US-601: breaks and days off
 * on a timeline). Shading is never the only signal: the legend names each shade, every day has its
 * date and type as a tooltip, and the counts and the list of days off say the same in words.
 * [D-170 (7)] On the redesign (WP-137) the months are small grids of squares, the key under them.
 */
export function Timeline({
  days,
  weekStart,
  today,
  closureNames,
}: {
  days: Day[];
  weekStart: number;
  today: string;
  /** Closure name for each date that has one. */
  closureNames: Map<string, string>;
}) {
  const months = monthGrid(days, weekStart);
  const counts = countDayTypes(days);
  const headings = weekdayHeadings(weekStart);
  const shown = DAY_TYPES.filter((t) => counts[t] > 0);
  return (
    <div className="fw-timeline">
      <p className="fw-muted" data-testid="day-counts">
        {shown.map((t) => `${counts[t]} ${countLabel(t, counts[t])}`).join(' · ')}
      </p>
      <div className="fw-cal" aria-hidden>
        {months.map((m) => (
          <div key={m.label} className="fw-cal__month">
            {/* [D-170 (7)] The month's short name, as the mockup draws it; its full name on hover. */}
            <div className="fw-cal__label" title={m.label}>
              {m.label.slice(0, 3)}
            </div>
            <div className="fw-cal__grid">
              {headings.map((h) => (
                <span key={h} className="fw-cal__head">
                  {h[0]}
                </span>
              ))}
              {m.weeks.flat().map((d, i) =>
                d ? (
                  <span
                    key={d.day}
                    className={`fw-cal__day fw-cal--${d.dayType}${d.day === today ? ' fw-cal__day--today' : ''}`}
                    title={`${calendarDay(d.day)}: ${closureNames.get(d.day) ?? DAY_TYPE_NAMES[d.dayType]}`}
                  >
                    {Number(d.day.slice(8))}
                  </span>
                ) : (
                  <span key={`pad-${i}`} />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <ul className="fw-legend" aria-label="Key">
        {shown.map((t) => (
          <li key={t}>
            <span className={`fw-cal__swatch fw-cal--${t}`} aria-hidden />
            {DAY_TYPE_NAMES[t]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function countLabel(t: DayType, n: number): string {
  const one: Record<DayType, string> = {
    school_day: 'school day',
    no_school: 'day off school',
    break: 'break day',
    weekend: 'weekend day',
    summer: 'summer day',
  };
  const many: Record<DayType, string> = {
    school_day: 'school days',
    no_school: 'days off school',
    break: 'break days',
    weekend: 'weekend days',
    summer: 'summer days',
  };
  return n === 1 ? one[t] : many[t];
}
