import type { Metadata } from 'next';
import { familyOpen, FamilyView } from '../../(admin)/admin/settings/family/view';
import type { WeatherNotice } from '../../(admin)/admin/weather-section';

// [ACC-08][US-110] Family options (WP-57) with the made-up family and no database, for the UI suite
// and the guide: the week, check-offs, the weather (Springfield, read this afternoon), the admins and
// an open invite. ?state=pending for a change to Monday waiting for next week; ?theme=evening;
// ?notice= one of its notices, ?weather= a weather notice (saved, cleared, unit, failed) or failing
// for a failed read; ?state=noplace for no place set. [D-170] On the redesign (WP-137), each sheet by
// the address: ?open=week (the days), place (the weather's search), stop (Stop showing the weather),
// invite (Invite an admin), invite-more (grandma's ⋯), invite-cancel (its Cancel invite);
// ?place=Springfield for the places found; &link=1 with invite or invite-more for a link made.
// Thursday, Oct 15, 2026 at 2:45 pm.
export const metadata: Metadata = { title: 'Family options', robots: { index: false } };

const TZ = 'America/New_York';
/** Thursday, Oct 15, 2026 at 2:45 pm in the family's zone. */
const NOW = new Date('2026-10-15T18:45:00Z');

const FOUND = [
  { label: 'Springfield, Illinois, United States', latitude: 39.8, longitude: -89.64 },
  { label: 'Springfield, Missouri, United States', latitude: 37.22, longitude: -93.3 },
  { label: 'Springfield, Massachusetts, United States', latitude: 42.1, longitude: -72.59 },
];

export default async function DevFamilyPage({
  searchParams,
}: {
  searchParams: Promise<{
    theme?: string;
    state?: string;
    notice?: string;
    open?: string;
    weather?: string;
    place?: string;
    link?: string;
  }>;
}) {
  const p = await searchParams;
  const theme = p.theme === 'evening' ? 'theme-evening' : 'theme-day';
  const failing = p.weather === 'failing';
  const noPlace = p.state === 'noplace';
  const weatherNotice = (['saved', 'cleared', 'unit', 'failed'] as WeatherNotice[]).find(
    (n) => n === p.weather,
  );
  return (
    <div className={`admin ${theme}`}>
      <FamilyView
        notice={p.notice ?? null}
        open={familyOpen(p)}
        now={NOW}
        waiting={2}
        who={{ name: 'Alex', avatarKey: 'owl', color: 'member-1' }}
        shownLink={
          p.link
            ? {
                link: 'https://familywise.example/invite#8f2c41ad9b7e0d3c5a6b1e2f4d7c9a0b8e6f2d1c3b5a7e9f',
                email: p.open === 'invite-more' ? 'grandma@example.com' : 'jordan@example.com',
              }
            : undefined
        }
        facts={{
          name: 'The Rivera family',
          timezone: TZ,
          email: 'alex@example.com',
          weekStart: 0,
          weekStartNext: p.state === 'pending' ? { day: 1, on: '2026-10-19' } : null,
          approvalMode: 'off',
          admins: [
            {
              userId: 'u1',
              email: 'alex@example.com',
              name: 'Alex',
              role: 'owner',
              avatarKey: 'owl',
              color: 'member-1',
            },
            {
              userId: 'u2',
              email: 'sam@example.com',
              name: 'Sam',
              role: 'admin',
              avatarKey: 'bear',
              color: 'member-2',
            },
          ],
          invites: [
            {
              id: 'i1',
              email: 'grandma@example.com',
              expires: 'Sat, Oct 17',
              expiresAt: '2026-10-17T20:00:00Z',
              sent: 'Sat, Oct 10',
              by: 'Alex',
            },
          ],
        }}
        weather={{
          place: noPlace ? null : 'Springfield, Illinois, United States',
          unit: 'fahrenheit',
          last: noPlace
            ? null
            : {
                temperature: 54.3,
                high: 61.2,
                code: 2,
                isDay: true,
                unit: 'fahrenheit',
                readAt: '2026-10-15T18:10:00Z',
                failedAt: failing ? '2026-10-15T18:40:00Z' : null,
                error: failing ? 'Open-Meteo couldn’t be reached.' : null,
              },
          timezone: TZ,
          query: p.place ?? null,
          found: p.place ? { places: FOUND } : null,
          notice: weatherNotice ?? null,
          searchAction: '/dev/family',
        }}
      />
    </div>
  );
}
