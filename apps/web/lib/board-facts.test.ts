import { describe, expect, it } from 'vitest';
import { boardFacts, idleWords, seenWords, sleepRows, themeWords } from './board-facts';
import { readBoardSleep } from './board-sleep';
import { localInstant } from './board-sleep';

// [DEV-03][DEV-05][DEV-07][DEV-09][D-118][D-170] A board's row on Boards and its page's line (WP-91,
// WP-137): awake or asleep, when it was last seen, and Home's not-seen warning; and its page's rows. Kitchen as in the mockup (D-116): school nights 9:30 pm to
// 6:30 am, weekends 10:30 pm to 7:30 am. October 2030 in New York, no school year (every weekday a
// school day): Thursday the 17th.
const TZ = 'America/New_York';
const at = (date: string, h: number, m = 0) => localInstant(TZ, date, h * 60 + m);
const iso = (ms: number) => new Date(ms).toISOString();
const KITCHEN_SLEEP = {
  missed: 'awake',
  schedule: {
    school: { sleep: '21:30', wake: '06:30' },
    weekend: { sleep: '22:30', wake: '07:30' },
  },
  idle_minutes: 15,
};

describe('a board’s line', () => {
  it('[DEV-07][DEV-09][D-118] awake, with its next sleep, seen a minute ago, and the household’s layout', () => {
    const now = at('2030-10-17', 7, 42);
    expect(
      boardFacts(
        { lastSeenAt: iso(now - 60_000), config: { sleep: KITCHEN_SLEEP } },
        now,
        TZ,
        null,
      ),
    ).toEqual({
      line: 'Awake · sleeps at 9:30 pm · seen 1 min ago',
      warning: null,
    });
  });

  it('[DEV-07][DEV-09] asleep, with its wake time; its theme, text size and layout are not on its line', () => {
    const now = at('2030-10-17', 23, 5);
    const facts = boardFacts(
      {
        lastSeenAt: iso(now - 7 * 3_600_000),
        config: {
          sleep: KITCHEN_SLEEP,
          theme: 'day',
          text_size: 'larger',
          layout: { calendar: '7', cards: [] },
        },
      },
      now,
      TZ,
      null,
    );
    // Thursday night is a school night (Friday is a school day): it wakes at 6:30.
    expect(facts.line).toBe('Asleep · wakes at 6:30 am · seen 7 h ago');
    expect(facts.warning).toBeNull();
  });

  it('[DEV-07] no set times; never seen', () => {
    const now = at('2030-10-17', 12);
    expect(
      boardFacts(
        { lastSeenAt: null, config: { theme: 'evening', text_size: 'largest' } },
        now,
        TZ,
        null,
      ),
    ).toEqual({
      line: 'Awake · no set times · not seen yet',
      warning: null,
    });
  });

  it('[DEV-07][US-207] the not-seen warning follows its Tell me when choice', () => {
    const now = at('2030-10-17', 16, 12);
    const twoDays = iso(now - 2 * 86_400_000);
    // Always: after a day unseen; the warning stands for when it was seen.
    expect(boardFacts({ lastSeenAt: twoDays, config: null }, now, TZ, null)).toEqual({
      line: 'Awake · no set times',
      warning: 'Not seen for 2 days',
    });
    expect(
      boardFacts({ lastSeenAt: iso(now - 23 * 3_600_000), config: null }, now, TZ, null).warning,
    ).toBeNull();
    // Never: never warned.
    expect(
      boardFacts({ lastSeenAt: twoDays, config: { sleep: { missed: 'never' } } }, now, TZ, null)
        .warning,
    ).toBeNull();
    // Only while awake: never while it is asleep, even after two days dark.
    const night = at('2030-10-17', 23);
    expect(
      boardFacts(
        { lastSeenAt: iso(night - 2 * 86_400_000), config: { sleep: KITCHEN_SLEEP } },
        night,
        TZ,
        null,
      ).warning,
    ).toBeNull();
    // ...and in the afternoon, after more than a day of its hours awake.
    expect(
      boardFacts({ lastSeenAt: twoDays, config: { sleep: KITCHEN_SLEEP } }, now, TZ, null).warning,
    ).toBe('Not seen for 2 days');
  });
});

describe('when a board was last seen', () => {
  const now = at('2030-10-17', 16, 12);
  it('[DEV-03] in minutes, then hours, then the day and time', () => {
    expect(seenWords(null, now, TZ)).toBe('not seen yet');
    expect(seenWords(iso(now - 20_000), now, TZ)).toBe('seen just now');
    expect(seenWords(iso(now - 59 * 60_000), now, TZ)).toBe('seen 59 min ago');
    expect(seenWords(iso(now - 60 * 60_000), now, TZ)).toBe('seen 1 h ago');
    expect(seenWords(iso(now - (24 * 60 - 1) * 60_000), now, TZ)).toBe('seen 23 h ago');
    expect(seenWords(iso(now - 24 * 3_600_000), now, TZ)).toBe('seen Wed, Oct 16 at 4:12 pm');
  });

  it('[DEV-03] across midnight UTC and the end of daylight saving, in the household’s zone', () => {
    // 8:30 pm in New York is 00:30 UTC the next day: the day is New York's.
    const evening = at('2030-10-16', 20, 30);
    expect(seenWords(iso(evening), evening + 25 * 3_600_000, TZ)).toBe(
      'seen Wed, Oct 16 at 8:30 pm',
    );
    // Clocks go back at 2 am on Sunday 3 November 2030: 1:30 am to 3:30 am is three hours.
    expect(seenWords(iso(at('2030-11-03', 0, 30)), at('2030-11-03', 2, 30), TZ)).toBe(
      'seen 3 h ago',
    );
  });
});

describe('a board’s page: its rows', () => {
  it('[DEV-07][DEV-09][D-170] Sleep and wake: its school nights’ times, when to warn, its idle time', () => {
    expect(sleepRows(readBoardSleep(KITCHEN_SLEEP))).toEqual({
      asleep: '9:30 pm–6:30 am',
      warn: 'While awake',
      idle: '15 min',
    });
    expect(sleepRows(readBoardSleep(null))).toEqual({
      asleep: 'No set times',
      warn: 'Always',
      idle: 'Never',
    });
    expect(sleepRows(readBoardSleep({ missed: 'never', idle_minutes: 120 })).warn).toBe('Never');
  });

  it('[DEV-07][D-170] an idle time in minutes, then hours', () => {
    expect([null, 5, 30, 60, 120].map(idleWords)).toEqual([
      'Never',
      '5 min',
      '30 min',
      '1 hour',
      '2 hours',
    ]);
  });

  it('[DEV-05][D-170] the theme in its picker’s words', () => {
    expect(themeWords(null)).toBe('Automatic, by time of day');
    expect(themeWords({ theme: 'evening' })).toBe('Always Evening');
    expect(themeWords({ theme: 'nonsense' })).toBe('Automatic, by time of day');
  });
});
