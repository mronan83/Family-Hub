'use client';

import { Icon, PointsChip, tileState } from '@familywise/ui';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dayName } from '@/lib/board-calendar';
import { chipState, type ChipState } from '@/lib/dashboard';
import { type DayRow, dayRows, isOpen, sections, tileView, type TodayItem } from '@/lib/today';
import { BoardSheet } from './board-sheet';
import { iconOf } from './picture';
import { More, MoreRoom, useWholeRows } from './whole-rows';

/** How long "Tap again to undo" waits for the second tap. */
const ARM_MS = 4_000;
/** [BRD-09-c] A row of the list is never cut through; its "N more" stands on the list's foot. */
const DAY_ROWS = { units: '.fw-today__tile, .fw-today__empty', foot: 48 };

/** What a day's rows need from the board: whose they are, and what a tap does. */
export interface DayListProps {
  viewer: string;
  today: string;
  nowTime: string;
  name: (id: string) => string;
  /** Points still to earn, or earned by this person; not someone else's (D-32). */
  showPoints: (i: TodayItem) => boolean;
  celebrating: string | null;
  canUndo: (i: TodayItem) => boolean;
  onTap: (i: TodayItem) => void;
  onUndo: (i: TodayItem) => void;
  /** [D-66] Opens an item in full. */
  onMore: (i: TodayItem) => void;
}

/** The words beside the points, where the circle alone doesn't say it. */
function stateWords(state: ChipState, by: string | undefined): string | null {
  if (state === 'late') return 'Past its time';
  if (state === 'waiting') return 'Waiting for a parent';
  if (state === 'covered') return by ? `Done by ${by}` : 'Done';
  if (state === 'done') return by ? `By ${by}` : null;
  if (state === 'skipped') return 'Skipped today';
  return null;
}

/**
 * [CHR-04][BRD-03][US-305] One item of a person's day: the whole row is the button while it can be
 * checked off, and while it can be undone, which needs a second tap (06 §6). Its circle is Home's face
 * without the face: a ring when it is late or overdue, a tick when done, an hourglass while it waits.
 */
function DayTile({
  row,
  label,
  p,
  onDays,
}: {
  row: DayRow;
  /** What the row says, when it is one of a to-do's days: the day. */
  label?: string;
  p: DayListProps;
  onDays: (id: string) => void;
}) {
  const { item } = row;
  const state = chipState(item, p.viewer, p.today, p.nowTime);
  const view = tileView(item, p.viewer, p.today, p.nowTime, p.name);
  const left = row.days?.filter(isOpen).length ?? 0;
  const open = isOpen(item);
  const undoable = !row.days && p.canUndo(item);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), ARM_MS);
    return () => clearTimeout(t);
  }, [armed]);
  const title = label ? `${item.title}, ${label}` : item.title;
  const name = row.days
    ? `Choose which day: ${title}, ${left} overdue`
    : open
      ? `${item.opens ? 'Open' : 'Check off'} ${title}`
      : `${armed ? 'Tap again to undo' : 'Undo'} ${title}`;
  const tile = tileState(view.status, view.display);
  const who = view.coveredBy ?? view.doneBy;
  const words = stateWords(state, who);
  const points = p.showPoints(item) ? item.points : 0;
  return (
    <li
      className="fw-today__tile"
      data-item={item.id}
      data-state={state}
      data-celebrate={p.celebrating === item.id || undefined}
    >
      {open || undoable || row.days ? (
        <button
          type="button"
          className="fw-today__hit fw-press"
          aria-label={name}
          onClick={() => {
            if (row.days) onDays(row.id);
            else if (open) p.onTap(item);
            else if (armed) {
              setArmed(false);
              p.onUndo(item);
            } else setArmed(true);
          }}
        />
      ) : null}
      {label ? null : <Icon name={iconOf(item.icon)} size={48} className="fw-dash__icon" />}
      <div className="fw-dash__what">
        <h4 className="fw-dash__title">{label ?? item.title}</h4>
        <p className="fw-dash__under">
          {points ? <PointsChip points={points} signed size="board" /> : null}
          {row.days ? (
            <span className="fw-dash__times">{left ? `${left} overdue` : 'All done'}</span>
          ) : (
            <>
              {/* How it stands, for a screen reader, in the tile's words (06 §7.1); the circle and
                  the words beside it say it to the eye. */}
              <span className="fw-visually-hidden">
                {tile.label}
                {who ? ` · by ${who}` : ''}
              </span>
              {undoable ? (
                <span className="fw-today__undo" aria-hidden>
                  {armed ? 'Tap again to undo' : state === 'waiting' ? `${words} · Undo` : 'Undo'}
                </span>
              ) : words ? (
                <span className="fw-today__words" data-state={state} aria-hidden>
                  {words}
                </span>
              ) : null}
            </>
          )}
        </p>
      </div>
      {item.description && !label ? (
        <button
          type="button"
          className="fw-info-btn fw-today__more"
          aria-label={`More info about ${item.title}`}
          onClick={() => p.onMore(item)}
        >
          <Icon name="info" size={36} />
        </button>
      ) : null}
      <span className="fw-today__check" data-state={state} aria-hidden>
        {state === 'done' || state === 'covered' ? (
          <Icon name="check" size={36} />
        ) : state === 'waiting' ? (
          <Icon name="hourglass" size={32} />
        ) : state === 'late' || state === 'overdue' ? (
          <Icon name="clock" size={30} />
        ) : null}
      </span>
    </li>
  );
}

/**
 * [BRD-07][CHR-11][CHR-12][D-173] A person's day by part of the day, overdue first, whole rows with
 * "N more" when it holds more than fits (WP-140): on their own screen, and in their column on Chores.
 */
export function DayList({
  items: given,
  idPrefix,
  whose,
  empty,
  foot,
  ...p
}: DayListProps & {
  items: TodayItem[];
  idPrefix: string;
  /** Whose day it is, for the "N more" button's name. */
  whose: string;
  empty: string;
  /** Said under the last row ("All done today. Nice work!"). */
  foot?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  // The same items in a new array (the board draws each second while an undo is open) are measured once.
  const [items, setItems] = useState(given);
  if (items !== given && (items.length !== given.length || items.some((i, n) => i !== given[n]))) {
    setItems(given);
  }
  // [WP-140] In a list that holds more than fits, what is done or waiting goes last, so what is still to
  // do is what shows; one just checked off keeps its place while it can be undone.
  const [doneLast, setDoneLast] = useState(false);
  const tried = useRef<{ items: unknown; room: number }>({ items: null, room: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const room = el.clientHeight;
      if (tried.current.items !== items || Math.abs(tried.current.room - room) > 1) {
        tried.current = { items, room };
        setDoneLast(false);
      }
      const last = el.querySelector<HTMLElement>(':scope > section:last-of-type');
      // At larger text the list has its own height, and all of it is there.
      const short = getComputedStyle(el).overflowY !== 'visible' && !!last;
      if (short && last.offsetTop + last.offsetHeight > room + 1) setDoneLast(true);
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [items, doneLast]);
  const rows = dayRows(items, p.today);
  const settled = (r: DayRow) => doneLast && !isOpen(r.item) && !p.canUndo(r.item);
  const parts = [
    ...sections(
      rows.filter((r) => !settled(r)),
      p.today,
    ),
    ...(rows.some(settled)
      ? [{ key: 'done' as const, label: 'Done', items: rows.filter(settled) }]
      : []),
  ];
  const holds = useMemo(() => ({ items, doneLast }), [items, doneLast]);
  const { hidden, next } = useWholeRows(box, holds, DAY_ROWS);
  const [daysOf, setDaysOf] = useState<string | null>(null);
  const opened = rows.find((r) => r.id === daysOf);
  return (
    <div className="fw-daylist">
      <div ref={box} className="fw-daylist__body">
        {rows.length === 0 ? <p className="fw-today__empty">{empty}</p> : null}
        {parts.map((s) => (
          <section key={s.key} className="fw-dash__part" aria-labelledby={`${idPrefix}-${s.key}`}>
            <h3 id={`${idPrefix}-${s.key}`} className="fw-today__part-title" data-part={s.key}>
              {s.label}
            </h3>
            <ul className="fw-dash__rows" aria-labelledby={`${idPrefix}-${s.key}`}>
              {s.items.map((r) => (
                <DayTile key={r.id} row={r} p={p} onDays={setDaysOf} />
              ))}
            </ul>
          </section>
        ))}
        {foot}
        <MoreRoom />
      </div>
      <More hidden={hidden} onNext={next} what={`${whose} day`} />
      {opened?.days ? (
        <BoardSheet title={opened.title} onClose={() => setDaysOf(null)}>
          <ul className="fw-waits fw-daylist__days" aria-label={`Days: ${opened.title}`}>
            {opened.days.map((d) => (
              <DayTile
                key={d.id}
                row={{ ...opened, id: d.id, item: d, days: undefined }}
                label={dayName(d.dueDate)}
                p={p}
                onDays={() => undefined}
              />
            ))}
          </ul>
        </BoardSheet>
      ) : null}
    </div>
  );
}

/** [BRD-09-c] A part of a card: its name, what it holds (whole rows, "N more"), as Home's parts. */
export function Part({
  id,
  title,
  icon,
  className = '',
  holds,
  units = ':scope > li:not(.fw-more__room)',
  lines,
  extra,
  before,
  after,
  label,
  list = 'fw-dash__lines',
  children,
  data,
}: {
  id: string;
  title: string;
  icon?: ReactNode;
  className?: string;
  /** What it draws, so a change of it is measured. */
  holds: unknown;
  units?: string;
  lines?: string;
  /** Beside its name: a button, or a total. */
  extra?: ReactNode;
  before?: ReactNode;
  after?: ReactNode;
  /** The list's own name, when it isn't the part's. */
  label?: string;
  /** How its rows are laid out. */
  list?: string;
  children?: ReactNode;
  data?: Record<string, string | number | undefined>;
}) {
  const box = useRef<HTMLUListElement>(null);
  const [rows] = useState(() => ({ units, lines }));
  // [BRD-09-d] A part of goals always holds its first one whole; the parts beside it give way.
  const card = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const first = lines ? box.current?.querySelector<HTMLElement>(':scope > li') : null;
    if (!first || !card.current) return;
    const fit = () =>
      card.current?.parentElement?.style.setProperty('--first', `${first.offsetHeight + 45}px`);
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(first);
    return () => sizes.disconnect();
  }, [holds, lines]);
  const { hidden, next } = useWholeRows(box, holds, rows);
  return (
    <section ref={card} className={`fw-dash__card ${className}`} aria-labelledby={id} {...data}>
      <div className="fw-dash__card-head">
        <h3 id={id}>
          {icon}
          {title}
        </h3>
        {children ? <More hidden={hidden} onNext={next} what={title} /> : null}
        {extra}
      </div>
      {before}
      {children ? (
        <ul
          ref={box}
          className={`${list} fw-dash__scroll`}
          {...(label ? { 'aria-label': label } : { 'aria-labelledby': id })}
        >
          {children}
          <li className="fw-more__room" aria-hidden />
        </ul>
      ) : null}
      {after}
    </section>
  );
}
