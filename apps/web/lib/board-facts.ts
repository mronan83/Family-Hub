import {
  type BoardSleep,
  boardMissed,
  clockTime,
  idleLabel,
  type Missed,
  readBoardSleep,
  type SchoolDays,
  sleepStatus,
} from './board-sleep';
import { BOARD_THEMES, boardThemeSetting } from './devices';
import { agoWords } from './format';
import { howLong } from './home-alerts';

// [DEV-09][D-118][D-170] What Boards says about a board (WP-91, WP-137): its line, Home's not-seen
// warning when Home would list it, and the words on its page's rows.

/**
 * [DEV-03] When a board was last seen, as its row on Boards says it (WP-91, WP-137): "seen just now",
 * "seen 5 min ago", "seen 7 h ago", then the day and time; "not seen yet" for a new board.
 */
export function seenWords(lastSeenAt: string | null, now: number, timeZone: string): string {
  return lastSeenAt ? `seen ${agoWords(lastSeenAt, now, timeZone)}` : 'not seen yet';
}

/** What a board's row on Boards, and its page's line, say about it (WP-91, D-118; WP-137, D-170 (5)). */
export interface BoardFacts {
  /** "Awake · sleeps at 9:30 pm · seen 1 min ago" */
  line: string;
  /** "Not seen for 2 days" when Home lists it as not seen, by its Tell me when choice; else null. */
  warning: string | null;
}

/**
 * [DEV-03][DEV-07][DEV-09][D-118][D-170] A board's line on its row on Boards and under its name on its
 * page (WP-137): awake or asleep and the next time (or no set times) and when it was last seen; or,
 * when Home lists it as not seen (by its Tell me when choice), the warning in place of when. Its theme, text size and layout are its page's
 * rows now.
 */
export function boardFacts(
  board: { lastSeenAt: string | null; config: unknown },
  now: number,
  timeZone: string,
  school: SchoolDays | null,
): BoardFacts {
  const config = board.config as { sleep?: unknown } | null;
  const sleep = readBoardSleep(config?.sleep);
  const status = sleepStatus(sleep, now, timeZone, school)?.text ?? 'Awake · no set times';
  const missed = boardMissed(sleep, board.lastSeenAt, now, timeZone, school);
  // Not seen: the warning under the line says for how long, in place of when it was last seen.
  return missed
    ? {
        line: status,
        warning: `Not seen for ${howLong((now - new Date(board.lastSeenAt!).getTime()) / 60_000)}`,
      }
    : { line: `${status} · ${seenWords(board.lastSeenAt, now, timeZone)}`, warning: null };
}

/** [DEV-07][D-170] Tell me when it isn't seen, in a word or two: its segments and its row (WP-137). */
export const MISSED_WORDS: Record<Missed, string> = {
  always: 'Always',
  awake: 'While awake',
  never: 'Never',
};

/** [DEV-07][D-170] An idle time on its row: "15 min", "1 hour", "2 hours" (WP-137). */
export function idleWords(minutes: number | null): string {
  if (!minutes) return 'Never';
  return minutes < 60 ? `${minutes} min` : idleLabel(minutes);
}

/**
 * [DEV-07][DEV-09][D-170] A board's Sleep and wake rows on its page (WP-137): Asleep (its school
 * nights' times, or no set times), Warn me if unseen and Idle sleep.
 */
export function sleepRows(sleep: BoardSleep): { asleep: string; warn: string; idle: string } {
  const night = sleep.schedule?.school;
  return {
    asleep: night ? `${clockTime(night.sleep)}–${clockTime(night.wake)}` : 'No set times',
    warn: MISSED_WORDS[sleep.missed],
    idle: idleWords(sleep.idleMinutes),
  };
}

/** [DEV-05] A board's theme on its page's Theme row (WP-137): the picker's own words. */
export function themeWords(config: unknown): string {
  const theme = boardThemeSetting(config);
  return BOARD_THEMES.find((t) => t.value === theme)!.label;
}
