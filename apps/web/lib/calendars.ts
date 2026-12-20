import { MEMBER_COLORS, type MemberColor } from '@familywise/ui';
import { icsUrl } from './calendar/ics';
import { agoWords, day, dayAndTime, time } from './format';

// [CAL-01][CAL-03][CAL-06][CAL-09] The household's calendars in the admin portal (WP-22, D-63): a
// name, a color, who it's for (the whole family or any of its people, WP-50), and the published link,
// which goes to Vault and is never shown again. Events come only from the calendar itself (read-only,
// CAL-03).

export interface CalendarInput {
  name: string;
  /** The link to fetch (https), or null to keep the one in Vault. */
  url: string | null;
  color: MemberColor;
  /** Who it's for; none is the whole family. */
  memberIds: string[];
  showOnBoard: boolean;
}

export type ParsedCalendar = { ok: true; value: CalendarInput } | { ok: false; message: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const LINK_HELP =
  'Paste the calendar’s public link: in Apple Calendar, open the calendar’s settings, turn on Public Calendar and copy the link (it starts with webcal://).';

/** A calendar form, checked as the database will check it. A new calendar needs its link. */
export function parseCalendar(form: FormData, isNew: boolean): ParsedCalendar {
  const name = String(form.get('name') ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  if (name.length < 1 || name.length > 40) {
    return { ok: false, message: 'Give the calendar a name of up to 40 characters.' };
  }
  const raw = String(form.get('url') ?? '').trim();
  let url: string | null = null;
  if (raw) {
    try {
      url = icsUrl(raw).href;
    } catch {
      return { ok: false, message: LINK_HELP };
    }
    if (url.length > 2000) return { ok: false, message: LINK_HELP };
  } else if (isNew) {
    return { ok: false, message: LINK_HELP };
  }
  const color = String(form.get('color') ?? 'member-6');
  if (!(MEMBER_COLORS as readonly string[]).includes(color)) {
    return { ok: false, message: 'Choose a color.' };
  }
  // [CAL-09] A tick a person; The whole family ticked, or no one, is the whole family.
  const ids = form.get('wholeFamily') === 'on' ? [] : form.getAll('memberIds').map(String);
  if (ids.some((id) => !UUID.test(id))) return { ok: false, message: 'Choose who it’s for.' };
  return {
    ok: true,
    value: {
      name,
      url,
      color: color as MemberColor,
      memberIds: [...new Set(ids)],
      showOnBoard: form.get('showOnBoard') === 'on',
    },
  };
}

export function calendarSaveMessage(error: { code?: string | null; hint?: string | null }): string {
  if (error.hint === 'bad_link') return LINK_HELP;
  if (error.hint === 'not_found') return 'That calendar was removed. Reload the page.';
  if (error.code === '23503') return 'Choose someone who is still in the family.';
  return 'That didn’t save. Try again in a moment.';
}

export type CalendarStatus = 'pending' | 'ok' | 'error' | 'disabled';

export interface CalendarRow {
  id: string;
  name: string;
  color: MemberColor;
  /** Who it's for, archived people too; none is the whole family. */
  memberIds: string[];
  showOnBoard: boolean;
  status: CalendarStatus;
  lastSyncedAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  /** Instances from now to the end of the window. */
  upcomingCount: number;
  /** The next few of them. */
  upcoming: UpcomingEvent[];
}

export interface UpcomingEvent {
  id: string;
  title: string;
  allDay: boolean;
  start: string;
  end: string;
  /** Household-local, the last day inclusive. */
  startDate: string;
  endDate: string;
  changed: boolean;
}

/** [US-505] What a calendar's sync last did, in words, and how it looks. */
export function syncStatus(
  c: Pick<CalendarRow, 'status' | 'lastSyncedAt' | 'lastSuccessAt' | 'lastError'>,
  timeZone: string,
): { kind: 'ok' | 'error' | 'pending'; label: string; detail: string } {
  if (c.status === 'error') {
    return {
      kind: 'error',
      label: 'Can’t sync',
      detail: `${c.lastError ?? 'The last sync failed.'} ${
        c.lastSuccessAt
          ? `Last good sync ${dayAndTime(c.lastSuccessAt, timeZone)}: the board keeps showing its events.`
          : 'No events yet.'
      }`,
    };
  }
  if (c.status === 'ok' && c.lastSyncedAt) {
    return {
      kind: 'ok',
      label: 'Synced',
      detail: `Last synced ${dayAndTime(c.lastSyncedAt, timeZone)}. It syncs every 15 minutes.`,
    };
  }
  return { kind: 'pending', label: 'Not synced yet', detail: 'It syncs within 15 minutes.' };
}

export interface CalendarLine {
  /** Its row's line: who it's for, its sync, what's coming up, and "not on the boards". */
  line: string;
  /** "Can’t sync: the link answers “not found”" while its sync fails; else null. */
  warning: string | null;
}

/** [CAL-09-h] Who a calendar is for on its row: "The whole family", "Alex", "Ava, Ben". */
export function whoShort(
  memberIds: string[],
  members: { id: string; displayName: string; archived?: boolean }[],
): string {
  const names = members
    .filter((m) => memberIds.includes(m.id))
    .map((m) => (m.archived ? `${m.displayName} (archived)` : m.displayName));
  return names.length === 0 ? 'The whole family' : names.join(', ');
}

/**
 * [CAL-06][CAL-09-h] Why a calendar can't sync, in a few words for its row (D-170 (6)), from the
 * error its last sync recorded (lib/calendar/sync.ts); null for one it doesn't know. Its sheet says
 * the whole of it and what to do.
 */
export function syncReason(error: string | null): string | null {
  if (!error) return null;
  const http = /^The link answered (\d+)/.exec(error);
  if (http) {
    return ['401', '403'].includes(http[1]!)
      ? 'the link isn’t public'
      : 'the link answers “not found”';
  }
  const server = /^The calendar’s server answered (\d+)/.exec(error);
  if (server) return `its server answers ${server[1]}`;
  const known: [RegExp, string][] = [
    [/^The link is missing/, 'the link is missing'],
    [/^Couldn’t reach the link/, 'can’t reach the link'],
    [/took more than 15 seconds/, 'its server is slow to answer'],
    [/didn’t return a calendar/, 'the link isn’t a calendar'],
    [/couldn’t be read/, 'it can’t be read'],
    [/larger than 5 MB/, 'it’s larger than 5 MB'],
    [/more than 5,000 events/, 'it has more than 5,000 events'],
    [/couldn’t be stored/, 'its events weren’t stored'],
  ];
  return known.find(([re]) => re.test(error))?.[1] ?? null;
}

/**
 * [CAL-06][CAL-09-h][D-170 (6)] A calendar's row: who it's for, its sync ("synced 12 min ago", "not
 * synced yet"), how many events are coming up, and "not on the boards" when hidden; while it can't
 * sync, who it's for and its warning with the reason instead.
 */
export function calendarLine(
  c: Pick<
    CalendarRow,
    'memberIds' | 'showOnBoard' | 'status' | 'lastSyncedAt' | 'lastError' | 'upcomingCount'
  >,
  members: { id: string; displayName: string; archived?: boolean }[],
  now: number,
  timeZone: string,
): CalendarLine {
  const board = c.showOnBoard ? [] : ['not on the boards'];
  const who = whoShort(c.memberIds, members);
  if (c.status === 'error') {
    const reason = syncReason(c.lastError);
    return {
      line: [who, ...board].join(' · '),
      warning: reason ? `Can’t sync: ${reason}` : 'Can’t sync',
    };
  }
  const sync =
    c.status === 'ok' && c.lastSyncedAt
      ? `synced ${agoWords(c.lastSyncedAt, now, timeZone)}`
      : 'not synced yet';
  const coming = c.upcomingCount > 0 ? [`${c.upcomingCount} coming up`] : [];
  return { line: [who, sync, ...coming, ...board].join(' · '), warning: null };
}

/**
 * [CAL-06][CAL-09-h] A calendar's sheet's first line while it syncs: "Synced 12 min ago · 23 events
 * coming up", or "Not synced yet · it syncs within 15 minutes". One that can't sync says why instead
 * (`syncStatus`).
 */
export function sheetSyncLine(
  c: Pick<CalendarRow, 'status' | 'lastSyncedAt' | 'upcomingCount'>,
  now: number,
  timeZone: string,
): string {
  if (c.status !== 'ok' || !c.lastSyncedAt) return 'Not synced yet · it syncs within 15 minutes';
  const n = c.upcomingCount;
  const coming = n === 0 ? 'nothing coming up' : `${n} ${n === 1 ? 'event' : 'events'} coming up`;
  return `Synced ${agoWords(c.lastSyncedAt, now, timeZone)} · ${coming}`;
}

/**
 * [CAL-07][CAL-09-h] An event's line in a calendar's Coming up: "Wed, Oct 21, 4:30 pm · moved",
 * "Fri, Oct 23, all day", "Sat, Oct 24 to Sun, Oct 25".
 */
export function eventLine(e: UpcomingEvent, timeZone: string): string {
  let when: string;
  if (e.allDay) {
    // Dates as dates: noon UTC names the same day in every zone.
    const first = day(`${e.startDate}T12:00:00Z`, 'UTC');
    const last = day(`${e.endDate}T12:00:00Z`, 'UTC');
    when = e.startDate === e.endDate ? `${first}, all day` : `${first} to ${last}`;
  } else {
    when = `${day(e.start, timeZone)}, ${time(e.start, timeZone)}`;
  }
  return e.changed ? `${when} · moved` : when;
}
