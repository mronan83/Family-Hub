// [NFR-13][D-165] A Today row on the redesign (WP-133): what its circle does, what its ⋯ holds, and
// the day's count for the title and its ring. Pure, so the rules are tested without a page.
import { actionsFor, doersFor, type DayAction, type DayItem } from './admin-day';
import { partFacts } from './day-folds';

/**
 * What tapping a row's circle does (D-165 (1), (2)):
 * - `done`: mark it done for its person or its one assignee;
 * - `who`: a shared item: ask who did it first;
 * - `uncheck`: a done item, unchecked in one tap, as Uncheck was;
 * - `unskip`: a skipped item, put back;
 * - `waiting`: waiting for a parent: it goes to Waiting for you (Approve is only there, D-164 (5));
 * - `off`: nothing to do from the circle (a chore whose day hasn't come).
 */
export type CircleAct = 'done' | 'who' | 'uncheck' | 'unskip' | 'waiting' | 'off';

export function circleFor(
  item: Pick<DayItem, 'status' | 'kind' | 'dueDate' | 'memberId' | 'assignees'>,
  today: string,
  /** In My tasks: Mark done credits me, so it never asks. */
  me?: string,
): CircleAct {
  if (item.status === 'pending_approval') return 'waiting';
  const acts = actionsFor(item, today);
  if (acts.includes('uncheck')) return 'uncheck';
  if (acts.includes('unskip')) return 'unskip';
  if (acts.includes('done')) return me || doersFor(item) ? 'done' : 'who';
  return 'off';
}

/** How the circle looks: open, done (leaf, ticked), skipped (dashed), missed, waiting or off. */
export type CircleLook = 'open' | 'done' | 'skipped' | 'missed' | 'waiting' | 'off';

export function circleLook(
  item: Pick<DayItem, 'status' | 'kind' | 'dueDate' | 'memberId' | 'assignees'>,
  today: string,
): CircleLook {
  switch (circleFor(item, today)) {
    case 'uncheck':
      return 'done';
    case 'unskip':
      return 'skipped';
    case 'waiting':
      return 'waiting';
    case 'off':
      return 'off';
    default:
      return item.status === 'missed' || (item.kind === 'task' && item.dueDate < today)
        ? 'missed'
        : 'open';
  }
}

/** A row's ⋯ entry: one of the day's actions, or Done on time… (WP-117). */
export type MenuAct = Exclude<DayAction, 'done' | 'approve' | 'reject'> | 'ontime';

/**
 * What a row's ⋯ holds (D-165 (3)): Skip on an open item, Uncheck on a done one, Put back on a
 * skipped one, and Done on time… where it applies. Approve and Send back are only in Waiting for
 * you, so a row waiting for a parent has nothing here.
 */
export function menuFor(
  item: Pick<DayItem, 'status' | 'kind' | 'dueDate'>,
  today: string,
  onTime: boolean,
): MenuAct[] {
  const acts = actionsFor(item, today).filter(
    (a): a is Exclude<MenuAct, 'ontime'> => a === 'skip' || a === 'uncheck' || a === 'unskip',
  );
  return onTime ? ['ontime', ...acts] : acts;
}

/** [NFR-13][D-165 (6)] The day's count for its title and ring: done (or skipped) of everything on it. */
export function dayProgress(items: { id: string; title: string; status: DayItem['status'] }[]) {
  const { done, total } = partFacts(items);
  return { done, total, words: `${done} of ${total} done` };
}
