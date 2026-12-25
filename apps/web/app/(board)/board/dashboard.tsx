'use client';

import { Avatar, Icon, PointsChip, Sheet } from '@familywise/ui';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addDays, dayName, eventsOn, heading, spanRange } from '@/lib/board-calendar';
import { type BoardLayout, type CalendarSpan, SPAN_LABELS, SWITCH_SPANS } from '@/lib/board-layout';
import {
  type Chip,
  CHIP_WORDS,
  comingUp,
  daysLeft,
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
import { More, MoreRoom, useWholeRows } from './whole-rows';

/**
 * [D-74] A button over a whole row or goal on the dashboard, so all of it can be tapped; what it
 * opens is in its name.
 */
function Open({ label, onOpen }: { label: string; onOpen: () => void }) {
  return <button type="button" className="fw-dash__open" aria-label={label} onClick={onOpen} />;
}

/** [BRD-09-c] What counts as a row in each part of Home that scrolls. */
const GOAL_ROWS = {
  units: ':scope > .fw-today__goal',
  lines: ':scope > :not(.fw-dash__open)',
};
const COMING_ROWS = { units: ':scope > .fw-dash__coming' };
const LIST_ROWS = { units: '.fw-dash__row, .fw-today__empty', foot: 48 };

/** How long "Tap again to undo" waits for the second tap. */
const ARM_MS = 4_000;

function Face({
  chip,
  member,
  title,
  armed,
  days,
  canUndo,
  onTap,
}: {
  chip: Chip;
  member: BoardMember | undefined;
  title: string;
  armed: boolean;
  /** [BRD-07-c] A row of several days: how many are left; a tap opens them. */
  days?: number;
  canUndo: boolean;
  onTap: () => void;
}) {
  const name = member?.displayName ?? 'Anyone';
  const open = chip.state === 'open' || chip.state === 'late' || chip.state === 'overdue';
  const undoable = canUndo && (chip.state === 'done' || chip.state === 'waiting');
  // [MEAL-09] An item that opens Lunches opens them (WP-49) rather than checking off.
  const verb = chip.item.opens ? 'Open' : 'Check off';
  const label =
    days !== undefined
      ? `Choose which day: ${title} for ${name}, ${days} overdue`
      : open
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
        disabled={!open && !undoable && days === undefined}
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
  onDays,
  onMore,
}: {
  row: ListRow;
  people: Map<string, BoardMember>;
  armed: string | null;
  canUndo: (i: TodayItem) => boolean;
  celebrating: string | null;
  onFace: (chip: Chip) => void;
  /** [BRD-07-c] Opens a row's days, to check off the one that was done. */
  onDays: (row: ListRow) => void;
  onMore: (row: ListRow) => void;
}) {
  // Struck through once nothing is left to do on it; not while it waits for a parent (D-172).
  const left = daysLeft(row);
  const allDone = row.chips.every((c) => !['open', 'late', 'overdue', 'waiting'].includes(c.state));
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
        {row.points || left > 1 ? (
          <span className="fw-dash__under">
            {row.points ? <PointsChip points={row.points} signed size="board" /> : null}
            {/* [BRD-07-c] The same to-do from several days is one row that says how many (WP-145). */}
            {left > 1 ? <span className="fw-dash__times">{left} overdue</span> : null}
          </span>
        ) : null}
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
              days={row.days ? left : undefined}
              canUndo={canUndo(c.item) && (!c.memberId || c.item.doneBy.includes(c.memberId))}
              onTap={() => (row.days ? onDays(row) : onFace(c))}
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
  // [BRD-07-c] The row whose days are open, by its key, so its days stay as they are checked off.
  const [daysOf, setDaysOf] = useState<string | null>(null);
  const opened = list.flatMap((s) => s.rows).find((r) => r.key === daysOf);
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
  // [BRD-09-c] Each part that scrolls shows whole rows and says how many more it holds (WP-145).
  const goalBox = useRef<HTMLUListElement>(null);
  const goalRows = useWholeRows(goalBox, snapshot.goals, GOAL_ROWS);
  const comingBox = useRef<HTMLUListElement>(null);
  const comingRows = useWholeRows(comingBox, snapshot.calendar, COMING_ROWS);
  const listBox = useRef<HTMLDivElement>(null);
  const listRows = useWholeRows(listBox, list, LIST_ROWS);
  const cards: Record<'goals' | 'coming', () => ReactNode> = {
    goals: () => (
      <section key="goals" className="fw-dash__card" data-card="goals" aria-labelledby="dash-goals">
        <div className="fw-dash__card-head">
          <h2 id="dash-goals">
            <Icon name="target" size={32} />
            Goals
          </h2>
          <More hidden={goalRows.hidden} onNext={goalRows.next} what="Goals">
            <span className="fw-dash__count">{snapshot.goals.length}</span>
          </More>
        </div>
        <ul
          ref={goalBox}
          className="fw-today__goal-list fw-dash__scroll"
          aria-labelledby="dash-goals"
        >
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
          <li className="fw-more__room" aria-hidden />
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
          <More hidden={comingRows.hidden} onNext={comingRows.next} what="Coming up">
            <span className="fw-dash__count">{ahead.length}</span>
          </More>
        </div>
        <ul
          ref={comingBox}
          className="fw-dash__lines fw-dash__scroll"
          aria-labelledby="dash-coming"
        >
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
          <li className="fw-more__room" aria-hidden />
        </ul>
      </section>
    ),
  };
  // [BRD-09-d] What Today's meals needs under the calendar: the calendar keeps its height past that.
  const left = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = left.current;
    if (!el) return;
    const fit = () => {
      // The first goal whole, whatever else has to give way.
      const goal = el.querySelector<HTMLElement>('.fw-dash__card .fw-today__goal');
      if (goal) el.style.setProperty('--goal-min', `${goal.offsetHeight + 41}px`);
      const card = el.querySelector<HTMLElement>('.fw-dash__meals');
      const body = card?.querySelector<HTMLElement>('.fw-meals');
      const head = card?.querySelector<HTMLElement>('.fw-dash__head');
      if (!card || !body || !head) {
        // No meals: the cards need a few rows each, or all they hold when that is less.
        const tall = [...el.querySelectorAll<HTMLElement>('.fw-dash__scroll')].map((ul) =>
          [...ul.querySelectorAll<HTMLElement>(':scope > :not(.fw-more__room)')].reduce(
            (sum, row) => sum + row.offsetHeight + 4,
            76,
          ),
        );
        if (tall.length)
          el.style.setProperty('--below-min', `${Math.min(300, Math.max(...tall))}px`);
        else el.style.removeProperty('--below-min');
        return;
      }
      const css = getComputedStyle(card);
      const need =
        parseFloat(css.paddingTop) +
        parseFloat(css.paddingBottom) +
        parseFloat(css.rowGap || '0') +
        head.offsetHeight +
        body.scrollHeight;
      el.style.setProperty('--below-min', `${Math.min(460, Math.ceil(need))}px`);
    };
    fit();
    const sizes = new ResizeObserver(fit);
    for (const n of el.querySelectorAll(
      '.fw-dash__meals, .fw-meals > *, .fw-today__goal, .fw-dash__coming',
    ))
      sizes.observe(n);
    void document.fonts?.ready.then(fit);
    return () => sizes.disconnect();
  }, [snapshot.meals, showMeals, snapshot.goals, snapshot.calendar]);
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
      {/* [BRD-09-d] The calendar as tall as what it holds, and Today's meals and the cards in the
          rest (WP-145): a flex column, so what is under it gives way first, down to the meals. */}
      <div ref={left} className="fw-dash__left">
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
        {meals || shown.length ? (
          <div className="fw-dash__below">
            {/* [MEAL-06][D-172] Today's meals under the calendar (WP-139; above the list before, D-80). */}
            {meals}
            {shown.length ? (
              <div className="fw-dash__cards">{shown.map((id) => cards[id]())}</div>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="fw-dash__list">
        <section className="fw-dash__todo" aria-labelledby="dash-list">
          <h2 id="dash-list" className="fw-dash__head">
            <Icon name="list-check" size={40} />
            Today’s list
            <span className="fw-dash__sub">
              {p.total ? `${p.done} of ${p.total} done` : 'Nothing today'}
            </span>
          </h2>
          <div ref={listBox} className="fw-dash__list-body">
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
                        onDays={(r) => setDaysOf(r.key)}
                        onMore={onMore}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
            <MoreRoom />
          </div>
          <More hidden={listRows.hidden} onNext={listRows.next} what="Today’s list" />
        </section>
      </div>
      <Sheet
        open={!!opened}
        onClose={() => setDaysOf(null)}
        title={opened?.title ?? ''}
        cancelLabel="Close"
        surface="board"
        fit="rows"
      >
        {opened?.days ? (
          <ul className="fw-waits fw-dash__days" aria-label={`Days: ${opened.title}`}>
            {opened.days.map((d) => (
              <li key={d.key}>
                <span className="fw-waits__text">
                  <strong>{dayName(d.dueDate)}</strong>
                </span>
                {d.points ? <PointsChip points={d.points} signed size="board" /> : null}
                <ul className="fw-dash__faces" aria-label={`Who: ${dayName(d.dueDate)}`}>
                  {d.chips.map((c) => (
                    <Face
                      key={`${c.item.id}:${c.memberId ?? 'anyone'}`}
                      chip={c}
                      member={c.memberId ? people.get(c.memberId) : undefined}
                      title={`${d.title}, ${dayName(d.dueDate)},`}
                      armed={armed === `${c.item.id}:${c.memberId ?? 'anyone'}`}
                      canUndo={
                        canUndo(c.item) && (!c.memberId || c.item.doneBy.includes(c.memberId))
                      }
                      onTap={() => onFace(c)}
                    />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : null}
      </Sheet>
    </div>
  );
}
