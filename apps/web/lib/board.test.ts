import { describe, expect, it, vi } from 'vitest';
import {
  BOARD_EVENT,
  boardTopic,
  coalesce,
  GROCERY_TABLES,
  listen,
  pendingReads,
  READ_DEADLINE_MS,
  readsFor,
  readSoon,
  tableOf,
  untilNextMinute,
} from './live';
import { readSnapshot } from './snapshot';

const RAW = {
  v: 1,
  fetched_at: '2026-10-09T14:02:03.123+00:00',
  today: '2026-10-09',
  range: { from: '2026-10-08', to: '2026-10-23' },
  household: {
    id: 'h1',
    name: 'Demo family',
    timezone: 'America/Chicago',
    week_start: 0,
    undo_window_seconds: 120,
  },
  device: { id: 'd1', name: 'Kitchen', theme: 'auto' },
  // [BRD-05] The household's layout (seven days, Goals first) and no layout of this board's own.
  layout: {
    household: { calendar: '7', cards: [{ id: 'goals', show: true }], weather: false },
    board: null,
  },
  // [BRD-04] The weather at the household's place (WP-45).
  weather: {
    temperature: 54.3,
    high: 61.2,
    low: 48,
    code: 2,
    day: true,
    unit: 'fahrenheit',
    for_date: '2026-10-11',
    read_at: '2026-10-11T14:09:00Z',
  },
  // [MEAL-06] The week's meals (WP-28): tonight's dinner, and Maya buys lunch today.
  meals: {
    week_from: '2026-10-11',
    entries: [
      {
        id: 'e1',
        date: '2026-10-11',
        slot: 'dinner',
        member_id: null,
        member_ids: [],
        name: 'Tacos',
        icon: null,
        notes: null,
      },
    ],
    lunch: [
      {
        member_id: 'm1',
        usual: { mon: 'buy' },
        days: [{ date: '2026-10-11', day_type: 'school_day', mode: 'buy', changed: false }],
      },
    ],
  },
  members: [
    {
      id: 'm1',
      display_name: 'Maya',
      role: 'child',
      avatar_key: 'owl',
      color: 'member-1',
      earns_rewards: true,
      points: {
        balance: 35,
        recent: [
          { id: 'p2', type: 'earn', amount: 5, at: '2026-10-09T13:00:00Z', label: 'Make bed' },
          { id: 'p1', type: 'earn', amount: 7, at: '2026-10-08T13:00:00Z', label: null },
        ],
      },
      wish: { item_id: 'r1', title: 'Movie night', icon: 'ticket', cost: 100 },
    },
    {
      id: 'm2',
      display_name: 'Alex',
      role: 'adult',
      avatar_key: null,
      color: 'member-3',
      earns_rewards: false,
      points: null,
      wish: null,
    },
  ],
  shop: [
    { id: 'r1', title: 'Movie night', icon: 'ticket', cost: 100 },
    { id: 'r2', title: 'Ice cream trip', icon: 'snack', cost: 40 },
  ],
  occurrences: [
    {
      id: 'o1',
      chore_id: 'c1',
      title: 'Make bed',
      icon: 'chore-bed',
      kind: 'chore',
      due_date: '2026-10-09',
      due_time: '07:30',
      member_id: 'm1',
      assignees: ['m1'],
      status: 'completed',
      done_by: ['m1'],
      rewarded: ['m1'],
      points: 5,
      requires_approval: false,
      checked_at: '2026-10-09T12:31:00Z',
    },
  ],
};

describe('board snapshot', () => {
  it('[DEV-05] reads what board_snapshot returns', () => {
    expect(readSnapshot(RAW)).toEqual({
      v: 1,
      fetchedAt: '2026-10-09T14:02:03.123+00:00',
      today: '2026-10-09',
      range: { from: '2026-10-08', to: '2026-10-23' },
      household: {
        id: 'h1',
        name: 'Demo family',
        timezone: 'America/Chicago',
        weekStart: 0,
        undoWindowSeconds: 120,
      },
      device: {
        id: 'd1',
        name: 'Kitchen',
        theme: 'auto',
        textSize: 'standard',
        sleep: { missed: 'always', schedule: null, idleMinutes: null },
      },
      schoolDays: null,
      layout: {
        household: {
          calendar: '7',
          cards: [
            { id: 'goals', show: true },
            { id: 'meals', show: true },
            { id: 'waiting', show: true },
            { id: 'coming', show: true },
          ],
          weather: false,
        },
        board: null,
      },
      weather: {
        temperature: 54.3,
        high: 61.2,
        low: 48,
        code: 2,
        day: true,
        unit: 'fahrenheit',
        forDate: '2026-10-11',
        readAt: '2026-10-11T14:09:00Z',
      },
      meals: {
        weekFrom: '2026-10-11',
        entries: [
          {
            id: 'e1',
            date: '2026-10-11',
            slot: 'dinner',
            memberIds: [],
            name: 'Tacos',
            icon: null,
            notes: null,
          },
        ],
        lunch: [
          {
            memberId: 'm1',
            usual: { mon: 'buy' },
            menuSourceId: null,
            menuName: null,
            days: [
              {
                date: '2026-10-11',
                dayType: 'school_day',
                mode: 'buy',
                changed: false,
                menu: null,
              },
            ],
          },
        ],
      },
      // A snapshot read without board_groceries() beside it (WP-104) has none.
      groceries: null,
      paybacks: [],
      members: [
        {
          id: 'm1',
          displayName: 'Maya',
          role: 'child',
          avatarKey: 'owl',
          color: 'member-1',
          earnsRewards: true,
          points: {
            balance: 35,
            recent: [
              { id: 'p2', type: 'earn', amount: 5, at: '2026-10-09T13:00:00Z', label: 'Make bed' },
              { id: 'p1', type: 'earn', amount: 7, at: '2026-10-08T13:00:00Z', label: null },
            ],
          },
          streak: null,
          wish: { id: 'r1', title: 'Movie night', icon: 'ticket', cost: 100 },
          // A snapshot from before WP-20: all of the balance can be spent, nothing asked for.
          available: 35,
          requests: [],
          limited: [],
          // [PTS-09] A snapshot from before WP-120 says nothing owed: penalties read as off.
          owes: null,
        },
        {
          id: 'm2',
          displayName: 'Alex',
          role: 'adult',
          avatarKey: null,
          color: 'member-3',
          earnsRewards: false,
          points: null,
          streak: null,
          wish: null,
          available: null,
          requests: [],
          limited: [],
          owes: null,
        },
      ],
      shop: [
        { id: 'r1', title: 'Movie night', icon: 'ticket', cost: 100 },
        { id: 'r2', title: 'Ice cream trip', icon: 'snack', cost: 40 },
      ],
      goals: [],
      // A snapshot from before WP-23 has no calendar.
      calendar: null,
      occurrences: [
        {
          id: 'o1',
          choreId: 'c1',
          title: 'Make bed',
          icon: 'chore-bed',
          kind: 'chore',
          dueDate: '2026-10-09',
          dueTime: '07:30',
          memberId: 'm1',
          assignees: ['m1'],
          status: 'completed',
          doneBy: ['m1'],
          rewarded: ['m1'],
          points: 5,
          requiresApproval: false,
          checkedAt: '2026-10-09T12:31:00Z',
          description: null,
        },
      ],
    });
  });

  it('[BRD-01] refuses an item in a status it does not know; an older snapshot has no items', () => {
    const odd = { ...RAW, occurrences: [{ ...RAW.occurrences[0], status: 'lost' }] };
    expect(() => readSnapshot(odd)).toThrow('unknown occurrence');
    expect(readSnapshot({ ...RAW, occurrences: undefined })?.occurrences).toEqual([]);
  });

  it("[PTS-02] reads each rewarded member's points; refuses an entry it does not know", () => {
    const maya = RAW.members[0]!;
    const withEntry = (entry: unknown) => ({
      ...RAW,
      members: [{ ...maya, points: { balance: 1, recent: [entry] } }],
    });
    expect(() => readSnapshot(withEntry({ ...maya.points!.recent[0], type: 'gift' }))).toThrow(
      'unknown points entry',
    );
    expect(() =>
      readSnapshot({ ...RAW, members: [{ ...maya, points: { balance: '35', recent: [] } }] }),
    ).toThrow('points are not a balance');
    // A snapshot from before points (an older database) reads as no points.
    expect(
      readSnapshot({ ...RAW, members: [{ ...maya, points: undefined }] })?.members[0]?.points,
    ).toBeNull();
  });

  it('[DEV-02] no snapshot means the board is not active', () => {
    expect(readSnapshot(null)).toBeNull();
    expect(readSnapshot(undefined)).toBeNull();
  });

  it('[DEV-05] keeps a held theme and treats anything else as automatic', () => {
    const held = { ...RAW, device: { ...RAW.device, theme: 'evening' } };
    expect(readSnapshot(held)?.device.theme).toBe('evening');
    const odd = { ...RAW, device: { ...RAW.device, theme: 'dusk' } };
    expect(readSnapshot(odd)?.device.theme).toBe('auto');
  });

  it("[BRD-08] keeps a board's text size; one from before WP-47, or one it does not know, is Standard", () => {
    expect(
      readSnapshot({ ...RAW, device: { ...RAW.device, text_size: 'larger' } })?.device.textSize,
    ).toBe('larger');
    expect(readSnapshot(RAW)?.device.textSize).toBe('standard');
    expect(
      readSnapshot({ ...RAW, device: { ...RAW.device, text_size: 'huge' } })?.device.textSize,
    ).toBe('standard');
  });

  it('[DEV-05] refuses a shape this build does not know, rather than drawing half a board', () => {
    expect(() => readSnapshot({ ...RAW, v: 2 })).toThrow('unknown shape');
    expect(() => readSnapshot({ ...RAW, members: undefined })).toThrow('missing part');
    expect(() => readSnapshot({ ...RAW, household: { ...RAW.household, name: 7 } })).toThrow(
      'name is not text',
    );
    expect(() => readSnapshot({ ...RAW, members: [null] })).toThrow('member');
  });

  it('[RWD-05] reads a member’s run as of the last closed day (WP-17); an unknown kind is no run', () => {
    const member = (streak: unknown) =>
      readSnapshot({
        ...RAW,
        members: [{ ...(RAW.members as Record<string, unknown>[])[0], streak }],
      })!.members[0]!.streak;
    expect(member({ kind: 'good', length: 4, best: 9 })).toEqual({
      kind: 'good',
      length: 4,
      best: 9,
    });
    expect(member({ kind: null, length: 0, best: 0 })).toEqual({ kind: null, length: 0, best: 0 });
    expect(member({ kind: 'great', length: 'x' })).toEqual({ kind: null, length: 0, best: 0 });
    expect(member(null)).toBeNull();
  });
});

describe('wishes in the snapshot', () => {
  it('[PTS-06] reads the shop and each child’s wish (WP-30); an older snapshot has neither', () => {
    const old = readSnapshot({
      ...RAW,
      shop: undefined,
      members: (RAW.members as Record<string, unknown>[]).map((m) => ({ ...m, wish: undefined })),
    })!;
    expect(old.shop).toEqual([]);
    expect(old.members.map((m) => m.wish)).toEqual([null, null]);
    // Something that isn't a reward (no id, or no title) is left out of the shop, and is no wish.
    const odd = readSnapshot({ ...RAW, shop: [null, { title: 'No id' }, RAW.shop[1]] })!;
    expect(odd.shop.map((i) => i.id)).toEqual(['r2']);
    const bare = readSnapshot({
      ...RAW,
      members: [{ ...(RAW.members as Record<string, unknown>[])[0], wish: { item_id: 'r9' } }],
    })!;
    expect(bare.members[0]!.wish).toBeNull();
    const plain = readSnapshot({
      ...RAW,
      members: [
        {
          ...(RAW.members as Record<string, unknown>[])[0],
          wish: { item_id: 'r9', title: 'Kite' },
        },
      ],
    })!;
    expect(plain.members[0]!.wish).toEqual({ id: 'r9', title: 'Kite', icon: 'gift', cost: 0 });
  });
});

describe('the shop, requests and goals (WP-20)', () => {
  const maya = (RAW.members as Record<string, unknown>[])[0]!;
  const read = (member: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    readSnapshot({ ...RAW, members: [{ ...maya, ...member }], ...extra })!;

  it('[PTS-04] reads what a child can spend, their requests and their weekly limits', () => {
    const s = read({
      available: 5,
      requests: [
        {
          id: 'q1',
          item_id: 'r1',
          title: 'Movie night',
          icon: 'ticket',
          cost: 30,
          status: 'requested',
          at: '2026-10-09T13:00:00Z',
        },
        { id: 'q2', item_id: 'r2', title: 'Kite', cost: 5, status: 'lost', at: 'x' },
      ],
      limited: ['r2', 7],
    });
    expect(s.members[0]).toMatchObject({
      available: 5,
      requests: [
        {
          id: 'q1',
          itemId: 'r1',
          title: 'Movie night',
          icon: 'ticket',
          cost: 30,
          status: 'requested',
          at: '2026-10-09T13:00:00Z',
        },
      ],
      limited: ['r2'],
    });
  });

  it('[PTS-03] reads how many of a reward are left and its photo; a wish has neither', () => {
    const s = read(
      {},
      {
        shop: [
          {
            id: 'r1',
            title: 'Movie night',
            icon: 'ticket',
            cost: 100,
            photo: 'h/r1/a.jpg',
            left: 2,
          },
          { id: 'r2', title: 'Kite', icon: 'star', cost: 15, photo: null, left: null },
        ],
      },
    );
    expect(s.shop).toEqual([
      { id: 'r1', title: 'Movie night', icon: 'ticket', cost: 100, photo: 'h/r1/a.jpg', left: 2 },
      { id: 'r2', title: 'Kite', icon: 'star', cost: 15, photo: null, left: null },
    ]);
    expect(s.members[0]!.wish).toEqual({
      id: 'r1',
      title: 'Movie night',
      icon: 'ticket',
      cost: 100,
    });
  });

  it('[RWD-15-k] reads a repeating goal’s week going now and its last weeks', () => {
    const s = read(
      {},
      {
        goals: [
          {
            id: 'g1',
            member_id: 'm1',
            title: 'Homework home',
            status: 'active',
            repeat: 'week',
            pays: 10,
            period: {
              start: '2026-10-12',
              end: '2026-10-18',
              outcome: 'open',
              next_start: '2026-10-19',
              days_due: 4,
              days_done: 3,
              days_missed: 0,
              misses_allowed: 0,
              days: [
                { date: '2026-10-15', mark: 'today' },
                { date: '2026-10-16', mark: 'none', day_type: 'no_school' },
                { date: '2026-10-17', mark: 'sleeping' },
              ],
            },
            history: [
              { start: '2026-10-05', end: '2026-10-11', outcome: 'won' },
              { start: 'soon', end: '2026-10-11', outcome: 'won' },
              { start: '2026-10-12', end: '2026-10-18', outcome: 'open' },
            ],
            rules: [{ id: 'r1', type: 'DAYS_DUE', target: 4, current: 3, pct: 75, met: false }],
          },
          { id: 'g2', title: 'Odd', status: 'active', repeat: 'year', period: { start: 'x' } },
        ],
      },
    );
    expect(s.goals[0]).toMatchObject({
      repeat: 'week',
      pays: 10,
      period: {
        start: '2026-10-12',
        outcome: 'open',
        nextStart: '2026-10-19',
        daysDue: 4,
        daysDone: 3,
        missesAllowed: 0,
        // A day it can't draw is left out.
        days: [
          { date: '2026-10-15', mark: 'today', dayType: null },
          { date: '2026-10-16', mark: 'none', dayType: 'no_school' },
        ],
      },
      history: [
        { start: '2026-10-05', end: '2026-10-11', outcome: 'won' },
        { start: '2026-10-12', end: '2026-10-18', outcome: 'open' },
      ],
      rules: [{ type: 'DAYS_DUE', target: 4, current: 3 }],
    });
    // An unknown repeat is read as none, and a period it can't read as none.
    expect(s.goals[1]).toMatchObject({ repeat: 'none', period: null, history: [], pays: null });
  });

  it('[RWD-07] reads the goals in play with each rule; leaves out what it cannot draw', () => {
    const s = read(
      {},
      {
        goals: [
          {
            id: 'g1',
            member_id: 'm1',
            title: 'Zoo trip',
            icon: 'star',
            photo: null,
            status: 'achieved',
            n: 2,
            achieved_at: '2026-10-09T13:00:00Z',
            celebrate: true,
            end_date: '2026-10-20',
            logic: 'any',
            pct: 100,
            rules: [
              {
                id: 'r1',
                type: 'STREAK',
                target: 5,
                current: 5,
                pct: 100,
                met: true,
                streak: 5,
                best: 5,
              },
              { id: 'r2', type: 'MAGIC', target: 1 },
            ],
          },
          { id: 'g2', member_id: null, title: 'Old', icon: 'star', status: 'redeemed', rules: [] },
          { id: 'g3', member_id: null, title: 'Pizza night', status: 'active', logic: 'all' },
        ],
      },
    );
    expect(s.goals).toEqual([
      {
        id: 'g1',
        memberId: 'm1',
        title: 'Zoo trip',
        icon: 'star',
        photo: null,
        status: 'achieved',
        n: 2,
        achievedAt: '2026-10-09T13:00:00Z',
        celebrate: true,
        endDate: '2026-10-20',
        logic: 'any',
        pct: 100,
        repeat: 'none',
        period: null,
        history: [],
        pays: null,
        steps: [],
        step: null,
        stepBest: null,
        eachChild: false,
        children: null,
        rules: [
          {
            id: 'r1',
            type: 'STREAK',
            target: 5,
            current: 5,
            pct: 100,
            met: true,
            streak: 5,
            best: 5,
            weight: null,
            onTime: null,
            inARow: null,
            source: null,
          },
        ],
      },
      {
        id: 'g3',
        memberId: null,
        title: 'Pizza night',
        icon: 'trophy',
        photo: null,
        status: 'active',
        n: 0,
        achievedAt: null,
        celebrate: false,
        endDate: null,
        logic: 'all',
        pct: 0,
        repeat: 'none',
        period: null,
        history: [],
        pays: null,
        steps: [],
        step: null,
        stepBest: null,
        eachChild: false,
        children: null,
        rules: [],
      },
    ]);
  });
});

describe('notify, then refetch', () => {
  it('[DEV-05-h] the board joins its own private topic with its token and reads again on each change', async () => {
    const calls: string[] = [];
    let onChange: ((message: { payload?: unknown }) => void) | undefined;
    let onStatus: ((state: string) => void) | undefined;
    const channel = {
      on(
        type: 'broadcast',
        filter: { event: string },
        callback: (message: { payload?: unknown }) => void,
      ) {
        calls.push(`on ${type} ${filter.event}`);
        onChange = callback;
        return channel;
      },
      subscribe(callback: (state: string) => void) {
        calls.push('subscribe');
        onStatus = callback;
      },
    };
    const db = {
      channel: (topic: string, options: { config: { private: true } }) => {
        calls.push(`channel ${topic} ${JSON.stringify(options)}`);
        return channel;
      },
      realtime: {
        setAuth: async (token?: string | null) => {
          calls.push(`setAuth ${token}`);
        },
      },
    };
    const heard: string[] = [];
    const ch = db.channel(boardTopic('d1'), { config: { private: true } });
    await listen(
      db,
      ch,
      'the-board-token',
      (table) => heard.push(`change ${table}`),
      (state) => heard.push(state),
    );
    // Its own topic, private, the token set before it joins, and only the database's change event.
    expect(calls).toEqual([
      'channel board:d1 {"config":{"private":true}}',
      'setAuth the-board-token',
      `on broadcast ${BOARD_EVENT}`,
      'subscribe',
    ]);
    expect(BOARD_EVENT).toBe('change');
    onStatus!('SUBSCRIBED');
    // [DEV-05-j] Each change with the table its message names (null when it names none).
    onChange!({ payload: { table: 'chore_occurrence' } });
    onChange!({ payload: { table: 'grocery_item' } });
    onChange!({ payload: {} });
    onChange!({});
    expect(heard).toEqual([
      'SUBSCRIBED',
      'change chore_occurrence',
      'change grocery_item',
      'change null',
      'change null',
    ]);
  });

  it('[DEV-05-j] a change reads only what its table feeds: a grocery table the list, household both, any other the snapshot', () => {
    // The same six 710_board_reads.test.sql checks board_groceries() reads (DEV-05-j).
    expect([...GROCERY_TABLES].sort()).toEqual([
      'grocery_ask',
      'grocery_brand',
      'grocery_category',
      'grocery_item',
      'grocery_item_reason',
      'grocery_store',
    ]);
    for (const t of GROCERY_TABLES) expect(readsFor(t)).toEqual(['groceries']);
    expect(readsFor('household')).toEqual(['snapshot', 'groceries']);
    for (const t of ['chore_occurrence', 'device', 'device_calendar', 'member', 'weather_reading'])
      expect(readsFor(t)).toEqual(['snapshot']);
    // No table (joining, the network back, the four-minute read, an older database): both.
    expect(readsFor()).toEqual(['snapshot', 'groceries']);
    expect(readsFor(null)).toEqual(['snapshot', 'groceries']);
    expect(tableOf({ payload: { table: 'meal' } })).toBe('meal');
    expect(tableOf({ payload: { table: 3 } })).toBeNull();
    expect(tableOf({ payload: 'meal' })).toBeNull();
    expect(tableOf(undefined)).toBeNull();
  });

  it('[DEV-05-j] reads asked for while one is out are taken together by the next, once', () => {
    const wanted = pendingReads();
    expect(wanted.take()).toEqual([]);
    wanted.add(readsFor('grocery_ask'));
    expect(wanted.take()).toEqual(['groceries']);
    expect(wanted.take()).toEqual([]);
    wanted.add(readsFor('grocery_item'));
    wanted.add(readsFor('chore_occurrence'));
    wanted.add(readsFor('grocery_store'));
    expect(wanted.take()).toEqual(['snapshot', 'groceries']);
    expect(wanted.take()).toEqual([]);
  });

  function deferred() {
    let resolve!: () => void;
    const promise = new Promise<void>((r) => (resolve = r));
    return { promise, resolve };
  }

  it('[DEV-05] a burst of changes costs at most two reads, the last after the last change', async () => {
    const reads: ReturnType<typeof deferred>[] = [];
    const run = coalesce(() => {
      const d = deferred();
      reads.push(d);
      return d.promise;
    });
    const first = run();
    run();
    run();
    run();
    expect(reads).toHaveLength(1);
    reads[0]!.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(reads).toHaveLength(2);
    reads[1]!.resolve();
    await first;
    expect(reads).toHaveLength(2);

    // Idle again: the next change reads at once.
    void run();
    expect(reads).toHaveLength(3);
    reads[2]!.resolve();
  });

  it('[DEV-05] a read that fails does not stop the next one', async () => {
    let calls = 0;
    const run = coalesce(async () => {
      calls += 1;
      if (calls === 1) throw new Error('network');
    });
    await run();
    await run();
    expect(calls).toBe(2);
  });

  it('[CAL-05][WP-70] a read that fails after a change is made again at once, not dropped', async () => {
    const outcomes = [false, true];
    let reads = 0;
    expect(await readSoon(async () => outcomes[reads++]!)).toBe(true);
    expect(reads).toBe(2);
    // One that throws counts as failed too.
    let thrown = 0;
    expect(
      await readSoon(async () => {
        if (thrown++ === 0) throw new Error('network');
        return true;
      }),
    ).toBe(true);
    expect(thrown).toBe(2);
  });

  it('[DEV-05-i][CAL-05] a read still out gets no other beside it; lost at its deadline, it is aborted and made again', async () => {
    vi.useFakeTimers();
    try {
      const signals: AbortSignal[] = [];
      const done = readSoon(
        (signal) => {
          signals.push(signal);
          // The first never comes back (lost); the second does.
          return signals.length === 1 ? new Promise<boolean>(() => {}) : Promise.resolve(true);
        },
        { deadlineMs: 10_000 },
      );
      await vi.advanceTimersByTimeAsync(9_999);
      expect(signals).toHaveLength(1);
      expect(signals[0]!.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      // Given up before the next starts, so the two never run together.
      expect(signals[0]!.aborted).toBe(true);
      expect(signals).toHaveLength(2);
      expect(await done).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('[DEV-05-i][CAL-05] a slow read is not given up while the database may still answer it', async () => {
    vi.useFakeTimers();
    try {
      let reads = 0;
      const done = readSoon(() => {
        reads += 1;
        // 9 s: past WP-70's 4 s, within the database's 8 s timeout and the network's 2 s.
        return new Promise<boolean>((r) => setTimeout(() => r(true), 9_000));
      });
      await vi.advanceTimersByTimeAsync(9_000);
      expect(await done).toBe(true);
      expect(reads).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("[DEV-05-i] the deadline is the database's 8 s statement timeout for a board, and 2 s more", () => {
    expect(READ_DEADLINE_MS).toBe(8_000 + 2_000);
  });

  it('[DEV-05-i][CAL-05] reads that never come back give up after three, one at a time', async () => {
    vi.useFakeTimers();
    try {
      const signals: AbortSignal[] = [];
      let result: boolean | undefined;
      let most = 0;
      void readSoon(
        (signal) => {
          signals.push(signal);
          most = Math.max(most, signals.filter((x) => !x.aborted).length);
          return new Promise<boolean>(() => {});
        },
        { deadlineMs: 10_000 },
      ).then((ok) => (result = ok));
      await vi.advanceTimersByTimeAsync(29_999);
      expect(result).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      expect(result).toBe(false);
      expect(signals).toHaveLength(3);
      expect(signals.every((x) => x.aborted)).toBe(true);
      // Never two out at once.
      expect(most).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('[CAL-05][WP-70] offline, the tries stop: three reads, then the board waits', async () => {
    let reads = 0;
    expect(
      await readSoon(async () => {
        reads++;
        return false;
      }),
    ).toBe(false);
    expect(reads).toBe(3);
  });

  it('ticks on the minute', () => {
    expect(untilNextMinute(new Date(2026, 9, 9, 7, 42, 0, 0))).toBe(60_000);
    expect(untilNextMinute(new Date(2026, 9, 9, 7, 42, 59, 500))).toBe(500);
  });
});

describe('penalties (WP-120)', () => {
  const maya = (RAW.members as Record<string, unknown>[])[0]!;
  const read = (member: Record<string, unknown>) =>
    readSnapshot({ ...RAW, members: [{ ...maya, ...member }] })!;

  it('[PTS-09-h] reads a penalty in the points list and what someone owes, in cents', () => {
    const s = read({
      points: {
        balance: -10,
        recent: [
          {
            id: 'l1',
            type: 'penalty',
            amount: -10,
            at: '2026-11-19T23:40:00Z',
            label: 'Rude to a sibling',
          },
        ],
      },
      owes: [{ id: 'p1', reason: 'Left bike in the driveway', owed: 100 }],
    });
    expect(s.members[0]!.points!.recent[0]).toMatchObject({
      type: 'penalty',
      label: 'Rude to a sibling',
    });
    expect(s.members[0]!.owes).toEqual([
      { id: 'p1', reason: 'Left bike in the driveway', owed: 100 },
    ]);
    expect(read({ owes: null }).members[0]!.owes).toBeNull();
  });

  it("[PTS-10-h] reads a rule's misses as one line of what someone owes, with the days still owed", () => {
    const s = read({
      owes: [
        { id: 'p1', reason: 'Left bike in the driveway', owed: 100 },
        {
          id: 'r1',
          reason: 'Folder home',
          owed: 200,
          rule: true,
          missed: ['2026-11-17', '2026-11-18'],
        },
      ],
    });
    expect(s.members[0]!.owes).toEqual([
      { id: 'p1', reason: 'Left bike in the driveway', owed: 100 },
      {
        id: 'r1',
        reason: 'Folder home',
        owed: 200,
        rule: true,
        missed: ['2026-11-17', '2026-11-18'],
      },
    ]);
  });
});

describe('penalty paybacks (WP-122)', () => {
  it("[PTS-11-h] reads each rule's payback per person, and none from a snapshot before WP-122", () => {
    const s = readSnapshot({
      ...RAW,
      paybacks: [
        {
          rule_id: 'r1',
          rule: 'Folder home',
          member_id: 'm1',
          unit: 'money',
          amount: 100,
          owed: 200,
          goal_id: 'g1',
          goal: 'Folder home every school day',
          repeat: 'week',
        },
      ],
    })!;
    expect(s.paybacks).toEqual([
      {
        ruleId: 'r1',
        rule: 'Folder home',
        memberId: 'm1',
        unit: 'money',
        amount: 100,
        owed: 200,
        goalId: 'g1',
        goal: 'Folder home every school day',
        repeat: 'week',
      },
    ]);
    expect(readSnapshot({ ...RAW })!.paybacks).toEqual([]);
  });

  it('[PTS-11-i] reads a payback in the points list as its own type', () => {
    const maya = (RAW.members as Record<string, unknown>[])[0]!;
    const s = readSnapshot({
      ...RAW,
      members: [
        {
          ...maya,
          points: {
            balance: 5,
            recent: [
              {
                id: 'l1',
                type: 'penalty_payback',
                amount: 5,
                at: '2026-11-22T05:00:00Z',
                label: 'Week won: Bed by 8 all week',
              },
            ],
          },
        },
      ],
    })!;
    expect(s.members[0]!.points!.recent[0]).toMatchObject({ type: 'penalty_payback', amount: 5 });
  });
});
