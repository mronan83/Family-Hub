import { Button, Icon, type IconName } from '@familywise/ui';
import type { ReactNode } from 'react';
import { doersFor, type DayAction, type DayItem } from '@/lib/admin-day';
import { clock, historyLine } from '@/lib/chores';
import { circleFor, circleLook, menuFor } from '@/lib/day-row';
import { isLateTick, lateWords, onTimeState, onTimeTrace } from '@/lib/on-time';
import { nameList } from '@/lib/today';
import { type OnTimeConfirm, OnTimePanel } from '../on-time-panel';
import { RowMenu, WhoCircle } from './row-parts';

export interface Person {
  id: string;
  displayName: string;
}

/** [CHR-24] What a row needs for **Done on time…** (WP-117). */
export interface OnTimeRow {
  /** The household's clock, 'YYYY-MM-DDTHH:MM'. */
  now: string;
  /** The page to come back to. */
  returnTo: string;
  /** The goals that count each item, by occurrence id. */
  goals?: Map<string, string[]>;
  /** The item whose settled week or goal asks first, and what it says. */
  confirm?: (OnTimeConfirm & { item: string }) | null;
  /** The item whose panel starts open. */
  open?: string | null;
}

/** "Make bed" for a shared item; "Make bed (Maya)" for one person's own (D-47). */
export function itemLabel(i: DayItem, name: (id: string) => string): string {
  return i.memberId ? `${i.title} (${name(i.memberId)})` : i.title;
}

/** The ⋯ sheet's rows: what each does, in words. */
const MENU: Record<'skip' | 'uncheck' | 'unskip', { text: string; hint: string; icon: IconName }> =
  {
    skip: { text: 'Skip', hint: 'Leaves the day out of streaks and goals', icon: 'moon' },
    uncheck: { text: 'Uncheck', hint: 'Shows it as open again', icon: 'undo' },
    unskip: { text: 'Put back', hint: 'Back on the day, open', icon: 'undo' },
  };

/** The circle's button name, by what it does. */
const CIRCLE_LABEL: Record<'done' | 'uncheck' | 'unskip', (l: string) => string> = {
  done: (l) => `Mark ${l} done`,
  uncheck: (l) => `Uncheck ${l}`,
  unskip: (l) => `Put ${l} back`,
};

/**
 * [CHR-05][CHR-06][CHR-08][NFR-13][D-165] One item in a parent's day, inside the page's form (WP-133):
 * its circle (mark done, uncheck, put back; a shared item asks who did it), what it is, who it is for
 * and how it stands (06 §7.1: an icon and words), and ⋯ for the rest (Skip, Uncheck, Put back, Done
 * on time…). In Waiting for you (`only` approve and reject) it shows Approve and Send back instead:
 * they are only there (D-164 (5)). A done item has a tick box for Select (Not actually done).
 */
export function ItemRow({
  item,
  today,
  people,
  me,
  only,
  selectable,
  extra,
  tail,
  onTime = null,
  open = null,
}: {
  item: DayItem;
  today: string;
  people: Person[];
  /** In My tasks: the circle credits me. */
  me?: string;
  /** Offer only these actions: Waiting for you's Approve and Send back; My tasks' done and uncheck. */
  only?: DayAction[];
  selectable?: boolean;
  extra?: ReactNode;
  /** At the row's end: My tasks' bell (WP-40). */
  tail?: ReactNode;
  /** [CHR-24] Offer Done on time… where it applies. */
  onTime?: OnTimeRow | null;
  /** Who did it? or ⋯ open at first: the dev page's pictures only. */
  open?: 'who' | 'more' | null;
}) {
  const names = new Map(people.map((p) => [p.id, p.displayName]));
  const name = (id: string) => names.get(id) ?? 'Someone';
  const label = itemLabel(item, name);
  // An open task is overdue only once its day has passed (D-31); until then it reads as open.
  // [CHR-24] A parent's Mark done on time reads as done, not as an approval.
  const shown =
    item.checkOff?.markedOnTime && item.status === 'approved'
      ? { ...item, status: 'completed' as const }
      : item;
  const history = historyLine(shown, item.dueDate < today ? item.kind : 'chore', name);
  // [CHR-24] A tick after its time says so; one marked on time carries its trace.
  const late = isLateTick(item, item.checkOff);
  const line = late
    ? {
        ...history,
        icon: 'clock' as IconName,
        tone: 'late' as const,
        text: `${item.memberId ? name(item.memberId) : nameList(item.doneBy.map(name))}: ${lateWords(item, item.checkOff!)}`,
      }
    : history;
  const trace = onTimeTrace(item.checkOff);
  const forWhom = item.memberId ? name(item.memberId) : nameList(item.assignees.map(name));
  const when = [
    item.dueTime ? clock(item.dueTime) : null,
    forWhom ? `for ${forWhom}` : 'for Anyone',
  ]
    .filter(Boolean)
    .join(' · ');
  const words = (
    <span className="fw-day__words">
      <strong className="fw-day__title">{item.title}</strong>
      <span className="fw-day__sub">{when}</span>
      <span className={`fw-history fw-history--${line.tone}`}>
        <Icon name={line.icon} size={18} />
        {line.text}
      </span>
      {trace ? (
        <span className="fw-ontime__trace">
          <Icon name="clock" size={18} />
          {trace}
        </span>
      ) : null}
      {extra}
    </span>
  );

  // Waiting for you: Approve and Send back, the only place they are (D-164 (5)).
  if (only?.includes('approve')) {
    return (
      <li
        id={`item-${item.id}`}
        className="fw-day__row fw-day__row--waiting"
        data-status={item.status}
      >
        <span className="fw-day__icon" aria-hidden="true">
          <Icon name="shield-check" size={20} />
        </span>
        <span className="fw-day__main">
          {words}
          {item.status === 'pending_approval' ? (
            <span className="fw-day__btns">
              <Button
                type="submit"
                variant="primary"
                icon="shield-check"
                name="act"
                value={`approve:${item.id}`}
                aria-label={`Approve ${label}`}
              >
                Approve
              </Button>
              <Button
                type="submit"
                variant="ghost"
                icon="retry"
                name="act"
                value={`reject:${item.id}`}
                aria-label={`Send ${label} back`}
              >
                Send back
              </Button>
            </span>
          ) : null}
        </span>
      </li>
    );
  }

  const act = circleFor(item, today, me);
  const look = circleLook(item, today);
  const offerOnTime =
    onTime && !only ? onTimeState(item, item.checkOff, onTime.now) !== null : false;
  const menu = only ? [] : menuFor(item, today, offerOnTime);
  const confirm = onTime?.confirm?.item === item.id ? onTime.confirm : null;
  const doers = me ? [me] : doersFor(item);
  // The item's people first, then everyone else (D-30).
  const pickable = [
    ...people.filter((p) => item.assignees.includes(p.id) || p.id === item.memberId),
    ...people.filter((p) => !item.assignees.includes(p.id) && p.id !== item.memberId),
  ];
  const circleAllowed =
    !only || act === 'waiting' || act === 'off' || only.includes(act as DayAction);

  let circle: ReactNode;
  if (act === 'who' && circleAllowed) {
    circle = (
      <WhoCircle
        id={item.id}
        title={item.title}
        label={label}
        when={[item.title, item.dueTime ? clock(item.dueTime) : null].filter(Boolean).join(' · ')}
        look={look}
        open={open === 'who'}
        people={pickable.map((p) => ({
          id: p.id,
          name: p.displayName,
          theirs: item.assignees.includes(p.id) || p.id === item.memberId,
        }))}
      />
    );
  } else if (act === 'waiting') {
    circle = (
      <a
        href="#waiting-heading"
        className="fw-done"
        data-look="waiting"
        aria-label={`${label} waits for you`}
      >
        <i />
      </a>
    );
  } else if (act === 'off' || !circleAllowed) {
    circle = (
      <span
        className="fw-done"
        data-look={look}
        role="img"
        aria-label={act === 'off' ? `${label}: not due yet` : `${label}: ${line.text}`}
      >
        <i />
      </span>
    );
  } else {
    circle = (
      <>
        {act === 'done'
          ? doers!.map((d) => <input key={d} type="hidden" name={`by:${item.id}`} value={d} />)
          : null}
        <button
          type="submit"
          className="fw-done fw-press"
          data-look={look}
          name="act"
          value={`${act}:${item.id}`}
          aria-label={CIRCLE_LABEL[act as keyof typeof CIRCLE_LABEL](label)}
        >
          <i>
            {look === 'done' ? (
              <Icon name="check" size={16} />
            ) : look === 'skipped' ? (
              <Icon name="moon" size={14} />
            ) : null}
          </i>
        </button>
      </>
    );
  }

  return (
    <li id={`item-${item.id}`} className="fw-day__row" data-status={item.status}>
      {selectable && (item.status === 'completed' || item.status === 'approved') ? (
        <label className="fw-day__select">
          <input type="checkbox" name="selected" value={item.id} />
          <i aria-hidden="true">
            <Icon name="check" size={16} />
          </i>
          <span className="fw-visually-hidden">Select {label}</span>
        </label>
      ) : null}
      <span className="fw-day__circle">{circle}</span>
      <span className="fw-day__main">
        {words}
        {act === 'waiting' ? (
          <a className="fw-day__chip" href="#waiting-heading">
            Waits for you
          </a>
        ) : null}
      </span>
      {tail ? <span className="fw-day__tail">{tail}</span> : null}
      {menu.length > 0 ? (
        <RowMenu
          title={item.title}
          label={label}
          open={open === 'more' || onTime?.open === item.id || confirm !== null}
        >
          {menu.some((m) => m !== 'ontime') ? (
            <section className="fw-group" aria-label={`What to do with ${item.title}`}>
              <ul className="fw-group__list" role="list">
                {menu
                  .filter((m): m is 'skip' | 'uncheck' | 'unskip' => m !== 'ontime')
                  .map((m) => (
                    <li key={m} className="fw-cell fw-cell--icon">
                      <button
                        type="submit"
                        className="fw-cell__hit fw-press"
                        name="act"
                        value={`${m}:${item.id}`}
                        aria-label={
                          m === 'unskip' ? `Put ${label} back` : `${MENU[m].text} ${label}`
                        }
                      >
                        <span className="fw-cell__icon" data-tone="plain">
                          <Icon name={MENU[m].icon} size={20} />
                        </span>
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">{MENU[m].text}</span>
                          <span className="fw-cell__sub">{MENU[m].hint}</span>
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ) : null}
          {menu.includes('ontime') ? (
            <div className="fw-day__ontime">
              <OnTimePanel
                item={item}
                people={people}
                doers={doers}
                returnTo={onTime!.returnTo}
                goals={onTime!.goals?.get(item.id) ?? []}
                confirm={confirm}
                open={onTime!.open === item.id}
              />
            </div>
          ) : null}
        </RowMenu>
      ) : null}
    </li>
  );
}
