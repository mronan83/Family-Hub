import { describe, expect, it } from 'vitest';
import { httpError, SYNC_ERRORS } from './calendar/sync';
import {
  calendarLine,
  calendarSaveMessage,
  eventLine,
  LINK_HELP,
  parseCalendar,
  sheetSyncLine,
  syncReason,
  syncStatus,
  whoShort,
  type UpcomingEvent,
} from './calendars';

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const NY = 'America/New_York';

describe('the calendar form', () => {
  it('[CAL-01] takes the webcal link Apple shares, as the https address to fetch', () => {
    expect(
      parseCalendar(
        form({
          name: '  Family   calendar ',
          url: ' webcal://p01-caldav.icloud.com/published/2/made-up ',
          color: 'member-3',
          wholeFamily: 'on',
          showOnBoard: 'on',
        }),
        true,
      ),
    ).toEqual({
      ok: true,
      value: {
        name: 'Family calendar',
        url: 'https://p01-caldav.icloud.com/published/2/made-up',
        color: 'member-3',
        memberIds: [],
        showOnBoard: true,
      },
    });
  });

  it('[CAL-01] a new calendar needs its link; an edit without one keeps the old', () => {
    expect(parseCalendar(form({ name: 'Family', color: 'member-1' }), true)).toEqual({
      ok: false,
      message: LINK_HELP,
    });
    const kept = parseCalendar(
      form({
        name: 'Family',
        color: 'member-1',
        memberIds: 'f1000000-0000-4000-8000-000000000001',
      }),
      false,
    );
    expect(kept).toMatchObject({
      ok: true,
      value: { url: null, memberIds: ['f1000000-0000-4000-8000-000000000001'], showOnBoard: false },
    });
  });

  it('[CAL-01] refuses what isn’t a published link, a bad name, color or person', () => {
    for (const url of ['http://example.com/a.ics', 'not a link', 'https://192.168.1.4/cal.ics']) {
      expect(parseCalendar(form({ name: 'A', url, color: 'member-1' }), true)).toEqual({
        ok: false,
        message: LINK_HELP,
      });
    }
    const good = { url: 'webcal://example.com/a.ics', color: 'member-1' };
    expect(parseCalendar(form({ ...good, name: '' }), true)).toMatchObject({ ok: false });
    expect(parseCalendar(form({ ...good, name: 'x'.repeat(41) }), true)).toMatchObject({
      ok: false,
    });
    expect(parseCalendar(form({ ...good, name: 'A', color: '#ff0000' }), true)).toEqual({
      ok: false,
      message: 'Choose a color.',
    });
    expect(parseCalendar(form({ ...good, name: 'A', memberIds: 'Ava' }), true)).toEqual({
      ok: false,
      message: 'Choose who it’s for.',
    });
  });

  it('[CAL-09-d] any number of people, a tick each; The whole family ticked is no one', () => {
    const f = form({ name: 'Kids', color: 'member-8' });
    f.append('memberIds', 'f1000000-0000-4000-8000-000000000001');
    f.append('memberIds', 'f1000000-0000-4000-8000-000000000002');
    f.append('memberIds', 'f1000000-0000-4000-8000-000000000001');
    expect(parseCalendar(f, false)).toMatchObject({
      ok: true,
      value: {
        memberIds: ['f1000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000002'],
      },
    });
    f.set('wholeFamily', 'on');
    expect(parseCalendar(f, false)).toMatchObject({ ok: true, value: { memberIds: [] } });
    expect(parseCalendar(form({ name: 'Kids', color: 'member-8' }), false)).toMatchObject({
      ok: true,
      value: { memberIds: [] },
    });
  });

  it('says what the database refused in plain words', () => {
    expect(calendarSaveMessage({ hint: 'bad_link' })).toBe(LINK_HELP);
    expect(calendarSaveMessage({ hint: 'not_found' })).toBe(
      'That calendar was removed. Reload the page.',
    );
    expect(calendarSaveMessage({ code: '23503' })).toBe(
      'Choose someone who is still in the family.',
    );
    expect(calendarSaveMessage({ code: '42501' })).toBe('That didn’t save. Try again in a moment.');
  });
});

describe('a calendar’s sync, in words', () => {
  it('[US-505] synced, with when', () => {
    expect(
      syncStatus(
        {
          status: 'ok',
          lastSyncedAt: '2026-10-20T16:03:00Z',
          lastSuccessAt: '2026-10-20T16:03:00Z',
          lastError: null,
        },
        NY,
      ),
    ).toEqual({
      kind: 'ok',
      label: 'Synced',
      detail: 'Last synced Tue, Oct 20 at 12:03 pm. It syncs every 15 minutes.',
    });
  });

  it('[CAL-06][US-505] failing: the error, and that the board keeps the last good events', () => {
    const failing = {
      status: 'error' as const,
      lastSyncedAt: '2026-10-20T16:03:00Z',
      lastError: 'Couldn’t reach the link.',
    };
    expect(syncStatus({ ...failing, lastSuccessAt: '2026-10-19T21:48:00Z' }, NY)).toEqual({
      kind: 'error',
      label: 'Can’t sync',
      detail:
        'Couldn’t reach the link. Last good sync Mon, Oct 19 at 5:48 pm: the board keeps showing its events.',
    });
    expect(syncStatus({ ...failing, lastSuccessAt: null }, NY).detail).toBe(
      'Couldn’t reach the link. No events yet.',
    );
  });

  it('[CAL-01] not synced yet', () => {
    expect(
      syncStatus(
        { status: 'pending', lastSyncedAt: null, lastSuccessAt: null, lastError: null },
        NY,
      ),
    ).toEqual({ kind: 'pending', label: 'Not synced yet', detail: 'It syncs within 15 minutes.' });
  });
});

describe('when an event is', () => {
  const event = (over: Partial<UpcomingEvent>): UpcomingEvent => ({
    id: 'e',
    title: 'E',
    allDay: false,
    start: '2026-11-03T22:00:00Z',
    end: '2026-11-03T23:00:00Z',
    startDate: '2026-11-03',
    endDate: '2026-11-03',
    changed: false,
    ...over,
  });

  it('[CAL-07][CAL-09-h] a timed event at its household-local time; a moved one says so', () => {
    expect(eventLine(event({}), NY)).toBe('Tue, Nov 3, 5:00 pm');
    expect(eventLine(event({ changed: true }), NY)).toBe('Tue, Nov 3, 5:00 pm · moved');
    // 11:30 pm in New York is the next day in UTC: the household's day names it.
    expect(eventLine(event({ start: '2026-11-04T04:30:00Z' }), NY)).toBe('Tue, Nov 3, 11:30 pm');
  });

  it('[CAL-07][CAL-09-h] an all-day event on its own dates, in any zone', () => {
    const trip = event({ allDay: true, startDate: '2026-11-25', endDate: '2026-11-28' });
    expect(eventLine(trip, NY)).toBe('Wed, Nov 25 to Sat, Nov 28');
    expect(eventLine(trip, 'Pacific/Kiritimati')).toBe('Wed, Nov 25 to Sat, Nov 28');
    expect(
      eventLine(event({ allDay: true, startDate: '2026-10-23', endDate: '2026-10-23' }), NY),
    ).toBe('Fri, Oct 23, all day');
  });
});

// [CAL-09][US-508] Who a calendar is for, in words (WP-50), on its row (WP-137).
describe('who a calendar is for', () => {
  const members = [
    { id: 'maya', displayName: 'Maya' },
    { id: 'leo', displayName: 'Leo' },
    { id: 'alex', displayName: 'Alex' },
    { id: 'kit', displayName: 'Kit', archived: true },
  ];

  it('[CAL-09-d] the whole family, one person, or a list in the family’s order', () => {
    expect(whoShort([], members)).toBe('The whole family');
    expect(whoShort(['alex'], members)).toBe('Alex');
    expect(whoShort(['leo', 'maya'], members)).toBe('Maya, Leo');
    expect(whoShort(['alex', 'leo', 'maya'], members)).toBe('Maya, Leo, Alex');
  });

  it('[CAL-09-d] someone archived is named so; someone gone is left out', () => {
    expect(whoShort(['maya', 'kit'], members)).toBe('Maya, Kit (archived)');
    expect(whoShort(['gone'], members)).toBe('The whole family');
  });
});

// [CAL-09-h][D-170 (6)] A calendar's row on Calendars (WP-137), and its sheet's first line.
describe('a calendar’s row', () => {
  const members = [
    { id: 'maya', displayName: 'Maya' },
    { id: 'leo', displayName: 'Leo' },
    { id: 'kit', displayName: 'Kit', archived: true },
  ];
  /** Tue, Oct 20, 2026, 12:15 pm in New York. */
  const NOW = Date.parse('2026-10-20T16:15:00Z');
  const base = {
    memberIds: [] as string[],
    showOnBoard: true,
    status: 'ok' as const,
    lastSyncedAt: '2026-10-20T16:03:00Z',
    lastError: null,
    upcomingCount: 23,
  };

  it('[NFR-18-a][CAL-06][CAL-09-h] who it’s for, its sync and how many events are coming up', () => {
    expect(calendarLine(base, members, NOW, NY)).toEqual({
      line: 'The whole family · synced 12 min ago · 23 coming up',
      warning: null,
    });
    expect(
      calendarLine({ ...base, memberIds: ['maya'], upcomingCount: 1 }, members, NOW, NY).line,
    ).toBe('Maya · synced 12 min ago · 1 coming up');
    expect(
      calendarLine(
        { ...base, lastSyncedAt: '2026-10-20T16:14:40Z', upcomingCount: 0 },
        members,
        NOW,
        NY,
      ).line,
    ).toBe('The whole family · synced just now');
    expect(
      calendarLine({ ...base, lastSyncedAt: '2026-10-18T21:48:00Z' }, members, NOW, NY).line,
    ).toBe('The whole family · synced Sun, Oct 18 at 5:48 pm · 23 coming up');
  });

  it('[NFR-18-a][CAL-05][CAL-09-h] one hidden from the boards says so; one not synced yet says that', () => {
    expect(
      calendarLine(
        {
          ...base,
          memberIds: ['maya', 'kit'],
          showOnBoard: false,
          status: 'pending',
          lastSyncedAt: null,
          upcomingCount: 0,
        },
        members,
        NOW,
        NY,
      ),
    ).toEqual({
      line: 'Maya, Kit (archived) · not synced yet · not on the boards',
      warning: null,
    });
  });

  it('[NFR-18-b][CAL-06][CAL-09-h][US-505] one that can’t sync says so in amber, with why in a few words', () => {
    const failing = {
      ...base,
      memberIds: ['maya', 'leo'],
      status: 'error' as const,
      lastError:
        'The link answered 404 (Not Found): the calendar may no longer be public. Share it publicly again in Apple Calendar and replace the link.',
      upcomingCount: 2,
    };
    expect(calendarLine(failing, members, NOW, NY)).toEqual({
      line: 'Maya, Leo',
      warning: 'Can’t sync: the link answers “not found”',
    });
    expect(
      calendarLine({ ...failing, showOnBoard: false, lastError: null }, members, NOW, NY),
    ).toEqual({ line: 'Maya, Leo · not on the boards', warning: 'Can’t sync' });
  });

  it('[CAL-06][CAL-09-h] every reason a sync records has its few words', () => {
    for (const error of Object.values(SYNC_ERRORS)) expect(syncReason(error)).not.toBeNull();
    expect(syncReason(SYNC_ERRORS.unreachable)).toBe('can’t reach the link');
    expect(syncReason(httpError(404, 'Not Found'))).toBe('the link answers “not found”');
    expect(syncReason(httpError(410))).toBe('the link answers “not found”');
    expect(syncReason(httpError(403, 'Forbidden'))).toBe('the link isn’t public');
    expect(syncReason(httpError(503, 'Service Unavailable'))).toBe('its server answers 503');
    expect(syncReason('Something new.')).toBeNull();
    expect(syncReason(null)).toBeNull();
  });

  it('[NFR-18-e] its times across midnight UTC and the end of daylight saving', () => {
    // 11:30 pm in New York is 3:30 am UTC: a sync a day ago is named by New York's day and time.
    expect(
      calendarLine(
        { ...base, lastSyncedAt: '2026-10-20T03:30:00Z' },
        members,
        Date.parse('2026-10-21T04:00:00Z'),
        NY,
      ).line,
    ).toBe('The whole family · synced Mon, Oct 19 at 11:30 pm · 23 coming up');
    // Sunday, Nov 1, 2026: 1:30 am EDT to 7:00 am EST is six and a half hours, not five and a half.
    expect(
      calendarLine(
        { ...base, lastSyncedAt: '2026-11-01T05:30:00Z' },
        members,
        Date.parse('2026-11-01T12:00:00Z'),
        NY,
      ).line,
    ).toBe('The whole family · synced 6 h ago · 23 coming up');
  });

  it('[CAL-06][CAL-09-h] its sheet’s first line: synced and what’s coming up, or not synced yet', () => {
    expect(sheetSyncLine(base, NOW, NY)).toBe('Synced 12 min ago · 23 events coming up');
    expect(sheetSyncLine({ ...base, upcomingCount: 1 }, NOW, NY)).toBe(
      'Synced 12 min ago · 1 event coming up',
    );
    expect(sheetSyncLine({ ...base, upcomingCount: 0 }, NOW, NY)).toBe(
      'Synced 12 min ago · nothing coming up',
    );
    expect(sheetSyncLine({ ...base, status: 'pending', lastSyncedAt: null }, NOW, NY)).toBe(
      'Not synced yet · it syncs within 15 minutes',
    );
  });
});
