'use client';

import { Avatar, Icon, zoomAt } from '@familywise/ui';
import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  allDayLanes,
  type Bar,
  behind,
  type CalendarView,
  covers,
  dayName,
  eventsOn,
  eventSpan,
  eventWhen,
  gridHours,
  heading,
  hourIn,
  hourLabel,
  hourRows,
  nowInRows,
  type Piece,
  shortClock,
  sideBySide,
  splitDays,
  rangeFor,
  step,
  shownCalendar,
} from '@/lib/board-calendar';
import { andList, dayAndTime } from '@/lib/format';
import type {
  BoardCalendar,
  BoardCalendarSource,
  BoardEvent,
  BoardMember,
  BoardSnapshot,
} from '@/lib/snapshot';

import { BoardSheet } from './board-sheet';
import { More, MoreRoom, useWholeRows } from './whole-rows';

/** Reads a range the snapshot doesn't hold (`board_calendar()` on a board); null when it can't. */
export type LoadCalendar = (from: string, to: string) => Promise<BoardCalendar | null>;

/** The longest first, as Home's switch has them (D-74). */
const VIEWS: { view: CalendarView; label: string }[] = [
  { view: 'month', label: 'Month' },
  { view: 'week', label: 'Week' },
  { view: 'day', label: 'Day' },
];
const UNIT: Record<CalendarView, string> = { day: 'day', week: 'week', month: 'month' };
/** How far a finger moves sideways before it turns the page. */
const SWIPE_PX = 120;

/**
 * [CAL-04] The calendar a range shows: the snapshot's while it covers the range (and offline), else
 * what `load` reads, read again whenever the snapshot is (a change heard through Realtime). While a
 * read is out, or when it fails, the snapshot's events for those dates show, with `partial` set.
 * [US-503][WP-70] `loading` says the range's first read is still out: what shows is the snapshot's
 * part of it, and the rest is drawn when the read lands (the calendar is `aria-busy` till then).
 */
export function useCalendar(
  snapshot: BoardSnapshot,
  from: string,
  to: string,
  load?: LoadCalendar,
) {
  const inSnapshot = covers(snapshot.calendar, from, to);
  const range = `${from}|${to}`;
  const [fetched, setFetched] = useState<{ range: string; cal: BoardCalendar | null } | null>(null);
  useEffect(() => {
    if (inSnapshot || !load) return;
    let cancelled = false;
    void load(from, to).then((cal) => {
      if (!cancelled) setFetched({ range, cal });
    });
    return () => {
      cancelled = true;
    };
    // Read again when the snapshot is: its fetchedAt changes with every read.
  }, [inSnapshot, load, from, to, range, snapshot.fetchedAt]);
  return shownCalendar(snapshot.calendar, from, to, !!load, fetched);
}

export function EventLine({
  event,
  date,
  calendar,
  members,
  timeZone,
}: {
  event: BoardEvent;
  date: string;
  calendar: BoardCalendarSource | undefined;
  /** The calendar's people (WP-50). */
  members: BoardMember[];
  timeZone: string;
}) {
  return (
    <li
      className="fw-bcal__event"
      style={{ ['--cal' as string]: `var(--${calendar?.color ?? 'member-6'}-line)` }}
      data-calendar={calendar?.name}
    >
      <span className="fw-bcal__when">{eventWhen(event, date, timeZone)}</span>
      <span className="fw-bcal__title">{event.title || 'Untitled event'}</span>
      {members.map((m) => (
        <Avatar key={m.id} name={m.displayName} avatarKey={m.avatarKey} color={m.color} size={40} />
      ))}
    </li>
  );
}

/**
 * [CAL-04][CAL-05][US-503] The board's calendar: Day, Week or Month, moved by the arrows or a swipe,
 * back to today in one tap. Each event in its calendar's color with the person whose calendar it is;
 * a month's day shows three and "+N more", and opens as a day. Events are only read here: they change
 * in Apple Calendar (CAL-03). A calendar that can't sync says so, and its last good events stay.
 */
export function CalendarScreen({
  snapshot,
  now,
  load,
  initialView = 'week',
  initialDate,
}: {
  snapshot: BoardSnapshot;
  now: Date;
  load?: LoadCalendar;
  /** [D-66] Where it opens: a day tapped on the dashboard opens as that day. */
  initialView?: CalendarView;
  initialDate?: string;
}) {
  const { today, household, members } = snapshot;
  const tz = household.timezone;
  const [view, setView] = useState<CalendarView>(initialView);
  const [anchor, setAnchor] = useState(initialDate ?? today);
  const { from, to, days } = useMemo(
    () => rangeFor(view, anchor, household.weekStart),
    [view, anchor, household.weekStart],
  );
  const { cal, partial, loading } = useCalendar(snapshot, from, to, load);
  const { ink, events } = useInk(cal, members, tz);
  const calendars = ink.calendars;
  const late = behind(cal?.calendars ?? [], now);
  const title = heading(view, anchor, household.weekStart);
  const showsToday =
    view === 'month' ? anchor.slice(0, 7) === today.slice(0, 7) : days.includes(today);

  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    // Pointer positions are on screen; the swipe is measured in the board's own px (BRD-08), so it
    // is the same reach on any screen.
    const z = zoomAt(e.currentTarget);
    const dx = (e.clientX - start.x) / z;
    const dy = (e.clientY - start.y) / z;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 2 * Math.abs(dy)) {
      setAnchor((a) => step(view, a, dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="fw-bcal" aria-labelledby="cal-title" aria-busy={loading}>
      <header className="fw-bcal__head">
        <h2 id="cal-title" className="fw-dash__head fw-bcal__title-date">
          <Icon name="calendar" size={40} />
          {title}
        </h2>
        <div className="fw-bcal__nav">
          <button
            type="button"
            className="fw-bcal__step fw-press"
            aria-label={`Previous ${UNIT[view]}`}
            onClick={() => setAnchor((a) => step(view, a, -1))}
          >
            <Icon name="chevron-left" size={36} />
          </button>
          <button
            type="button"
            className="fw-bcal__today fw-press"
            disabled={showsToday}
            onClick={() => setAnchor(today)}
          >
            Today
          </button>
          <button
            type="button"
            className="fw-bcal__step fw-press"
            aria-label={`Next ${UNIT[view]}`}
            onClick={() => setAnchor((a) => step(view, a, 1))}
          >
            <Icon name="chevron-right" size={36} />
          </button>
        </div>
        <div className="fw-dash__spans fw-bcal__views" role="group" aria-label="Calendar view">
          {VIEWS.map((v) => (
            <button
              key={v.view}
              type="button"
              className="fw-dash__span fw-bcal__view fw-press"
              aria-pressed={view === v.view}
              onClick={() => setView(v.view)}
            >
              {v.label}
            </button>
          ))}
        </div>
      </header>

      {late.map((c) => (
        <p key={c.id} className="fw-bcal__note">
          <Icon name="hourglass" size={32} />
          <span>
            {c.lastSuccessAt
              ? `${c.name} hasn’t updated since ${dayAndTime(c.lastSuccessAt, tz)}. Showing its last good events.`
              : `${c.name} hasn’t updated yet.`}
          </span>
        </p>
      ))}
      {partial ? (
        <p className="fw-bcal__note">
          <Icon name="wifi-off" size={32} />
          <span>Showing what this board has for these dates.</span>
        </p>
      ) : null}
      {calendars.size === 0 ? (
        <p className="fw-today__empty">
          No calendars on this board yet. A parent adds them on Calendars in the admin portal.
        </p>
      ) : null}

      <div
        className={`fw-bcal__body fw-bcal__body--${view}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        {view !== 'month' ? (
          <TimeGrid
            days={days}
            events={events}
            ink={ink}
            today={today}
            now={hourIn(now.toISOString(), tz)}
            onOpenDay={
              view === 'week'
                ? (d) => {
                    setView('day');
                    setAnchor(d);
                  }
                : undefined
            }
          />
        ) : (
          <MonthGrid
            days={days}
            month={anchor.slice(0, 7)}
            title={title}
            events={events}
            calendars={calendars}
            today={today}
            onOpenDay={(d) => {
              setView('day');
              setAnchor(d);
            }}
          />
        )}
      </div>
    </section>
  );
}

/**
 * [CAL-04][CAL-05] The Calendar's month (WP-140): five or six weeks, always whole on the screen, under
 * their weekdays' names. A day shows as many events as fit, each title whole (it takes a second line),
 * and "+N" beside its number for the rest; a tap opens the day.
 */
function MonthGrid({
  days,
  month,
  title,
  events,
  calendars,
  today,
  onOpenDay,
}: {
  days: string[];
  month: string;
  title: string;
  events: BoardEvent[];
  calendars: Map<string, BoardCalendarSource>;
  today: string;
  onOpenDay: (date: string) => void;
}) {
  const box = useRef<HTMLOListElement>(null);
  const [out, setOut] = useState<Record<string, number>>({});
  // Which events are whole in their day: the ones past its foot are out of sight, and counted.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const next: Record<string, number> = {};
      for (const list of el.querySelectorAll<HTMLElement>('.fw-bcal__chips')) {
        let n = 0;
        for (const chip of list.children as HTMLCollectionOf<HTMLElement>) {
          const over = chip.offsetTop + chip.offsetHeight > list.clientHeight + 1;
          if (over) n++;
          chip.style.visibility = over ? 'hidden' : '';
        }
        if (n) next[list.dataset.day!] = n;
      }
      setOut((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(el);
    fit();
    void document.fonts?.ready.then(fit);
    return () => sizes.disconnect();
  }, [events, days]);
  return (
    <div className="fw-bcal__monthbox">
      <ol className="fw-bcal__weekdays" aria-hidden>
        {days.slice(0, 7).map((d) => (
          <li key={d}>{dayName(d).slice(0, 3)}</li>
        ))}
      </ol>
      <ol ref={box} className="fw-bcal__month" aria-label={title} data-weeks={days.length / 7}>
        {days.map((d) => {
          const list = eventsOn(events, d);
          return (
            <li
              key={d}
              data-outside={d.slice(0, 7) !== month ? '' : undefined}
              data-today={d === today ? '' : undefined}
            >
              <button
                type="button"
                className="fw-bcal__cell fw-press"
                aria-label={`${dayName(d)}: ${list.length === 1 ? '1 event' : `${list.length} events`}`}
                onClick={() => onOpenDay(d)}
              >
                <span className="fw-bcal__cellhead">
                  <span className="fw-bcal__date">{Number(d.slice(8))}</span>
                  {out[d] ? (
                    <span className="fw-bcal__more">
                      {out[d] === list.length
                        ? `${list.length} ${list.length === 1 ? 'event' : 'events'}`
                        : `+${out[d]} more`}
                    </span>
                  ) : null}
                </span>
                <span className="fw-bcal__chips" data-day={d}>
                  {list.map((e) => (
                    <span
                      key={e.id}
                      className="fw-bcal__chip"
                      style={calColor(calendars.get(e.calendarId))}
                    >
                      {e.title || 'Untitled event'}
                    </span>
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

/** The calendars and people a grid draws its events with. */
interface Ink {
  calendars: Map<string, BoardCalendarSource>;
  people: Map<string, BoardMember>;
  timeZone: string;
}

const calColor = (c: BoardCalendarSource | undefined): CSSProperties =>
  ({ ['--cal' as string]: `var(--${c?.color ?? 'member-6'}-line)` }) as CSSProperties;

/** [CAL-09] A calendar's people still on the board, in its order (WP-50). */
function peopleOf(c: BoardCalendarSource | undefined, ink: Ink): BoardMember[] {
  return (c?.memberIds ?? []).flatMap((id) => {
    const m = ink.people.get(id);
    return m ? [m] : [];
  });
}

/**
 * Whose an event is, as its button says it: the calendar's people ("Maya and Leo"), else the
 * calendar's name.
 */
function whose(e: BoardEvent, ink: Ink): string {
  const c = ink.calendars.get(e.calendarId);
  const names = peopleOf(c, ink).map((m) => m.displayName);
  return names.length ? andList(names) : (c?.name ?? 'Calendar');
}

/** "Dentist, 9:30 – 10:15 am, Leo": an event button's name, what the details sheet then shows. */
function eventLabel(e: BoardEvent, ink: Ink): string {
  return `${e.title || 'Untitled event'}, ${eventSpan(e, ink.timeZone)}, ${whose(e, ink)}`;
}

/**
 * [CAL-10][US-509] An event in full, from a tap on it in the calendar (WP-52, D-82): its title, when,
 * where, its calendar and whose it is. Read only (CAL-03); it closes with Close, Escape or idle.
 */
export function EventDetails({
  event,
  ink,
  onClose,
}: {
  event: BoardEvent;
  ink: Ink;
  onClose: () => void;
}) {
  const c = ink.calendars.get(event.calendarId);
  const people = peopleOf(c, ink);
  return (
    <BoardSheet title={event.title || 'Untitled event'} onClose={onClose}>
      <div className="fw-details fw-evdetails" style={calColor(c)}>
        <dl className="fw-details__facts">
          <dt>
            <Icon name="clock" size={36} />
            When
          </dt>
          <dd>{eventSpan(event, ink.timeZone)}</dd>
          {event.location ? (
            <>
              <dt>
                <Icon name="map-pin" size={36} />
                Where
              </dt>
              <dd>{event.location}</dd>
            </>
          ) : null}
          <dt>
            <Icon name="calendar" size={36} />
            Calendar
          </dt>
          <dd>{c?.name ?? 'Calendar'}</dd>
          <dt>
            <Icon name="person" size={36} />
            Whose
          </dt>
          <dd className="fw-evdetails__who">
            {people.length ? (
              people.map((m) => (
                <span key={m.id} className="fw-evdetails__person">
                  <Avatar
                    name={m.displayName}
                    avatarKey={m.avatarKey}
                    color={m.color}
                    size={56}
                    decorative
                  />
                  {m.displayName}
                </span>
              ))
            ) : (
              <>
                <Icon name="family" size={56} />
                Everyone
              </>
            )}
          </dd>
          {event.changed ? (
            <>
              <dt>
                <Icon name="info" size={36} />
                Note
              </dt>
              <dd>Moved or changed on its own in Apple Calendar.</dd>
            </>
          ) : null}
        </dl>
      </div>
    </BoardSheet>
  );
}

/** A day's head in a grid: its weekday and date, a tap opens it; "+N" for all-day events left out. */
function DayHead({
  date,
  today,
  more,
  long,
  onOpen,
  style,
}: {
  date: string;
  today: boolean;
  more: number;
  long?: boolean;
  onOpen?: () => void;
  style?: CSSProperties;
}) {
  const name = dayName(date);
  const extra = more ? `, ${more} more all-day` : '';
  const inner = (
    <>
      <span className="fw-tgrid__wd">
        {long
          ? new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(
              new Date(`${date}T12:00:00Z`),
            )
          : name.split(',')[0]}
      </span>
      <span className="fw-tgrid__date">{Number(date.slice(8))}</span>
      {more ? (
        <span className="fw-tgrid__more" aria-hidden>
          +{more}
        </span>
      ) : null}
    </>
  );
  return onOpen ? (
    <button
      type="button"
      className="fw-tgrid__head"
      data-today={today ? '' : undefined}
      aria-label={`Open ${name}${extra}`}
      onClick={onOpen}
      style={style}
    >
      {inner}
    </button>
  ) : (
    <div
      className="fw-tgrid__head"
      data-today={today ? '' : undefined}
      aria-label={`${name}${extra}`}
      style={style}
    >
      {inner}
    </div>
  );
}

/** An all-day bar, placed by the grid that holds it. */
function AllDayBar({
  bar,
  ink,
  style,
  onOpen,
}: {
  bar: Bar;
  ink: Ink;
  style: CSSProperties;
  onOpen: (e: BoardEvent) => void;
}) {
  const c = ink.calendars.get(bar.event.calendarId);
  return (
    <button
      type="button"
      className="fw-tgrid__bar"
      data-calendar={c?.name}
      aria-label={eventLabel(bar.event, ink)}
      style={{ ...calColor(c), ...style }}
      onClick={() => onOpen(bar.event)}
    >
      <span className="fw-tgrid__title">{bar.event.title || 'Untitled event'}</span>
    </button>
  );
}

/** The household's time now as hours (16.5 = 4:30 pm), from the board's "HH:MM". */
export function hoursOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return h + m / 60;
}

/** [BRD-09-c] The hour rows of Home's days; now's time is never cut through either. */
const HOUR_ROWS = {
  units: ':scope > .fw-hgrid__rule',
  keep: '.fw-tgrid__now-tag',
  parts: '.fw-tgrid__event',
};

/**
 * [CAL-04][D-82] The home screen's 3, 5 or 7 days (WP-52): all-day events in lanes across the days
 * (two and "+N" on a day when the hours need the room), then a row for each hour something starts in, lined up across
 * the days, a skipped stretch a thin band. A day's head opens it as a day; an event opens its
 * details. Now is a line across today.
 */
export function HourRowsGrid({
  days,
  events,
  ink,
  today,
  now,
  onOpenDay,
}: {
  days: string[];
  events: BoardEvent[];
  ink: Ink;
  today: string;
  /** The household's time now, in hours. */
  now: number;
  onOpenDay: (date: string) => void;
}) {
  const [open, setOpen] = useState<BoardEvent | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const { allDay, pieces } = useMemo(() => {
    const split = splitDays(events, days, ink.timeZone);
    // A late event shows on the day it starts; its part after midnight would take a 12 am row.
    return { ...split, pieces: split.pieces.filter((p) => !p.continued) };
  }, [events, days, ink.timeZone]);
  // [CAL-04-c] Every all-day event has its lane while the hours still fit under them; when they
  // don't, two lanes and "+N" on the day's head, as before (WP-145).
  const root = useRef<HTMLDivElement>(null);
  const [squeezed, setSqueezed] = useState(false);
  const { bars, more } = useMemo(
    () => allDayLanes(allDay, days, squeezed ? 2 : allDay.length),
    [allDay, days, squeezed],
  );
  const { hours, groups } = useMemo(() => hourRows(pieces), [pieces]);
  const lanes = bars.length ? Math.max(...bars.map((b) => b.lane)) + 1 : 0;
  // The hours' rows, with a thin row where some are skipped.
  const rows: string[] = [];
  const line: number[] = [];
  hours.forEach((h, i) => {
    if (i > 0 && h - hours[i - 1]! > 1) rows.push('var(--s-3)');
    // As tall as its events (a long title takes a second line, WP-139), an hour's height at least
    // (its rule's); never squeezed when there are more hours than the card holds: they scroll.
    rows.push('auto');
    line.push(rows.length);
  });
  const ti = days.indexOf(today);
  const at = ti >= 0 ? nowInRows(hours, now) : null;
  // [D-172] Between two hours with a band for those skipped, now is on the band, so both hours keep
  // their names; inside an hour (or before the first, after the last) its time stands in for it.
  const onBand =
    !!at &&
    at.row > 0 &&
    at.at === 0 &&
    hours[at.row]! > now &&
    line[at.row]! - line[at.row - 1]! > 1;
  const nowAt = at
    ? onBand
      ? { row: line[at.row]! - 1, at: 0.5 }
      : { row: line[at.row]!, at: at.at }
    : null;
  const col = (d: number) => d + 2;
  const columns = `var(--gutter) repeat(${days.length}, minmax(0, 1fr))`;
  // [D-82] More hours than the card holds: it opens at the hour before now, what's past scrolled up.
  const nowRow = at?.row ?? -1;
  // What the lanes were last tried for: these events in this much room (the column's, which they
  // don't change), so taking lanes away never asks to try them again.
  const tried = useRef<{ events: unknown; room: number }>({ events: null, room: 0 });
  useLayoutEffect(() => {
    const box = body.current;
    const column = root.current?.closest<HTMLElement>('.fw-dash__left');
    if (!box || !column) return;
    const check = () => {
      // At larger text the screen scrolls instead, and the column has no box of its own.
      const room = column.clientHeight;
      if (tried.current.events !== allDay || Math.abs(tried.current.room - room) > 1) {
        tried.current = { events: allDay, room };
        setSqueezed(false);
      }
      if (room > 0 && box.clientHeight > 0 && box.scrollHeight > box.clientHeight + 1) {
        setSqueezed(true);
      }
    };
    check();
    const sizes = new ResizeObserver(check);
    sizes.observe(column);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [allDay, squeezed]);
  const rest = useWholeRows(body, bars, HOUR_ROWS);
  useEffect(() => {
    const box = body.current;
    const mark = box?.querySelector<HTMLElement>('.fw-tgrid__now');
    if (!box || !mark || box.scrollHeight <= box.clientHeight) return;
    // From the last hour that starts before now, so the line and what led up to it are in view.
    const before = [...box.querySelectorAll<HTMLElement>('.fw-hgrid__rule')]
      .map((r) => r.offsetTop)
      .filter((y) => y < mark.offsetTop);
    box.scrollTop = Math.max(0, ...before);
  }, [nowRow, hours.length]);
  return (
    <div ref={root} className="fw-hgrid" data-days={days.length}>
      <div
        className="fw-hgrid__top"
        style={{ gridTemplateColumns: columns, gridTemplateRows: `auto repeat(${lanes}, auto)` }}
      >
        {ti >= 0 ? (
          <div className="fw-tgrid__tint" style={{ gridColumn: col(ti), gridRow: '1 / -1' }} />
        ) : null}
        {days.map((d, i) => (
          <DayHead
            key={d}
            date={d}
            today={d === today}
            more={more[i]!}
            onOpen={() => onOpenDay(d)}
            style={{ gridColumn: col(i), gridRow: 1 }}
          />
        ))}
        {lanes ? (
          <span className="fw-tgrid__label" style={{ gridColumn: 1, gridRow: 2 }}>
            All day
          </span>
        ) : null}
        {bars.map((b) => (
          <AllDayBar
            key={`${b.event.id}:${b.from}`}
            bar={b}
            ink={ink}
            onOpen={setOpen}
            style={{ gridColumn: `${col(b.from)} / ${col(b.to) + 1}`, gridRow: b.lane + 2 }}
          />
        ))}
      </div>
      <div
        ref={body}
        className="fw-hgrid__body"
        style={{
          gridTemplateColumns: columns,
          gridTemplateRows: rows.length ? rows.join(' ') : 'auto',
        }}
      >
        {ti >= 0 ? (
          <div className="fw-tgrid__tint" style={{ gridColumn: col(ti), gridRow: '1 / -1' }} />
        ) : null}
        {/* Now's time stands in for its row's hour, as in Apple Calendar. */}
        {line.map((r, i) =>
          at?.row === i && !onBand ? null : (
            <span
              key={`l${hours[i]}`}
              className="fw-hgrid__hour"
              style={{ gridColumn: 1, gridRow: r }}
            >
              {hourLabel(hours[i]!)}
            </span>
          ),
        )}
        {line.map((r, i) => (
          <div
            key={`r${hours[i]}`}
            className="fw-hgrid__rule"
            style={{ gridColumn: '2 / -1', gridRow: r }}
          />
        ))}
        {line.map((r, i) =>
          i > 0 && r - line[i - 1]! > 1 ? (
            <div
              key={`g${hours[i]}`}
              className="fw-hgrid__gap"
              style={{ gridColumn: '2 / -1', gridRow: r - 1 }}
            />
          ) : null,
        )}
        {groups.map((g) => (
          <div
            key={`${g.day}:${g.row}`}
            className="fw-hgrid__cell"
            style={{
              gridColumn: col(g.day),
              gridRow: `${line[g.row]} / ${line[g.row + g.span - 1]! + 1}`,
            }}
          >
            {g.pieces.map((p) => (
              <GridEvent
                key={p.event.id}
                piece={p}
                ink={ink}
                past={days[p.day] === today && p.end <= now}
                time={shortClock(p.start)}
                onOpen={setOpen}
              />
            ))}
          </div>
        ))}
        {nowAt ? (
          <>
            <div
              className="fw-tgrid__now"
              style={
                {
                  gridColumn: col(ti),
                  gridRow: nowAt.row,
                  ['--at' as string]: nowAt.at,
                } as CSSProperties
              }
            />
            <span
              className="fw-tgrid__now-tag"
              style={
                { gridColumn: 1, gridRow: nowAt.row, ['--at' as string]: nowAt.at } as CSSProperties
              }
            >
              {shortClock(now)}
            </span>
          </>
        ) : null}
        {hours.length === 0 ? (
          <p className="fw-hgrid__empty" style={{ gridColumn: '2 / -1', gridRow: 1 }}>
            {lanes ? 'Nothing else on the calendar.' : 'Nothing on the calendar.'}
          </p>
        ) : null}
        <MoreRoom />
      </div>
      <More hidden={rest.hidden} onNext={rest.next} what="the calendar" noun="hour" />
      {open ? <EventDetails event={open} ink={ink} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/** A timed event's block in a grid: its start (unless the grid is too narrow) and its title. */
function GridEvent({
  piece,
  ink,
  past,
  time,
  style,
  tall,
  full,
  hours,
  at,
  onOpen,
}: {
  piece: Piece;
  ink: Ink;
  past: boolean;
  time: string | null;
  style?: CSSProperties;
  tall?: boolean;
  /** A day on its own has the width to say where it is and whose, on the same line. */
  full?: boolean;
  /** The hours its block covers, for the hours' heights (`hourHeights`). */
  hours?: [number, number];
  at?: number;
  onOpen: (e: BoardEvent) => void;
}) {
  const e = piece.event;
  const when = time ? <span className="fw-tgrid__time">{time}</span> : null;
  // A start leads ("4:00 Bus"); a range or "Until 1:00" follows the title.
  const lead = !tall && !!time && !time.includes('–') && !time.startsWith('Until');
  const c = ink.calendars.get(e.calendarId);
  return (
    <button
      type="button"
      className="fw-bcal__event fw-tgrid__event"
      data-calendar={c?.name}
      data-past={past ? '' : undefined}
      data-tall={tall ? '' : undefined}
      data-from={hours?.[0]}
      data-to={hours?.[1]}
      data-at={at}
      aria-label={eventLabel(e, ink)}
      style={{ ...calColor(c), ...style }}
      onClick={() => onOpen(e)}
    >
      <span className="fw-tgrid__in">
        {lead ? when : null}
        {/* The title may go under its time whole, rather than break beside it. */}
        {lead ? <wbr /> : null}
        <span className="fw-tgrid__title">{e.title || 'Untitled event'}</span>
        {lead ? null : when}
        {full && e.location ? <span className="fw-tgrid__time">{e.location}</span> : null}
        {full ? (
          <span className="fw-tgrid__faces">
            {peopleOf(c, ink).map((m) => (
              <Avatar
                key={m.id}
                name={m.displayName}
                avatarKey={m.avatarKey}
                color={m.color}
                size={40}
                decorative
              />
            ))}
          </span>
        ) : null}
      </span>
    </button>
  );
}

/** [BRD-09-c] An hour of the Week or Day is whole or out of sight, and now's time with it. */
const SCALE_ROWS = {
  units: ':scope > .fw-tgrid__slot',
  keep: '.fw-tgrid__now-tag',
  blocks: '.fw-tgrid__event, .fw-tgrid__hour',
  words: '.fw-tgrid__in > :is(.fw-tgrid__title, .fw-tgrid__time)',
};
/** The least an hour of the Week or Day takes, so its name and a line of an event fit. */
const HOUR_MIN = 28;

/**
 * [CAL-04-d] The hours' heights: the same for all while every block holds its words; an hour with a
 * block that needs more is taller, and height to spare is shared by them all. `needs` are the blocks'
 * hours and the height their words take.
 */
export function hourHeights(
  from: number,
  to: number,
  room: number,
  needs: { start: number; end: number; height: number }[],
): number[] {
  const h = Array.from({ length: to - from }, () => HOUR_MIN);
  const part = (n: { start: number; end: number }, i: number) =>
    Math.max(0, Math.min(n.end, from + i + 1) - Math.max(n.start, from + i));
  // The shortest first: what they add is there for the longer ones over the same hours.
  for (const n of [...needs].sort((a, b) => a.end - a.start - (b.end - b.start))) {
    const has = h.reduce((sum, x, i) => sum + x * part(n, i), 0);
    if (has <= 0 || has >= n.height) continue;
    for (let i = 0; i < h.length; i++) if (part(n, i) > 0) h[i]! *= n.height / has;
  }
  const spare = (room - h.reduce((a, b) => a + b, 0)) / h.length;
  return spare > 0 ? h.map((x) => x + spare) : h;
}

/**
 * [CAL-04][D-82] The Calendar's Week and Day (WP-52, WP-140): all-day events in lanes across the days,
 * then the hours, 8 am to 8 pm at least and as far as the events go; events that overlap sit side by
 * side. No title is cut short: it takes another line, and an hour that needs the height for it is
 * taller than the rest. More hours than fit scroll, whole hours at rest. Now is a line across today.
 * A week's day head opens it as a day.
 */
export function TimeGrid({
  days,
  events,
  ink,
  today,
  now,
  onOpenDay,
}: {
  days: string[];
  events: BoardEvent[];
  ink: Ink;
  today: string;
  now: number;
  onOpenDay?: (date: string) => void;
}) {
  const [open, setOpen] = useState<BoardEvent | null>(null);
  const { allDay, pieces } = useMemo(
    () => splitDays(events, days, ink.timeZone),
    [events, days, ink.timeZone],
  );
  const single = days.length === 1;
  // Every all-day event has its lane while the hours still fit under them, else two and "+N".
  const [squeezed, setSqueezed] = useState(false);
  const { bars, more } = useMemo(
    () => allDayLanes(allDay, days, squeezed && !single ? 2 : Math.max(1, allDay.length)),
    [allDay, days, squeezed, single],
  );
  // A block that needs more than its time for its words has the free time after it, before the hours
  // have to grow.
  const placed = useMemo(
    () =>
      sideBySide(pieces).map((p) => {
        const end = Math.max(p.end, p.start + 0.5);
        const next = pieces.filter((o) => o.day === p.day && o.start >= p.end && o !== p);
        return {
          ...p,
          until: Math.max(end, Math.min(Math.max(20, end), ...next.map((o) => o.start))),
        };
      }),
    [pieces],
  );
  const ti = days.indexOf(today);
  const { from, to } = gridHours(pieces, ti >= 0 ? now : undefined);
  const lanes = bars.length ? Math.max(...bars.map((b) => b.lane)) + 1 : 0;
  const col = (d: number) => d + 2;
  // A day with events side by side is wider than one without, so their words have room.
  const columns = useMemo(() => {
    const most = days.map((_, d) =>
      Math.max(1, ...placed.filter((p) => p.day === d).map((p) => p.cols)),
    );
    return `var(--gutter) ${most.map((n) => `minmax(0, ${Math.min(2.4, 1 + (n - 1) * 0.8)}fr)`).join(' ')}`;
  }, [days, placed]);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<number[]>([]);
  // The height each block's words take, by its place in `placed`.
  const [words, setWords] = useState<number[]>([]);
  const tried = useRef<{ events: unknown; room: number }>({ events: null, room: 0 });
  useLayoutEffect(() => {
    const box = body.current;
    const all = root.current;
    if (!box || !all) return;
    const fit = () => {
      const whole = all.clientHeight;
      if (tried.current.events !== allDay || Math.abs(tried.current.room - whole) > 1) {
        tried.current = { events: allDay, room: whole };
        setSqueezed(false);
      }
      const needs = [...box.querySelectorAll<HTMLElement>('.fw-tgrid__event')].map((el) => ({
        start: Number(el.dataset.from),
        end: Number(el.dataset.to),
        height: el.querySelector<HTMLElement>('.fw-tgrid__in')!.offsetHeight + 8,
        at: Number(el.dataset.at),
      }));
      const tall: number[] = [];
      for (const n of needs) tall[n.at] = n.height;
      setWords((was) => (String(was) === String(tall) ? was : tall));
      // [BRD-08] At larger text the screen scrolls, not the hours: all of them, at their own height.
      const scrolls = getComputedStyle(box).overflowY !== 'visible';
      const next = hourHeights(from, to, scrolls ? box.clientHeight : 0, needs);
      if (scrolls && next.reduce((a, b) => a + b, 0) > box.clientHeight + 1) setSqueezed(true);
      setHeights((was) =>
        was.length === next.length && was.every((x, i) => Math.abs(x - next[i]!) < 0.5)
          ? was
          : next,
      );
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(all);
    sizes.observe(box);
    void document.fonts?.ready.then(fit);
    return () => sizes.disconnect();
  }, [placed, from, to, allDay, squeezed, columns]);
  const hours = Array.from({ length: to - from }, (_, i) => from + i);
  const y = (h: number) => {
    const i = Math.min(hours.length, Math.max(0, h - from));
    const at = Math.floor(i);
    const before = heights.slice(0, at).reduce((a, b) => a + b, 0);
    return before + (i - at) * (heights[at] ?? 0);
  };
  const ready = heights.length === hours.length;
  const rest = useWholeRows(body, heights, SCALE_ROWS);
  // More hours than fit: it opens at the hour before now, or before the first event of another day.
  const first = ti >= 0 ? now : Math.min(...pieces.map((p) => p.start), to);
  const goTo = Math.max(from, Math.floor(first) - 1);
  useEffect(() => {
    const box = body.current;
    if (!box || !ready) return;
    if (box.scrollHeight > box.clientHeight + 1) {
      box.scrollTop = y(goTo);
      return;
    }
    // At larger text the screen is what scrolls: only when now would be under its foot.
    const screen = box.closest<HTMLElement>('.fw-today__screen');
    const tag = box.querySelector<HTMLElement>('.fw-tgrid__now-tag');
    if (!screen || !tag) return;
    const under = tag.getBoundingClientRect().bottom - screen.getBoundingClientRect().bottom;
    if (under > -40) screen.scrollTop += (under + screen.clientHeight * 0.4) / zoomAt(box);
    // When it is drawn for other days or hours, not as the minutes pass.
  }, [ready, days, goTo]);
  return (
    <div ref={root} className="fw-tgrid" data-days={days.length}>
      <div
        className="fw-tgrid__top"
        style={{
          gridTemplateColumns: columns,
          gridTemplateRows: single ? 'auto' : `auto repeat(${lanes}, auto)`,
        }}
      >
        {ti >= 0 && !single ? (
          <div className="fw-tgrid__tint" style={{ gridColumn: col(ti), gridRow: '1 / -1' }} />
        ) : null}
        {single
          ? null
          : days.map((d, i) => (
              <DayHead
                key={d}
                date={d}
                today={d === today}
                more={more[i]!}
                onOpen={onOpenDay ? () => onOpenDay(d) : undefined}
                style={{ gridColumn: col(i), gridRow: 1 }}
              />
            ))}
        {lanes ? (
          <span className="fw-tgrid__label" style={{ gridColumn: 1, gridRow: single ? 1 : 2 }}>
            All day
          </span>
        ) : null}
        {single && lanes ? (
          <ul className="fw-tgrid__chips" style={{ gridColumn: 2, gridRow: 1 }}>
            {bars.map((b) => (
              <li key={b.event.id}>
                <AllDayBar bar={b} ink={ink} onOpen={setOpen} style={{}} />
              </li>
            ))}
          </ul>
        ) : (
          bars.map((b) => (
            <AllDayBar
              key={`${b.event.id}:${b.from}`}
              bar={b}
              ink={ink}
              onOpen={setOpen}
              style={{ gridColumn: `${col(b.from)} / ${col(b.to) + 1}`, gridRow: b.lane + 2 }}
            />
          ))
        )}
      </div>
      <div
        ref={body}
        className="fw-tgrid__body"
        style={{ gridTemplateColumns: columns, gridAutoRows: `${ready ? y(to) : 0}px` }}
      >
        {/* The hours: each a row across the days, its name in the gutter. */}
        {ready
          ? hours.map((h) => (
              <div
                key={h}
                className="fw-tgrid__slot"
                style={{ top: y(h), height: y(h + 1) - y(h) }}
              />
            ))
          : null}
        <div className="fw-tgrid__hours" aria-hidden>
          {hours.map((h) => (
            <span key={h} className="fw-tgrid__hour" style={{ top: y(h) }}>
              {/* Now's pill (30 px) and an hour's name (24 px, 5 px down) never touch. */}
              {ti >= 0 && Math.abs(y(now) - (y(h) + 17)) < 30 ? '' : hourLabel(h)}
            </span>
          ))}
        </div>
        {days.map((d, i) => (
          <section
            key={d}
            className="fw-bcal__col fw-tgrid__col"
            aria-label={dayName(d)}
            data-today={d === today ? '' : undefined}
          >
            {placed
              .map((p, at) => ({ ...p, at }))
              .filter((p) => p.day === i)
              .map((p) => {
                const top = Math.max(p.start, from);
                const tall = p.end - top >= 1.25;
                return (
                  <GridEvent
                    key={`${p.event.id}:${p.day}`}
                    piece={p}
                    ink={ink}
                    past={d < today || (d === today && p.end <= now)}
                    full={single}
                    time={
                      tall || single || p.continued
                        ? timeRange(p, ink.timeZone)
                        : p.start % 1
                          ? shortClock(p.start)
                          : null
                    }
                    tall={tall}
                    hours={[top, Math.max(p.until, top + 0.5)]}
                    at={p.at}
                    onOpen={setOpen}
                    style={{
                      top: y(top),
                      height: Math.max(y(Math.max(p.end, top + 0.5)) - y(top), words[p.at] ?? 0),
                      left: `${(p.col / p.cols) * 100}%`,
                      width: `${100 / p.cols}%`,
                    }}
                  />
                );
              })}
            {d === today && now >= from && now <= to ? (
              <div
                className="fw-tgrid__now"
                // Behind a block it has no dot: the pill beside the hours says when.
                data-behind={
                  placed.some(
                    (p, at) =>
                      p.day === i &&
                      p.col === 0 &&
                      y(p.start) <= y(now) &&
                      y(now) < Math.max(y(p.end), y(p.start) + (words[at] ?? 0)),
                  ) || undefined
                }
                style={{ top: y(now) }}
              />
            ) : null}
          </section>
        ))}
        {ti >= 0 && now >= from && now <= to ? (
          <span className="fw-tgrid__now-tag" style={{ top: y(now) }}>
            {shortClock(now)}
          </span>
        ) : null}
        <MoreRoom />
      </div>
      <More hidden={rest.hidden} onNext={rest.next} what="the day" noun="hour" />
      {open ? <EventDetails event={open} ink={ink} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/**
 * "9:30 – 10:15": a block's time, when it is tall enough to say it; a late one's real end ("10:30 –
 * 1:00"); "Until 1:00" for its part after midnight.
 */
function timeRange(p: Piece, timeZone: string): string {
  if (p.continued) return `Until ${shortClock(p.end)}`;
  const end =
    p.end === 24 && p.event.endDate !== p.event.startDate ? hourIn(p.event.end, timeZone) : p.end;
  return `${shortClock(p.start)} – ${shortClock(end)}`;
}

/** The ink a grid draws with, from a calendar read and the household's people. */
export function useInk(
  cal: BoardCalendar | null,
  members: BoardMember[],
  timeZone: string,
): { ink: Ink; events: BoardEvent[] } {
  return useMemo(() => {
    const calendars = new Map((cal?.calendars ?? []).map((c) => [c.id, c]));
    const people = new Map(members.map((m) => [m.id, m]));
    // Only the calendars this board shows (a snapshot read before an untick may still hold others').
    const events = (cal?.events ?? []).filter((e) => calendars.has(e.calendarId));
    return { ink: { calendars, people, timeZone }, events };
  }, [cal, members, timeZone]);
}
