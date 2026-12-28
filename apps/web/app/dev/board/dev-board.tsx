'use client';

import { Icon, ThemeLock, type TextSize, type Theme } from '@familywise/ui';
import { useCallback, useMemo, useState } from 'react';
import { boardHealth, type JobHealth } from '@/lib/board-health';
import { openBoardStore } from '@/lib/board-store';
import { isoDay } from '@/lib/format';
import { DeployWatch } from '../../(board)/board/deploy-watch';
import { BoardBar } from '../../(board)/board/bar';
import { useMinute } from '../../(board)/board/use-minute';
import { useOnline } from '../../(board)/board/use-online';
import { useBoardTextSize } from '../../(board)/board/use-text-size';
import { WeatherNow } from '../../(board)/board/weather';
import { SleepCover, useBoardSleep } from '../../(board)/board/sleep';
import { type BoardSleep, NO_SLEEP } from '@/lib/board-sleep';
import { type QueueState, Today } from '../../(board)/board/today';
import type { BoardCalendar } from '@/lib/snapshot';
import { type BoardLayout, effectiveLayout } from '@/lib/board-layout';
import {
  fixtureAsk,
  fixtureCalendar,
  fixtureCancel,
  fixtureLunches,
  withLunchItem,
  fixtureMark,
  fixturePin,
  fixturePost,
  fixtureGroceries,
  fixtureGroceriesPost,
  fixtureMeals,
  fixtureRecipes,
  RECIPE_CARD,
  fixtureSnapshot,
  fixtureWeather,
  reachedBike,
  type DayShape,
  shapeCalendar,
  withBigFamily,
  withDay,
  withNothingYet,
  withWaiting,
  withRepeating,
  withPerfect,
  withPayback,
  withPenalties,
  withSteps,
  TZ,
  unreadChanges,
} from './fixture';
import { type CalShape, type States, withCalShape, withStates } from './states';

/**
 * The board's Today with a made-up family and a stand-in for the server (WP-11 UI suite). Like a
 * board, it keeps its outbox and what it shows ahead of the snapshot in IndexedDB (its own
 * database), and says when it is offline or its data is old (WP-13): `stale` makes the snapshot
 * 12 minutes old, `jobs` makes a job behind. Asking for a reward, calling it off and celebrating a
 * goal change the snapshot a moment later, as Realtime would (WP-20); `celebrate` opens on Leo
 * reaching their goal. The calendar (WP-23) reads any range from the made-up family's calendars;
 * `busy` adds 40 events this month, `full` more all-day ones today (WP-52), `calBehind` makes
 * School's sync fail three hours ago.
 */
export function DevBoard({
  theme,
  stale,
  jobs,
  celebrate,
  busy = false,
  full = false,
  calBehind = false,
  layout,
  weather,
  meals,
  textSize = 'standard',
  lunchItem = false,
  deploy,
  sleep = NO_SLEEP,
  repeating,
  steps,
  perfect,
  missed = false,
  groceries,
  penalties,
  day,
  family,
  home,
  states,
  cal: calShape,
}: {
  theme: Theme;
  stale: boolean;
  jobs: boolean;
  celebrate: boolean;
  busy?: boolean;
  /** [D-82] More all-day events today, and an overlap tomorrow (WP-52). */
  full?: boolean;
  calBehind?: boolean;
  /** [BRD-05] The household's home screen layout (WP-35); the defaults without one. */
  layout?: BoardLayout;
  /** [BRD-04] Which made-up weather (WP-45): see fixtureWeather. */
  weather?: string;
  /** [MEAL-06] Which made-up meals (WP-28): see fixtureMeals. */
  meals?: string;
  /** [BRD-08] The board's text size (WP-47). */
  textSize?: TextSize;
  /** [MEAL-09] Leo's "Pick next week's lunches", which opens Lunches (WP-49). */
  lunchItem?: boolean;
  /** [DEV-05] The commit this board runs, to watch for a new deploy (WP-78); none: not watched. */
  deploy?: string;
  /** [DEV-07] When it sleeps and wakes (WP-34), with no school year: school Monday to Friday. */
  sleep?: BoardSleep;
  /** [RWD-15] Repeating goals for Maya and Leo (WP-80), Maya's going, missed or won this week. */
  repeating?: 'going' | 'missed' | 'won';
  /** [RWD-18] Maya's goal done by a time, in steps (WP-81): going, won at a step, or weighted. */
  steps?: 'going' | 'won' | 'weighted';
  /** [RWD-19][RWD-20] The family's every-child goal and Maya's perfect weeks (WP-82). */
  perfect?: 'going' | 'missed' | 'won';
  /** [WP-110] Realtime never says a request was stored: only the board's own read shows it. */
  missed?: boolean;
  /** [MEAL-18] The grocery list (WP-104): see fixtureGroceries. */
  groceries?: string;
  /**
   * [PTS-09] Penalties on, Maya's points penalty and what she owes (WP-120): see withPenalties.
   * [PTS-11] Paid back through her goal, paying back or paused (WP-122): see withPayback.
   */
  penalties?: 'on' | 'below' | 'payback' | 'paused';
  /** [BRD-09] A day in the shape of a real one (WP-145): see withDay. */
  day?: DayShape;
  /** [BRD-09-b] A family of seven on the rail (WP-139). */
  family?: 'big';
  /** [BRD-05] Home with nothing yet, or with two things waiting for a parent (WP-139). */
  home?: 'new' | 'waiting';
  /** [BRD-09] People, chores, goals and rewards, few or many (WP-140): see withStates. */
  states?: States;
  /** [CAL-04-d] A calendar with long titles over each other, or with nothing (WP-140). */
  cal?: CalShape;
}) {
  // The family is made once, as of when the page opened; the clock ticks on like a board's.
  const [opened] = useState(() => new Date());
  const now = useMinute();
  useBoardTextSize(textSize);
  // A School sync that failed three hours ago, when asked for.
  const withSchool = useCallback(
    (cal: BoardCalendar): BoardCalendar =>
      calBehind
        ? {
            ...cal,
            calendars: cal.calendars.map((c) =>
              c.id === 'cal-school'
                ? {
                    ...c,
                    status: 'error' as const,
                    lastSuccessAt: new Date(opened.getTime() - 3 * 3_600_000).toISOString(),
                  }
                : c,
            ),
          }
        : cal,
    [calBehind, opened],
  );
  const [snapshot, setSnapshot] = useState(() => {
    let s = fixtureSnapshot(
      isoDay(TZ, opened),
      opened,
      layout,
      fixtureWeather(weather, isoDay(TZ, opened), opened),
      fixtureMeals(meals, isoDay(TZ, opened)),
    );
    if (busy || full || calBehind) {
      s = {
        ...s,
        calendar: withSchool(
          fixtureCalendar(s.today, opened, s.range.from, s.range.to, busy, full),
        ),
      };
    }
    if (lunchItem) s = withLunchItem(s);
    s = { ...s, groceries: fixtureGroceries(groceries, opened) };
    if (stale) s = { ...s, fetchedAt: new Date(opened.getTime() - 12 * 60_000).toISOString() };
    if (repeating) s = withRepeating(s, repeating, opened);
    if (steps) s = withSteps(s, steps);
    if (perfect) s = withPerfect(s, perfect);
    if (penalties === 'payback' || penalties === 'paused') {
      s = withPayback(s, opened, penalties === 'paused');
    } else if (penalties) s = withPenalties(s, opened, penalties === 'below');
    if (day) s = withDay(s, day, !!meals);
    if (family === 'big') s = withBigFamily(s);
    if (states) s = withStates(s, states);
    if (calShape && s.calendar) {
      s = { ...s, calendar: withCalShape(s.calendar, s.today, calShape) };
    }
    if (home === 'new') s = withNothingYet(s);
    if (home === 'waiting') s = withWaiting(s, opened);
    return celebrate ? reachedBike(s, opened) : s;
  });
  const post = useMemo(() => fixturePost(snapshot), [snapshot]);
  // As board_calendar() would answer, a moment later (offline: nothing).
  const loadCalendar = useCallback(
    async (from: string, to: string) => {
      if (!navigator.onLine) return null;
      await new Promise((r) => setTimeout(r, 30));
      const cal = fixtureCalendar(snapshot.today, opened, from, to, busy, full);
      if (calShape) return withSchool(withCalShape(cal, snapshot.today, calShape));
      return withSchool(day ? shapeCalendar(cal, snapshot.today, day) : cal);
    },
    [snapshot.today, opened, busy, full, day, calShape, withSchool],
  );
  const pinWish = useMemo(() => fixturePin(snapshot), [snapshot]);
  // [MEAL-26] As board_recipes() would answer, and the files' pictures (WP-105).
  const loadRecipes = useCallback(
    async () => (navigator.onLine ? fixtureRecipes(snapshot.meals) : null),
    [snapshot.meals],
  );
  const signRecipes = useCallback(
    async (paths: string[]) => Object.fromEntries(paths.map((p) => [p, RECIPE_CARD])),
    [],
  );
  const [lunches] = useState(() => fixtureLunches(snapshot.today));
  // [MEAL-22][MEAL-30] As POST /api/groceries would answer, shown on the list at once (WP-107).
  const [postGroceries] = useState(() => fixtureGroceriesPost(setSnapshot, snapshot.members));
  // [WP-110] What the database holds that this board hasn't read (?missed=1), applied by its read.
  const [unread] = useState(unreadChanges);
  const ask = useMemo(
    () => fixtureAsk(snapshot, setSnapshot, missed ? unread.hold : setSnapshot),
    [snapshot, missed, unread],
  );
  const refresh = useCallback(() => unread.read(setSnapshot), [unread]);
  const [cancelAsk] = useState(() => fixtureCancel(setSnapshot));
  const [markCelebrated] = useState(() => fixtureMark(setSnapshot));
  const [store] = useState(() =>
    typeof window === 'undefined'
      ? null
      : openBoardStore(snapshot.device.id, 'familywise-dev-board'),
  );
  const [queue, setQueue] = useState<QueueState>({ pending: 0, waiting: false });
  const online = useOnline();
  const behind: JobHealth[] = jobs ? [{ job_type: 'occurrence_gen', state: 'failing' }] : [];
  const health = boardHealth({
    fetchedAt: snapshot.fetchedAt,
    now,
    offline: !online || queue.waiting,
    jobs: behind,
  });
  const sleeping = useBoardSleep(sleep, TZ, null);
  const { asleep } = sleeping;
  return (
    <>
      <main className="fw-board" data-asleep={asleep ? 'true' : 'false'}>
        {deploy ? <DeployWatch version={deploy} /> : null}
        <ThemeLock theme={theme} />
        <Today
          snapshot={snapshot}
          now={now}
          bar={(lines) => (
            <BoardBar
              household={snapshot.household.name}
              device={snapshot.device.name}
              now={now}
              timeZone={TZ}
              weather={
                effectiveLayout(snapshot.layout.household, snapshot.layout.board).weather ? (
                  <WeatherNow weather={snapshot.weather} today={isoDay(TZ, now)} />
                ) : null
              }
              // [DEV-05] What a paired board says of its connection, so pictures of this page have it.
              live={
                <span className="fw-live">
                  <Icon name={online ? 'wifi' : 'wifi-off'} size={28} />
                  {online ? 'Live' : 'Reconnecting…'}
                </span>
              }
              health={health}
              lines={lines}
            />
          )}
          post={post}
          store={store}
          onQueue={setQueue}
          pinWish={pinWish}
          ask={ask}
          cancelAsk={cancelAsk}
          markCelebrated={markCelebrated}
          loadCalendar={loadCalendar}
          loadRecipes={loadRecipes}
          signRecipes={signRecipes}
          loadLunches={lunches.load}
          askLunch={lunches.ask}
          seenLunch={lunches.seen}
          postGroceries={postGroceries}
          refresh={refresh}
        />
      </main>
      <SleepCover sleeping={sleeping} name={snapshot.device.name} />
    </>
  );
}
