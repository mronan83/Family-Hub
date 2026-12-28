import type { BoardCalendar, BoardEvent, BoardGoal, BoardSnapshot } from '@/lib/snapshot';
import { addDays } from '@/lib/board-calendar';
import type { TodayItem } from '@/lib/today';

/**
 * [BRD-09] The states the demo day never has, for the Calendar, Chores and a person's screen (WP-140):
 * how many people, how much on the list, how many goals and rewards, and a calendar with long titles.
 */
export interface States {
  /** The first so many of the made-up family. */
  people?: number;
  /** `none`: nobody has anything today; `long`: more than fits, for everyone. */
  chores?: 'none' | 'long';
  /** `none`, or `many`: four more of the family's, three more of Maya's. */
  goals?: 'none' | 'many';
  /** The shop with nothing in it, or with fourteen rewards. */
  shop?: 'none' | 'many';
}
export type CalShape = 'long' | 'none';

const pick = <T extends string>(v: string | undefined, of: readonly T[]) => of.find((x) => x === v);
export const readStates = (p: Record<string, string | undefined>): States => ({
  people: p.people ? Number(p.people) : undefined,
  chores: pick(p.chores, ['none', 'long']),
  goals: pick(p.goals, ['none', 'many']),
  shop: pick(p.shop, ['none', 'many']),
});

const LONG: [string, string, string | null, number][] = [
  ['Pack the school bag', 'backpack', '07:40', 2],
  ['Clear the breakfast things away', 'chore-dishes', '08:00', 2],
  ['Practice the piano for 15 minutes', 'star', '16:30', 5],
  ['Put clean clothes away', 'list-check', '16:45', 3],
  ['Tidy the living room', 'list-check', '18:30', 3],
  ['Lay out clothes for tomorrow', 'list-check', '19:30', 2],
  ['Read for 20 minutes', 'chore-read', '20:00', 5],
  ['Write a thank-you note to Gran for the birthday book', 'chore-homework', null, 5],
];
const REWARDS: [string, number][] = [
  ['Choose the Friday film', 20],
  ['Breakfast in bed', 35],
  ['Trip to the big playground across town', 60],
  ['Bake cookies together', 25],
  ['A friend stays the night', 80],
  ['New set of colored pencils', 45],
  ['No chores for a day', 50],
  ['Pick the car music for a week', 15],
  ['Mini golf', 90],
];

export function withStates(s: BoardSnapshot, w: States): BoardSnapshot {
  let out = s;
  const like = s.occurrences[0];
  if (w.people) {
    // Maya first when alone: she has the most to show.
    const maya = s.members.find((m) => m.displayName === 'Maya')!;
    out = { ...out, members: w.people === 1 ? [maya] : s.members.slice(0, w.people) };
    const ids = new Set(out.members.map((m) => m.id));
    out = {
      ...out,
      occurrences: out.occurrences.filter((i) =>
        (i.memberId ? [i.memberId] : i.assignees).some((id) => ids.has(id)),
      ),
      goals: out.goals.filter((g) => !g.memberId || ids.has(g.memberId)),
    };
  }
  if (w.chores === 'none') out = { ...out, occurrences: [] };
  if (w.chores === 'long' && like) {
    const more = out.members.flatMap((m, k) =>
      LONG.slice(0, k > 3 ? 4 : 8).map(([title, icon, dueTime, points], n): TodayItem => ({
        ...like,
        id: `long-${m.id}-${n}`,
        choreId: `c-long-${n}`,
        title,
        icon,
        kind: 'chore',
        description: n === 2 ? 'The two pieces for the recital, slowly first.' : undefined,
        dueDate: s.today,
        dueTime,
        memberId: m.id,
        assignees: [m.id],
        status: n === 0 ? 'completed' : 'scheduled',
        doneBy: n === 0 ? [m.id] : [],
        rewarded: n === 0 && m.earnsRewards ? [m.id] : [],
        points,
        requiresApproval: false,
        checkedAt: n === 0 ? new Date(0).toISOString() : null,
      })),
    );
    out = { ...out, occurrences: [...out.occurrences, ...more] };
  }
  if (w.goals === 'none') out = { ...out, goals: [] };
  if (w.goals === 'many') {
    const family = s.goals.filter((g) => !g.memberId);
    const zoo = s.goals.some((g) => g.id === 'g-zoo');
    const copy = (
      from: string,
      id: string,
      title: string,
      icon: string,
      pct: number,
    ): BoardGoal => {
      const g = s.goals.find((x) => x.id === from) ?? family[0]!;
      return {
        ...g,
        id,
        title,
        icon,
        pct,
        rules: g.rules.map((r) => ({
          ...r,
          id: `${id}-${r.id}`,
          pct,
          current: Math.round((r.target * pct) / 100),
        })),
      };
    };
    out = {
      ...out,
      goals: [
        ...out.goals,
        copy('g-pizza', 'g-camp', 'Weekend camping by the lake', 'sparkles', 40),
        copy('g-pizza', 'g-game', 'New board game', 'star', 65),
        copy('g-pizza', 'g-swim', 'Swimming pool day', 'ticket', 20),
        copy('g-pizza', 'g-garden', 'Tidy garden, then a barbecue', 'chore-plant', 75),
        ...(!zoo ? [] : [copy('g-zoo', 'g-book', 'Finish the book series', 'chore-read', 30)]),
        ...(!zoo ? [] : [copy('g-zoo', 'g-ride', 'Ride to school by bike', 'star', 80)]),
      ],
    };
  }
  if (w.shop === 'none') {
    out = { ...out, shop: [], members: out.members.map((m) => ({ ...m, wish: null })) };
  }
  if (w.shop === 'many') {
    out = {
      ...out,
      shop: [
        ...out.shop,
        ...REWARDS.map(([title, cost], n) => ({
          id: `r-many-${n}`,
          title,
          icon: ['ticket', 'snack', 'gift', 'star'][n % 4]!,
          cost,
          photo: null,
          left: n === 5 ? 2 : null,
        })),
      ],
    };
  }
  return out;
}

/** A week with long titles, events over each other and many all-day ones; or nothing at all. */
export function withCalShape(cal: BoardCalendar, today: string, shape: CalShape): BoardCalendar {
  if (shape === 'none') return { ...cal, events: [] };
  const like = cal.events[0];
  const at = (d: number, hm: string) =>
    new Date(`${addDays(today, d)}T${hm}:00-04:00`).toISOString();
  const base = { changed: false, location: null as string | null };
  const timed = (
    n: number,
    c: string,
    title: string,
    d: number,
    a: string,
    b: string,
    location: string | null = null,
  ): BoardEvent => ({
    ...like,
    ...base,
    location,
    id: `long${n}`,
    calendarId: c,
    title,
    allDay: false,
    start: at(d, a),
    end: at(d, b),
    startDate: addDays(today, d),
    endDate: addDays(today, d),
  });
  const all = (n: number, c: string, title: string, d: number, days = 1): BoardEvent => ({
    ...like,
    ...base,
    id: `longday${n}`,
    calendarId: c,
    title,
    allDay: true,
    start: at(d, '00:00'),
    end: at(d + days, '00:00'),
    startDate: addDays(today, d),
    endDate: addDays(today, d + days - 1),
  });
  const [F, S, W] = ['cal-family', 'cal-school', 'cal-work'];
  const events = [
    all(1, F, 'Grandparents stay with us for the long weekend', 0, 3),
    all(2, S, 'Book fair in the school library', -2, 4),
    all(3, S, 'Bring a shoebox for the class project', 0),
    all(4, F, 'Trash and recycling both go out', 0),
    all(5, W, 'Alex works from the city office', 0),
    all(6, F, 'Library books due', 1),
    all(7, F, 'Fall festival at the farm', 2),
    timed(1, S, 'Parent-teacher conference with Ms. Alvarez', 0, '08:30', '09:00', 'Room 12'),
    timed(2, W, 'Quarterly planning call', 0, '13:00', '14:30'),
    timed(3, S, 'Soccer practice', 0, '16:00', '17:30', 'Field 3, Riverside Park'),
    timed(4, F, 'Orthodontist', 0, '16:30', '17:15', '12 Made-up Street'),
    timed(5, F, 'Piano lesson', 0, '17:30', '18:00'),
    timed(6, F, 'Dinner with the neighbors on their new patio', 0, '18:30', '20:30'),
    timed(7, S, 'Science club', 1, '15:30', '16:30'),
    timed(8, F, 'Haircuts for everyone', 1, '16:00', '17:00'),
    timed(9, S, 'School play dress rehearsal', 1, '18:00', '20:00', 'Main hall'),
    timed(10, F, 'Farmers market', 2, '09:00', '10:00'),
    timed(11, S, 'Soccer game against the Riverside team', 2, '10:30', '12:00', 'Riverside Park'),
    timed(12, F, 'Birthday party for Leo’s friend', 2, '14:00', '16:00'),
    timed(13, S, 'Band rehearsal', -1, '15:30', '16:15'),
    timed(14, W, 'Early flight', -2, '06:15', '08:30'),
    timed(15, F, 'Vet appointment for the dog', -3, '17:00', '17:30'),
    timed(16, F, 'Choir', -4, '10:00', '11:00'),
    ...cal.events.filter(
      (e) => e.startDate > addDays(today, 3) || e.startDate < addDays(today, -4),
    ),
  ];
  return {
    ...cal,
    events: events
      .filter((e) => e.startDate <= cal.to && e.endDate >= cal.from)
      .sort(
        (a, b) =>
          a.startDate.localeCompare(b.startDate) ||
          Number(b.allDay) - Number(a.allDay) ||
          a.start.localeCompare(b.start),
      ),
  };
}
