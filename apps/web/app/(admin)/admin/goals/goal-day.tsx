import { Icon, ICON_NAMES, type IconName } from '@familywise/ui';
import Link from 'next/link';
import { doersFor, type DayItem } from '@/lib/admin-day';
import { clock } from '@/lib/chores';
import { monthDay, weekday } from '@/lib/goal-periods';
import { isDoneStatus, lateWords, onTimeTrace } from '@/lib/on-time';
import { OnTimePanel } from '../on-time-panel';
import type { OnTimeRow } from '../today/item-row';

const iconOf = (icon: string | null): IconName =>
  icon && (ICON_NAMES as readonly string[]).includes(icon) ? (icon as IconName) : 'list-check';

export interface GoalDayProps {
  goalId: string;
  date: string;
  /** The goal's chores that day that can be marked on time, or were. */
  rows: DayItem[];
  onTime: OnTimeRow;
  people: { id: string; displayName: string }[];
  request: string;
}

/**
 * [CHR-24][US-326] A goal's missed or late day, opened from its mark (the approved mockup): what the
 * goal counts that was missed or ticked late that day, each with Done on time…, and the day on Today.
 */
export function GoalDay({ date, rows, onTime, people, request }: GoalDayProps) {
  const title = `${weekday(date)}, ${monthDay(date)}`;
  // [D-168 (8)] As the mockup draws it: each chore a row, its time and how it went under its name,
  // Done on time… at the row's end; then the day on Today as a row.
  return (
    <section className="fw-goal__day" aria-label={title}>
      <h3 className="fw-group__title">
        <span>{title}</span>
      </h3>
      <section className="fw-group">
        <ul className="fw-group__list" role="list">
          {rows.length === 0 ? (
            <li className="fw-cell">
              <div className="fw-cell__hit">
                <span className="fw-cell__text">
                  <span className="fw-cell__sub">Nothing on this day can be marked on time.</span>
                </span>
              </div>
            </li>
          ) : (
            rows.map((item) => {
              // Marked on time: done, with its trace. Done but late (by its time, or the goal's
              // own): its tick. Otherwise missed.
              const trace = isDoneStatus(item.status) ? onTimeTrace(item.checkOff) : null;
              const state = trace
                ? 'marked'
                : item.checkOff && isDoneStatus(item.status)
                  ? 'late'
                  : 'missed';
              const how =
                state === 'marked'
                  ? 'Done'
                  : state === 'late' && item.checkOff
                    ? lateWords(item, item.checkOff).replace(/^done late/, 'Done late')
                    : 'Missed';
              return (
                <li key={item.id} className="fw-cell fw-cell--icon fw-day__row" data-state={state}>
                  <div className="fw-cell__hit">
                    <span className="fw-cell__icon" data-tone="plain">
                      <Icon name={iconOf(item.icon)} size={20} />
                    </span>
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">{item.title}</span>
                      <span className="fw-cell__sub">
                        {item.dueTime ? `${clock(item.dueTime)} · ` : ''}
                        <span className={`fw-goal__dayhow fw-goal__dayhow--${state}`}>{how}</span>
                      </span>
                      {trace ? (
                        <span className="fw-cell__sub fw-ontime__trace">
                          <Icon name="clock" size={18} />
                          {trace}
                        </span>
                      ) : null}
                    </span>
                    {state === 'marked' ? null : (
                      <span className="fw-cell__end fw-actions">
                        <OnTimePanel
                          item={item}
                          people={people}
                          doers={doersFor(item)}
                          returnTo={onTime.returnTo}
                          confirm={onTime.confirm?.item === item.id ? onTime.confirm : null}
                          open={onTime.open === item.id}
                          form={{ request }}
                        />
                      </span>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </section>
      <section className="fw-group">
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-cell--icon">
            <Link className="fw-cell__hit fw-press" href={`/admin/today?date=${date}`}>
              <span className="fw-cell__icon" data-tone="primary">
                <Icon name="calendar" size={20} />
              </span>
              <span className="fw-cell__text">
                <span className="fw-cell__title">Open the day</span>
                <span className="fw-cell__sub">{weekday(date)} on Today</span>
              </span>
              <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
            </Link>
          </li>
        </ul>
      </section>
    </section>
  );
}
