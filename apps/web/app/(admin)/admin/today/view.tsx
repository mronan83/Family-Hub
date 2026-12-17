import { Banner, Button, Fold, Icon } from '@familywise/ui';
import Link from 'next/link';
import { isDone, type DayItem } from '@/lib/admin-day';
import { relativeDay } from '@/lib/chores';
import { longDay, overdueWaiting, partFacts, partOpen } from '@/lib/day-folds';
import { dayProgress } from '@/lib/day-row';
import { dayAndTime } from '@/lib/format';
import { sections } from '@/lib/today';
import { Line } from '../fold-line';
import { AdminHeader } from '../header';
import { dayAction, undoBatch } from './actions';
import type { WaitingItem } from './data';
import { ItemRow, type OnTimeRow, type Person } from './item-row';
import { LunchChanges } from './lunch-changes';
import { DaySelect } from './row-parts';
import type { WaitingLunch } from '@/lib/lunch';

const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export interface TodayViewProps {
  date: string;
  today: string;
  timezone: string;
  items: DayItem[];
  waiting: WaitingItem[];
  /** [MEAL-09] The children's lunch changes waiting for a parent (WP-49). */
  lunches?: WaitingLunch[];
  people: Person[];
  notice: string | null;
  error: string | null;
  /** The batch just unchecked, for its Undo button. */
  undoBatchId: string | null;
  /** This page view's request id: a form sent twice records once. */
  request: string;
  /** [D-145] The item a parent just changed: its part stays open, and folds on the next load. */
  changed?: string | null;
  /** [CHR-24] Done on time… on a missed or late chore (WP-117). */
  onTime?: OnTimeRow | null;
  /** [NFR-13] A sheet open, or Select on, at first: the dev page's pictures only (WP-133). */
  dev?: { who?: string; more?: string; selecting?: boolean } | null;
}

/** [NFR-13-j] The day's ring: done of due, in leaf on a hairline; its words say the same. */
function Ring({ done, total, words }: { done: number; total: number; words: string }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const part = total > 0 ? (c * done) / total : 0;
  return (
    <svg className="fw-ring" viewBox="0 0 48 48" role="img" aria-label={words}>
      <circle className="fw-ring__track" cx="24" cy="24" r={r} />
      {done > 0 ? (
        <circle
          className="fw-ring__bar"
          cx="24"
          cy="24"
          r={r}
          strokeDasharray={`${part.toFixed(1)} ${c.toFixed(1)}`}
          transform="rotate(-90 24 24)"
        />
      ) : null}
    </svg>
  );
}

const FORM_ID = 'day-parts';

/**
 * [CHR-05][CHR-06][CHR-08][NFR-13][D-165] A parent's day on the redesign (WP-133): the day as the
 * title with ‹ › above it, its count and ring; Waiting for you (first on a phone, beside the day on a
 * laptop) with Approve and Send back, the only place they are; then the day's parts as grouped lists,
 * each row a circle, its words and ⋯. Select ticks done items to uncheck together (Not actually done).
 * [NFR-18][D-120] Folded as the fold audit draws it (WP-97): Overdue open; a part of the day folded to
 * its count and first names once everything in it is done or skipped; the part a parent just changed
 * stays open until the next load (D-145).
 */
export function TodayView({
  date,
  today,
  timezone,
  items,
  waiting,
  lunches = [],
  people,
  notice,
  error,
  undoBatchId,
  request,
  changed = null,
  onTime = null,
  dev = null,
}: TodayViewProps) {
  const parts = sections(items, date);
  const day = relativeDay(date, today);
  const progress = dayProgress(items);
  const toolbar = (
    <>
      <Link
        href={`/admin/today?date=${shift(date, -1)}`}
        className="fw-daybar__icon fw-press"
        aria-label="Day before"
      >
        <Icon name="chevron-left" size={22} />
      </Link>
      <Link
        href={`/admin/today?date=${shift(date, 1)}`}
        className="fw-daybar__icon fw-press"
        aria-label="Day after"
      >
        <Icon name="chevron-right" size={22} />
      </Link>
      {date !== today ? (
        <Link href="/admin/today" className="fw-daybar__today fw-press">
          Today
        </Link>
      ) : null}
    </>
  );

  const waitingGroup =
    waiting.length > 0 || lunches.length > 0 ? (
      <section className="fw-group fw-group--waiting" aria-labelledby="waiting-heading">
        <h2 className="fw-group__title" id="waiting-heading">
          <span>Waiting for you</span>
          <span className="fw-group__aside">{waiting.length + lunches.length}</span>
        </h2>
        <div className="fw-group__list fw-group__box">
          <LunchChanges lunches={lunches} people={people} date={date} timezone={timezone} />
          {waiting.length > 0 && lunches.length > 0 ? (
            <h3 className="fw-subhead">Check-offs</h3>
          ) : null}
          {waiting.length > 0 ? (
            <form action={dayAction}>
              <input type="hidden" name="request" value={request} />
              <input type="hidden" name="date" value={date} />
              <ul className="fw-day__list" aria-label="Waiting for you">
                {waiting.map((w) => (
                  <ItemRow
                    key={w.id}
                    item={w}
                    today={today}
                    people={people}
                    only={['approve', 'reject']}
                    extra={
                      <span className="fw-day__sub">
                        {relativeDay(w.dueDate, today)}
                        {w.checkedAt ? ` · checked off ${dayAndTime(w.checkedAt, timezone)}` : ''}
                        {w.flagged ? (
                          <span className="fw-day__flag">
                            After its day: check it was really done
                          </span>
                        ) : null}
                      </span>
                    }
                  />
                ))}
              </ul>
            </form>
          ) : null}
        </div>
        <p className="fw-group__foot">
          {lunches.length > 0
            ? 'Approving a lunch change sets it; keeping the day as it was drops the change and its picks. Approving a check-off counts it; sending one back shows it as open to try again.'
            : 'Approving counts a check-off; sending one back shows it as open to try again.'}
        </p>
      </section>
    ) : null;

  return (
    <main className="fw-page fw-page--wide">
      <AdminHeader current="/admin/today" />
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">
          {notice}
          {undoBatchId ? (
            <form action={undoBatch} className="fw-day__undo">
              <input type="hidden" name="batch" value={undoBatchId} />
              <input type="hidden" name="date" value={date} />
              <Button type="submit" variant="secondary" icon="undo">
                Undo
              </Button>
            </form>
          ) : null}
        </Banner>
      ) : null}

      <DaySelect
        formId={FORM_ID}
        canSelect={items.some((i) => isDone(i.status))}
        toolbar={toolbar}
        selecting={dev?.selecting}
      >
        <header className="fw-dayhead">
          <Ring {...progress} />
          <div className="fw-dayhead__text">
            <h1 id="day-heading" className="fw-type-large">
              {day}
            </h1>
            <p className="fw-type-subhead" id="day-date">
              {longDay(date)} · {progress.words}
            </p>
          </div>
        </header>

        <div className="fw-daycols">
          {waitingGroup ? <div className="fw-daycols__side">{waitingGroup}</div> : null}
          <section className="fw-day fw-daycols__main" aria-labelledby="day-heading">
            {parts.length === 0 ? (
              <p className="fw-group__foot fw-day__none">Nothing is due on this day.</p>
            ) : (
              <form action={dayAction} className="fw-day__parts" id={FORM_ID}>
                <input type="hidden" name="request" value={request} />
                <input type="hidden" name="date" value={date} />
                {parts.map((p) => {
                  const facts = partFacts(p.items);
                  const overdue = p.key === 'overdue';
                  return (
                    <Fold
                      key={p.key}
                      variant="group"
                      id={`part-${p.key}`}
                      headingId={`part-${p.key}-heading`}
                      title={p.label}
                      open={partOpen(p.key, p.items, changed)}
                      count={overdue ? undefined : `${facts.done} of ${facts.total}`}
                      waiting={overdue ? overdueWaiting(p.items) : undefined}
                      done={!overdue && facts.finished ? 'All done' : undefined}
                      summary={overdue ? undefined : [<Line key="l" line={facts.line} />]}
                    >
                      <ul
                        className="fw-group__list fw-day__list"
                        aria-labelledby={`part-${p.key}-heading`}
                      >
                        {p.items.map((i) => (
                          <ItemRow
                            key={i.id}
                            item={i}
                            today={today}
                            people={people}
                            selectable
                            onTime={onTime}
                            open={dev?.who === i.id ? 'who' : dev?.more === i.id ? 'more' : null}
                          />
                        ))}
                      </ul>
                    </Fold>
                  );
                })}
              </form>
            )}
            <p className="fw-group__foot fw-day__foot">
              Late credit for a past day counts as done by a parent. Skipping a day leaves it out of
              streaks and goals.
            </p>
          </section>
        </div>
      </DaySelect>
    </main>
  );
}
