'use client';

import { BoardThemeController, Icon } from '@familywise/ui';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { boardHealth, type JobHealth, laterSnapshot } from '@/lib/board-health';
import { type BoardStore, openBoardStore } from '@/lib/board-store';
import { day, isoDay, time } from '@/lib/format';
import { boardTopic, coalesce, listen, pendingReads, readsFor, readSoon } from '@/lib/live';
import { postCompletions } from '@/lib/outbox';
import { readGroceries, withGroceries } from '@/lib/board-groceries';
import { type BoardRecipe, readRecipes } from '@/lib/board-recipes';
import { readCalendar, readSnapshot, type BoardCalendar, type BoardSnapshot } from '@/lib/snapshot';
import { browserClient } from '@/lib/supabase/browser';
import { postCelebrated } from '@/lib/board-goals';
import { postAsk, postCancelAsk } from '@/lib/shop';
import { postWish } from '@/lib/wishes';
import { lunchFromDb } from '@/lib/lunch';
import { postGroceries } from '@/lib/grocery-asks';
import { postLunch, postLunchSeen } from '@/lib/lunch-picks';
import type { LoadLunches } from './lunches-ui';
import { effectiveLayout } from '@/lib/board-layout';
import { DeployWatch } from './deploy-watch';
import { HealthLines } from './health-lines';
import { driftStyle, SleepCover, useBoardSleep, useScreenPower } from './sleep';
import type { PhotoUrl } from './picture';
import { type QueueState, Today } from './today';
import { useMinute } from './use-minute';
import { useBoardTextSize } from './use-text-size';
import { useHydrated, useOnline } from './use-online';
import { WeatherNow } from './weather';

type Link = 'connecting' | 'live' | 'offline';

/** How often an open board reports in (the database keeps one write a minute at most). */
const HEARTBEAT_MS = 5 * 60_000;
/**
 * [DEV-08] How often a board reads again with nothing heard: a quiet household's snapshot stays
 * under five minutes old, and a change Realtime missed is picked up. It also reads job health.
 */
const REFRESH_MS = 4 * 60_000;

/**
 * [DEV-05] Notify, then refetch (01 §7): the database says that a board-readable row changed (a
 * Broadcast message on the board's own private topic, WP-126), and the board reads its snapshot
 * again, straight from the database with its own session (no server round trip). It also reads
 * again whenever Realtime (re)connects or the network returns, so nothing changed while it was away
 * is missed. The database sends only to active boards and RLS guards the read, so a disconnected
 * board hears nothing and reads nothing; when it finds that out, the server takes it to the pairing
 * screen.
 */
function useLiveSnapshot(initial: BoardSnapshot, appVersion: string, store: BoardStore | null) {
  const [snapshot, setSnapshot] = useState(initial);
  const [link, setLink] = useState<Link>('connecting');
  const [jobs, setJobs] = useState<JobHealth[]>([]);
  // [NFR-01] The saved snapshot is read back before this one is saved over it.
  const [restored, setRestored] = useState(!store);
  // Changes heard, shown as data-events for e2e (a disconnected board must hear none).
  const [events, setEvents] = useState(0);
  // [CAL-05][WP-70] When the board last heard a change, and its last read began and came back (ms
  // since 1970), and how many reads failed: written on the status for e2e, so a slow change says
  // whether Realtime, the read or the screen was slow. Written straight on the element, so marking
  // them costs the board no render.
  const status = useRef<HTMLSpanElement>(null);
  const failed = useRef(0);
  // Read again on demand (a new day), through the same coalesced read.
  const refresh = useRef<() => void>(() => undefined);
  const householdId = initial.household.id;
  const deviceId = initial.device.id;

  // [NFR-01] A page from the service worker's cache carries the snapshot of its day; a later one
  // this board saved shows instead. Each snapshot read is saved for the next start.
  useEffect(() => {
    if (!store) return;
    let cancelled = false;
    void store.get('snapshot').then((saved) => {
      if (cancelled) return;
      setSnapshot((current) => laterSnapshot(current, saved));
      setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [store]);
  useEffect(() => {
    if (store && restored) void store.set('snapshot', snapshot);
  }, [store, restored, snapshot]);

  useEffect(() => {
    const db = browserClient();
    if (!db) return;
    let cancelled = false;
    const leave = () => window.location.assign('/board');

    // [CAL-05][WP-70] A read that fails or hangs is made again at once (readSoon), so a change heard
    // reaches the screen. Offline, the tries fail and what is on screen stays; the network's return
    // or Realtime's reconnect reads again.
    // [DEV-05][WP-128] Only what a change needs: a grocery table's change reads the grocery list, any
    // other the snapshot (readsFor); joining, the network back and the four-minute read, both.
    const wanted = pendingReads();
    const reload = coalesce(async () => {
      const want = wanted.take();
      if (!want.length) return;
      const withSnapshot = want.includes('snapshot');
      const withList = want.includes('groceries');
      // While a read is out, since when (0 once it is back), so e2e can time a read that never
      // returned within its wait too (D-129).
      mark(status, 'data-reading-since', Date.now());
      await readSoon(async (signal) => {
        // Marked with its return, so a follow-up read that starts at once doesn't hide how long the
        // read that drew the change took (e2e's evidence of a slow database, D-129).
        const from = Date.now();
        // [MEAL-18] The grocery list beside it (WP-104); a failed read of it keeps the last list.
        const [snap, groceries] = await Promise.all([
          withSnapshot ? db.rpc('board_snapshot').abortSignal(signal) : null,
          withList ? db.rpc('board_groceries').abortSignal(signal) : null,
        ]);
        // Unmounted: stop. Given up at the deadline: readSoon has already moved on to the next read.
        if (cancelled) return true;
        if (signal.aborted) return false;
        const list = groceries && !groceries.error ? groceries.data : null;
        if (snap) {
          if (snap.error) {
            mark(status, 'data-read-failed', ++failed.current);
            return false;
          }
          const next = readSnapshot(withGroceries(snap.data, list));
          if (next) setSnapshot((was) => (list ? next : { ...next, groceries: was.groceries }));
          else leave();
        } else if (groceries) {
          // The grocery list alone: a failed read is made again, as the snapshot's is.
          if (groceries.error) {
            mark(status, 'data-read-failed', ++failed.current);
            return false;
          }
          const read = readGroceries(list);
          if (read) setSnapshot((was) => ({ ...was, groceries: read }));
        }
        // 1 the snapshot, 2 the grocery list, 3 both: what the last read was (e2e's evidence).
        mark(status, 'data-read-what', (withSnapshot ? 1 : 0) + (withList ? 2 : 0));
        mark(status, 'data-read-from', from);
        mark(status, 'data-read-to', Date.now());
        return true;
      });
      mark(status, 'data-reading-since', 0);
    });
    const reloadAll = () => {
      wanted.add(readsFor());
      return reload();
    };
    refresh.current = () => void reloadAll();
    // [DEV-08] The jobs that keep today's list right, as this board may see them (job_run's RLS).
    const readJobs = async () => {
      const { data, error } = await db.rpc('job_health', { p_household_id: householdId });
      if (!cancelled && !error && Array.isArray(data)) setJobs(data as JobHealth[]);
    };
    void readJobs();

    // [DEV-05][WP-126] The board's own private topic (D-159): the database sends a message to it for
    // each change the board may see, and only an active board may join it. Joined with the board's
    // token, so Realtime checks this board's right to it.
    const channel = db.channel(boardTopic(deviceId), { config: { private: true } });
    void db.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      void listen(
        db,
        channel,
        data.session?.access_token ?? null,
        (table) => {
          setEvents((n) => n + 1);
          mark(status, 'data-heard-at', Date.now());
          wanted.add(readsFor(table));
          void reload();
        },
        (state) => {
          if (cancelled) return;
          if (state === 'SUBSCRIBED') {
            setLink('live');
            // Changes arrive from here on; catch up on anything changed while connecting or
            // disconnected.
            void reloadAll();
          } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
            setLink('offline');
          }
        },
      );
    });

    // The board's sign-in ended (disconnected, or its session was lost): the server decides next.
    const { data: auth } = db.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') leave();
    });
    const online = () => {
      // The socket may have survived the drop; if it did not, Realtime reconnects on its own.
      if (channel.state === 'joined') setLink('live');
      void reloadAll();
    };
    const offline = () => setLink('offline');
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    const heartbeat = setInterval(() => {
      void db.rpc('device_heartbeat', { p_app_version: appVersion });
    }, HEARTBEAT_MS);
    const again = setInterval(() => {
      void reloadAll();
      void readJobs();
    }, REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      clearInterval(again);
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
      auth.subscription.unsubscribe();
      void db.removeChannel(channel);
    };
  }, [householdId, deviceId, appVersion]);

  const again = useCallback(() => refresh.current(), []);
  return { snapshot, link, jobs, events, status, refresh: again };
}

/** [CAL-05][WP-70] Marks a stage of the board's last change on its status, for e2e. */
function mark(status: RefObject<HTMLSpanElement | null>, name: string, value: number) {
  status.current?.setAttribute(name, String(value));
}

/** How long a signed photo link lasts, and how long before its end the board asks for a new one. */
const PHOTO_LINK_S = 3600;
const PHOTO_RENEW_MS = 10 * 60_000;

/**
 * [PTS-03] Signed links to the shop's and goals' photos (a private bucket the board reads by RLS),
 * asked for together and renewed before they lapse. Offline, or before they arrive, there are none
 * and the board shows icons.
 */
function usePhotos(snapshot: BoardSnapshot): PhotoUrl {
  const paths = useMemo(
    () =>
      [
        ...new Set(
          [...snapshot.shop.map((i) => i.photo), ...snapshot.goals.map((g) => g.photo)].filter(
            (p): p is string => typeof p === 'string',
          ),
        ),
      ].sort(),
    [snapshot.shop, snapshot.goals],
  );
  const key = paths.join('|');
  const [links, setLinks] = useState<{ urls: Map<string, string>; until: number }>({
    urls: new Map(),
    until: 0,
  });
  useEffect(() => {
    const db = browserClient();
    if (!db || !key) return;
    let cancelled = false;
    const wanted = key.split('|');
    const sign = async () => {
      const { data, error } = await db.storage
        .from('rewards')
        .createSignedUrls(wanted, PHOTO_LINK_S);
      if (cancelled || error || !data) return;
      const urls = new Map<string, string>();
      for (const s of data) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
      setLinks({ urls, until: Date.now() + PHOTO_LINK_S * 1000 });
    };
    void sign();
    const renew = setInterval(() => void sign(), PHOTO_LINK_S * 1000 - PHOTO_RENEW_MS);
    return () => {
      cancelled = true;
      clearInterval(renew);
    };
  }, [key]);
  return useCallback(
    (path: string) => (links.until > Date.now() ? (links.urls.get(path) ?? null) : null),
    [links],
  );
}

/**
 * [CAL-04] A range of the board's calendar beyond its snapshot's window (WP-23), as this board may
 * see it (RLS); null offline or on an error, so the screen shows what the snapshot has.
 */
async function loadCalendar(from: string, to: string): Promise<BoardCalendar | null> {
  const db = browserClient();
  if (!db) return null;
  const { data, error } = await db.rpc('board_calendar', { p_from: from, p_to: to });
  return error ? null : readCalendar(data);
}

/**
 * [MEAL-26] The recipes of the meals planned from one date to another (board_recipes, WP-105), as
 * this board may see them; null offline or on an error.
 */
async function loadRecipes(from: string, to: string): Promise<BoardRecipe[] | null> {
  const db = browserClient();
  if (!db) return null;
  const { data, error } = await db.rpc('board_recipes', { p_from: from, p_to: to });
  return error ? null : readRecipes(data);
}

/** [MEAL-26] Short-lived links to a recipe's photos and PDFs in the household's storage. */
async function signRecipes(paths: string[]): Promise<Record<string, string>> {
  const db = browserClient();
  if (!db || paths.length === 0) return {};
  const { data } = await db.storage.from('recipes').createSignedUrls(paths, 3600);
  return Object.fromEntries(
    (data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl]] : [])),
  );
}

/**
 * [MEAL-09] Each child's lunches for the seven days from a date (lunch_week, WP-49), as this board
 * may see them; null offline or on an error.
 */
function lunchLoader(householdId: string): LoadLunches {
  return async (from) => {
    const db = browserClient();
    if (!db) return null;
    const { data, error } = await db.rpc('lunch_week', { p_household: householdId, p_from: from });
    if (error || !Array.isArray(data)) return null;
    try {
      return lunchFromDb(data as Parameters<typeof lunchFromDb>[0]);
    } catch {
      return null;
    }
  };
}

function LiveStatus({
  link,
  events,
  status,
}: {
  link: Link;
  events: number;
  status: RefObject<HTMLSpanElement | null>;
}) {
  // data-heard-at, data-read-from, data-read-to, data-reading-since and data-read-failed are written by
  // mark().
  return (
    <span ref={status} className="fw-live" role="status" data-link={link} data-events={events}>
      <Icon name={link === 'offline' ? 'wifi-off' : 'wifi'} size={28} />
      {link === 'live' ? 'Live' : link === 'offline' ? 'Reconnecting…' : 'Connecting…'}
    </span>
  );
}

/** [DEV-05][BRD-01] The board: household, date and time, connection, and the family's Today. */
export function Board({ initial, appVersion }: { initial: BoardSnapshot; appVersion: string }) {
  // [DEV-06][NFR-01] This board's IndexedDB: its outbox and last snapshot (none on the server).
  const [store] = useState(() =>
    typeof window === 'undefined' ? null : openBoardStore(initial.device.id),
  );
  const { snapshot, link, jobs, events, status, refresh } = useLiveSnapshot(
    initial,
    appVersion,
    store,
  );
  const photoUrl = usePhotos(snapshot);
  const loadLunches = useMemo(() => lunchLoader(initial.household.id), [initial.household.id]);
  const [queue, setQueue] = useState<QueueState>({ pending: 0, waiting: false });
  const online = useOnline();
  const hydrated = useHydrated();
  const now = useMinute();
  useBoardTextSize(snapshot.device.textSize);
  const health = boardHealth({
    fetchedAt: snapshot.fetchedAt,
    now,
    offline: !online || queue.waiting,
    jobs,
  });
  const { household, device } = snapshot;
  const tz = household.timezone;
  // [DEV-07] Asleep at its set times or when untouched (WP-34); on a Pi the screen goes off too.
  const sleeping = useBoardSleep(device.sleep, tz, snapshot.schoolDays);
  const { asleep } = sleeping;
  useScreenPower(asleep);
  // A new day in the household: read today's items (nothing changed in the database to say so).
  // Checked each minute, so a read that reached the server a moment before its midnight tries again.
  const localDay = isoDay(tz, now);
  useEffect(() => {
    if (localDay !== snapshot.today) refresh();
  }, [now, localDay, snapshot.today, refresh]);

  return (
    <>
      <main
        className="fw-board fw-board--drift"
        data-fetched-at={snapshot.fetchedAt}
        data-asleep={asleep ? 'true' : 'false'}
        style={hydrated ? driftStyle(now) : undefined}
      >
        <DeployWatch version={appVersion} />
        <BoardThemeController timeZone={tz} override={device.theme} />
        <header className="fw-board__bar">
          <div className="fw-board__title">
            <h1>{household.name}</h1>
            <p className="fw-board__date" suppressHydrationWarning>
              {day(now, tz)}
              {/* Which board this is, beside the date (D-74). */}
              <span className="fw-board__device"> · {device.name}</span>
            </p>
          </div>
          <div className="fw-board__status">
            <div className="fw-board__now">
              {/* [BRD-04] The weather beside the clock (WP-45), unless the layout turns it off. */}
              {hydrated &&
              effectiveLayout(snapshot.layout.household, snapshot.layout.board).weather ? (
                <WeatherNow weather={snapshot.weather} today={localDay} />
              ) : null}
              <time
                className="fw-board__clock"
                dateTime={now.toISOString()}
                suppressHydrationWarning
              >
                {time(now, tz)}
              </time>
            </div>
            <LiveStatus link={link} events={events} status={status} />
            {hydrated ? <HealthLines offline={health.offline} stale={health.stale} /> : null}
          </div>
        </header>
        <Today
          snapshot={snapshot}
          now={now}
          post={postCompletions}
          store={store}
          onQueue={setQueue}
          pinWish={postWish}
          ask={postAsk}
          cancelAsk={postCancelAsk}
          refresh={refresh}
          markCelebrated={postCelebrated}
          photoUrl={photoUrl}
          loadCalendar={loadCalendar}
          loadRecipes={loadRecipes}
          signRecipes={signRecipes}
          loadLunches={loadLunches}
          askLunch={postLunch}
          seenLunch={postLunchSeen}
          postGroceries={postGroceries}
        />
      </main>
      <SleepCover sleeping={sleeping} name={device.name} />
    </>
  );
}
