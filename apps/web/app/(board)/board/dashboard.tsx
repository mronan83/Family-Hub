'use client';

import { Avatar, Icon, PointsChip } from '@familywise/ui';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { addDays, dayName, eventsOn, heading, spanRange } from '@/lib/board-calendar';
import { type BoardLayout, type CalendarSpan, SPAN_LABELS, SWITCH_SPANS } from '@/lib/board-layout';
import {
  type Chip,
  CHIP_WORDS,
  comingUp,
  dotsOn,
  familyList,
  homeCards,
  inDays,
  type ListRow,
  spanDates,
} from '@/lib/dashboard';
import type { BoardMember, BoardSnapshot } from '@/lib/snapshot';
import { progress, type TodayItem } from '@/lib/today';
import { hoursOf, HourRowsGrid, type LoadCalendar, useCalendar, useInk } from './calendar-ui';
import { GoalItem } from './goals-ui';
import { TodayMeals } from './meals-ui';
import { iconOf, type PhotoUrl } from './picture';

/**
 * [D-74] A button over a whole row or goal on the dashboard, so all of it can be tapped; what it
 * opens is in its name.
 */
function Open({ label, onOpen }: { label: string; onOpen: () => void }) {
  return <button type="button" className="fw-dash__open" aria-label={label} onClick={onOpen} />;
}

/** How long "Tap again to undo" waits for the second tap. */
const ARM_MS = 4_000;

function Face({
  chip,
  member,
  title,
  armed,
  canUndo,
  onTap,
}: {
  chip: Chip;
  member: BoardMember | undefined;
  title: string;
  armed: boolean;
  canUndo: boolean;
  onTap: () => void;
}) {
  const name = member?.displayName ?? 'Anyone';
  const open = chip.state === 'open' || chip.state === 'late' || chip.state === 'overdue';
  const undoable = canUndo && (chip.state === 'done' || chip.state === 'waiting');
  // [MEAL-09] An item that opens Lunches opens them (WP-49) rather than checking off.
  const verb = chip.item.opens ? 'Open' : 'Check off';
  const label = open
    ? chip.memberId
      ? `${verb} ${title} for ${name}`
      : `${verb} ${title}`
    : undoable
      ? armed
        ? `Tap again to undo ${title} for ${name}`
        : `Undo ${title} for ${name}`
      : `${title}: ${CHIP_WORDS[chip.state]} for ${name}`;
  return (
    <li>
      <button
        type="button"
        className="fw-face fw-press"
        data-state={chip.state}
        data-armed={armed || undefined}
        aria-label={label}
        disabled={!open && !undoable}
        onClick={onTap}
      >
        {member ? (
          <Avatar
            name={member.displayName}
            avatarKey={member.avatarKey}
            color={member.color}
            size={48}
            decorative
          />
        ) : (
          <span className="fw-face__anyone">
            <Icon name="family" size={32} />
          </span>
        )}
        {chip.state === 'done' || chip.state === 'waiting' ? (
          <span className="fw-face__badge">
            <Icon name={chip.state === 'done' ? 'check' : 'hourglass'} size={24} />
          </span>
        ) : null}
      </button>
    </li>
  );
}

function Row({
  row,
  people,
  armed,
  canUndo,
  celebrating,
  onFace,
  onMore,
}: {
  row: ListRow;
  people: Map<string, BoardMember>;
  armed: string | null;
  canUndo: (i: TodayItem) => boolean;
  celebrating: string | null;
  onFace: (chip: Chip) => void;
  onMore: (row: ListRow) => void;
}) {
  const allDone = row.chips.every((c) => !['open', 'late', 'overdue'].includes(c.state));
  return (
    <li
      className="fw-dash__row"
      data-row={row.key}
      data-done={allDone || undefined}
      data-celebrate={row.chips.some((c) => c.item.id === celebrating) || undefined}
    >
      <Icon name={iconOf(row.icon)} size={48} className="fw-dash__icon" />
      <span className="fw-dash__what">
        <span className="fw-dash__title">{row.title}</span>
        {row.points ? <PointsChip points={row.points} signed size="board" /> : null}
      </span>
      {/* [D-172] A long title wraps (WP-139), so More info is for an item with a description. */}
      {row.description ? (
        <button
          type="button"
          className="fw-info-btn"
          aria-label={`More info about ${row.title}`}
          onClick={() => onMore(row)}
        >
          <Icon name="info" size={36} />
        </button>
      ) : null}
      <ul className="fw-dash__faces" aria-label={`Who: ${row.title}`}>
        {row.chips.map((c) => {
          const key = `${c.item.id}:${c.memberId ?? 'anyone'}`;
          return (
            <Face
              key={key}
              chip={c}
              member={c.memberId ? people.get(c.memberId) : undefined}
              title={row.title}
              armed={armed === key}
              canUndo={canUndo(c.item) && (!c.memberId || c.item.doneBy.includes(c.memberId))}
              onTap={() => onFace(c)}
            />
          );
        })}
      </ul>
    </li>
  );
}

/**
 * [CAL-04][D-66][D-82] The calendar panel: 3, 5 or 7 days, all-day events across the top and the
 * hours with something on lined up below (WP-52); a day's head opens it as a day.
 */
function DayColumns({
  snapshot,
  dates,
  load,
  nowTime,
  onOpenDay,
}: {
  snapshot: BoardSnapshot;
  dates: string[];
  load?: LoadCalendar;
  nowTime: string;
  onOpenDay: (date: string) => void;
}) {
  const { cal } = useCalendar(snapshot, dates[0]!, dates.at(-1)!, load);
  const { ink, events } = useInk(cal, snapshot.members, snapshot.household.timezone);
  return (
    <HourRowsGrid
      days={dates}
      events={events}
      ink={ink}
      today={snapshot.today}
      now={hoursOf(nowTime)}
      onOpenDay={onOpenDay}
    />
  );
}

/** [CAL-04][D-66] The month at a glance: a colored dot for each calendar with something on a day. */
function MonthDots({
  snapshot,
  dates,
  load,
  onOpenDay,
}: {
  snapshot: BoardSnapshot;
  dates: string[];
  load?: LoadCalendar;
  onOpenDay: (date: string) => void;
}) {
  const { cal } = useCalendar(snapshot, dates[0]!, dates.at(-1)!, load);
  const calendars = useMemo(() => new Map((cal?.calendars ?? []).map((c) => [c.id, c])), [cal]);
  const events = (cal?.events ?? []).filter((e) => calendars.has(e.calendarId));
  const month = snapshot.today.slice(0, 7);
  return (
    <div className="fw-dash__month">
      <ol className="fw-dash__weekdays" aria-hidden>
        {dates.slice(0, 7).map((d) => (
          <li key={d}>{dayName(d).slice(0, 3)}</li>
        ))}
      </ol>
      <ol className="fw-dash__cells" aria-label={heading('month', snapshot.today, 0)}>
        {dates.map((d) => {
          const n = eventsOn(events, d).length;
          const dots = dotsOn(events, d, calendars);
          return (
            <li
              key={d}
              data-outside={d.slice(0, 7) !== month ? '' : undefined}
              data-today={d === snapshot.today ? '' : undefined}
            >
              <button
                type="button"
                className="fw-dash__cell"
                aria-label={`${dayName(d)}: ${n === 1 ? '1 event' : `${n} events`}`}
                onClick={() => onOpenDay(d)}
              >
                <span className="fw-dash__date">{Number(d.slice(8))}</span>
                <span className="fw-dash__dots" data-dots={dots.length}>
                  {dots.map((c) => (
                    <i key={c} style={{ ['--cal' as string]: `var(--${c}-line)` }} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Who({ ids, people }: { ids: string[]; people: Map<string, BoardMember> }) {
  return (
    <span className="fw-dash__who">
      {ids.map((id) => {
        const m = people.get(id);
        return m ? (
          <Avatar
            key={id}
            name={m.displayName}
            avatarKey={m.avatarKey}
            color={m.color}
            size={44}
            decorative
          />
        ) : null;
      })}
    </span>
  );
}

/**
 * [BRD-01][BRD-05][BRD-07][US-1006] The board's home screen: a family dashboard (WP-35, D-66). The
 * calendar leads (3, 5 or 7 days, or the month; a day opens as a day); today's list has the column
 * beside it, a face for each person on an item (a tap checks it off for them); under the calendar
 * are today's meals (WP-28) and, beside them, Goals and Coming up in the order the layout sets
 * (WP-139, D-172). A card with nothing to show, and what waits for a parent, are lines in the top
 * bar (barLines), so none holds a place to say it is empty.
 */
export function Dashboard({
  snapshot,
  items,
  layout,
  span,
  onSpan,
  nowTime,
  load,
  photoUrl,
  canUndo,
  celebrating,
  onCheck,
  onUndo,
  onMore,
  onOpenDay,
  onOpenPerson,
  onOpenFamily,
}: {
  snapshot: BoardSnapshot;
  items: TodayItem[];
  layout: BoardLayout;
  /** [D-74] The calendar's view now: the board's own, or one chosen on the board until it idles. */
  span: CalendarSpan;
  onSpan: (span: CalendarSpan) => void;
  nowTime: string;
  load?: LoadCalendar;
  photoUrl?: PhotoUrl;
  canUndo: (i: TodayItem) => boolean;
  celebrating: string | null;
  onCheck: (chip: Chip) => void;
  onUndo: (item: TodayItem) => void;
  onMore: (row: ListRow) => void;
  onOpenDay: (date: string) => void;
  /** [D-74] A goal or a request opens the person it is for; a family goal opens everyone's. */
  onOpenPerson: (memberId: string) => void;
  onOpenFamily: () => void;
}) {
  const { today, household, members } = snapshot;
  const people = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const list = useMemo(
    () => familyList(items, members, today, nowTime),
    [items, members, today, nowTime],
  );
  const dates = useMemo(
    () => spanDates(span, today, household.weekStart),
    [span, today, household.weekStart],
  );
  const [armed, setArmed] = useState<string | null>(null);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(null), ARM_MS);
    return () => clearTimeout(t);
  }, [armed]);
  const p = progress(items);
  const showMeals = layout.cards.find((c) => c.id === 'meals')?.show ?? true;

  const onFace = (c: Chip) => {
    const key = `${c.item.id}:${c.memberId ?? 'anyone'}`;
    if (c.state === 'open' || c.state === 'late' || c.state === 'overdue') {
      setArmed(null);
      onCheck(c);
    } else if (armed === key) {
      setArmed(null);
      onUndo(c.item);
    } else setArmed(key);
  };

  const ahead = comingUp(snapshot.calendar, today);
  const cards: Record<'goals' | 'coming', () => ReactNode> = {
    goals: () => (
      <section key="goals" className="fw-dash__card" data-card="goals" aria-labelledby="dash-goals">
        <div className="fw-dash__card-head">
          <h2 id="dash-goals">
            <Icon name="target" size={32} />
            Goals
          </h2>
          <span className="fw-dash__count">{snapshot.goals.length}</span>
        </div>
        <ul className="fw-today__goal-list" aria-labelledby="dash-goals">
          {snapshot.goals.map((g) => (
            <GoalItem
              key={g.id}
              goal={g}
              today={today}
              photoUrl={photoUrl}
              members={snapshot.members}
              compact
              action={
                <Open
                  label={
                    g.memberId
                      ? `Open ${people.get(g.memberId)?.displayName ?? 'their'}’s goals`
                      : 'Open everyone’s goals'
                  }
                  onOpen={() => (g.memberId ? onOpenPerson(g.memberId) : onOpenFamily())}
                />
              }
              who={
                g.memberId ? (
                  <Who ids={[g.memberId]} people={people} />
                ) : (
                  <span className="fw-pill">Family</span>
                )
              }
            />
          ))}
        </ul>
      </section>
    ),
    coming: () => (
      <section
        key="coming"
        className="fw-dash__card"
        data-card="coming"
        aria-labelledby="dash-coming"
      >
        <div className="fw-dash__card-head">
          <h2 id="dash-coming">
            <Icon name="sparkles" size={32} />
            Coming up
          </h2>
          <span className="fw-dash__count">{ahead.length}</span>
        </div>
        <ul className="fw-dash__lines" aria-labelledby="dash-coming">
          {ahead.map((u) => (
            <li
              key={`${u.date}:${u.event.id}`}
              className="fw-dash__coming"
              style={{ ['--cal' as string]: `var(--${u.calendar?.color ?? 'member-6'}-line)` }}
            >
              <span className="fw-dash__line-date">{dayName(u.date)}</span>
              <span className="fw-dash__line-text">{u.event.title || 'Untitled event'}</span>
              {u.calendar?.memberIds.length ? (
                <Who ids={u.calendar.memberIds} people={people} />
              ) : null}
              <span className="fw-dash__line-when">{inDays(u.days)}</span>
              <Open
                label={`Open ${dayName(u.date)}: ${u.event.title || 'Untitled event'}`}
                onOpen={() => onOpenDay(u.date)}
              />
            </li>
          ))}
        </ul>
      </section>
    ),
  };
  // [BRD-05][D-172] Goals and Coming up with something to show, in Boards' order (WP-139).
  const shown = homeCards(layout, { goals: snapshot.goals.length, coming: ahead.length });
  const meals = showMeals ? (
    <TodayMeals meals={snapshot.meals} today={today} members={members} />
  ) : null;

  return (
    <div
      className="fw-dash"
      data-span={span}
      // The cards Boards shows, in its order (their lines are in the top bar when they are empty).
      data-cards={layout.cards
        .filter((c) => c.show && c.id !== 'meals')
        .map((c) => c.id)
        .join(' ')}
    >
      <section className="fw-dash__cal" aria-labelledby="dash-cal">
        <h2 id="dash-cal" className="fw-dash__head">
          <Icon name="calendar" size={40} />
          {span === 'month' ? heading('month', today, household.weekStart) : `Next ${span} days`}
          <span className="fw-dash__sub">
            {span === 'month'
              ? 'Tap a day to see it'
              : spanRange(today, addDays(today, Number(span) - 1))}
          </span>
        </h2>
        {/* [D-74] The view, chosen on the board; it goes back to the board's own when idle. */}
        <div className="fw-dash__spans" role="group" aria-label="Calendar view">
          {SWITCH_SPANS.map((s) => (
            <button
              key={s}
              type="button"
              className="fw-dash__span fw-press"
              aria-pressed={s === span}
              onClick={() => onSpan(s)}
            >
              {SPAN_LABELS[s]}
            </button>
          ))}
        </div>
        {span === 'month' ? (
          <MonthDots snapshot={snapshot} dates={dates} load={load} onOpenDay={onOpenDay} />
        ) : (
          <DayColumns
            snapshot={snapshot}
            dates={dates}
            load={load}
            nowTime={nowTime}
            onOpenDay={onOpenDay}
          />
        )}
      </section>
      <div className="fw-dash__list">
        <section className="fw-dash__todo" aria-labelledby="dash-list">
          <h2 id="dash-list" className="fw-dash__head">
            <Icon name="list-check" size={40} />
            Today’s list
            <span className="fw-dash__sub">
              {p.total ? `${p.done} of ${p.total} done` : 'Nothing today'}
            </span>
          </h2>
          <div className="fw-dash__list-body">
            {list.length === 0 ? (
              <p className="fw-today__empty">Nothing on the list today.</p>
            ) : (
              list.map((s) => (
                <section key={s.key} className="fw-dash__part" aria-labelledby={`dash-${s.key}`}>
                  <h3 id={`dash-${s.key}`} className="fw-today__part-title" data-part={s.key}>
                    {s.label}
                  </h3>
                  <ul className="fw-dash__rows" aria-labelledby={`dash-${s.key}`}>
                    {s.rows.map((r) => (
                      <Row
                        key={r.key}
                        row={r}
                        people={people}
                        armed={armed}
                        canUndo={canUndo}
                        celebrating={celebrating}
                        onFace={onFace}
                        onMore={onMore}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </section>
      </div>
      {/* [MEAL-06][D-172] Today's meals under the calendar (WP-139; above the list before, D-80). */}
      {meals}
      {shown.length ? <div className="fw-dash__cards">{shown.map((id) => cards[id]())}</div> : null}
    </div>
  );
}
