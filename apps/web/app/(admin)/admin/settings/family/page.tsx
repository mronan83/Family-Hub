import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { day } from '@/lib/format';
import { serverClient } from '@/lib/supabase/server';
import { searchPlaces } from '@/lib/weather';
import { loadApprovalMode } from '../../chores/data';
import { loadMembers } from '../../members/data';
import { familyOpen, FamilyView } from './view';

export const metadata: Metadata = { title: 'Family options' };

// [ACC-08][US-110] Family options (WP-57, D-84), read through RLS as this admin: the week's start
// day (a waiting change applied first, once its day has come), check-offs [CHR-05], the weather on
// the boards [BRD-04] (the place found by ?place=, its sheet open again), the admins with their
// faces and open invites with who sent each and when [ACC-03] (WP-137, D-170 (8)).
export default async function FamilyOptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; place?: string; weather?: string; open?: string }>;
}) {
  const db = await serverClient();
  const user = await requireSignedIn(db, '/admin/settings/family');
  let household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  if ((await db!.rpc('apply_week_start', { p_household: household.id })).data === true) {
    household = (await adminHousehold(db!, user.userId)) ?? household;
  }

  const params = await searchParams;
  const [admins, invites, approvalMode, settings, lastRead, found, members] = await Promise.all([
    db!.rpc('household_admins', { p_household_id: household.id }),
    db!
      .from('invite')
      .select('id, email, expires_at, created_at, invited_by')
      .eq('household_id', household.id)
      .is('accepted_at', null)
      .is('revoked_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at'),
    loadApprovalMode(db!, household.id),
    db!
      .from('household_settings')
      .select('weather_place, temperature_unit, week_start_next, week_start_next_on')
      .eq('household_id', household.id)
      .maybeSingle(),
    db!
      .from('weather_reading')
      .select('temperature, high, weather_code, is_day, unit, read_at, failed_at, error')
      .eq('household_id', household.id)
      .maybeSingle(),
    params.place ? searchPlaces(params.place) : Promise.resolve(null),
    loadMembers(db!, household.id),
  ]);
  // [NFR-18] Each admin by the member that is theirs (WP-94), else their email.
  const byUser = new Map(members.filter((m) => m.userId).map((m) => [m.userId, m]));
  const adminRows = (admins.data ?? []) as { user_id: string; email: string; role: string }[];
  const s = settings.data;
  const w = lastRead.data;
  const weatherNotice = (['saved', 'cleared', 'unit', 'failed'] as const).find(
    (n) => n === params.weather,
  );

  return (
    <FamilyView
      notice={params.done ?? null}
      open={familyOpen(params)}
      facts={{
        name: household.name,
        timezone: household.timezone,
        email: user.email ?? '',
        weekStart: household.weekStart,
        weekStartNext:
          s?.week_start_next != null && s.week_start_next_on
            ? { day: s.week_start_next, on: s.week_start_next_on }
            : null,
        approvalMode,
        admins: adminRows.map((a) => {
          const m = byUser.get(a.user_id);
          return {
            userId: a.user_id,
            email: a.email,
            name: m?.displayName ?? a.email,
            role: a.role,
            avatarKey: m?.avatarKey ?? null,
            color: m?.color,
          };
        }),
        invites: (invites.data ?? []).map((i) => ({
          id: i.id,
          email: i.email,
          expires: day(i.expires_at, household.timezone),
          expiresAt: i.expires_at,
          sent: day(i.created_at, household.timezone),
          by: i.invited_by
            ? (byUser.get(i.invited_by)?.displayName ??
              adminRows.find((a) => a.user_id === i.invited_by)?.email ??
              null)
            : null,
        })),
      }}
      weather={{
        place: s?.weather_place ?? null,
        unit: s?.temperature_unit === 'celsius' ? 'celsius' : 'fahrenheit',
        last: w
          ? {
              temperature: Number(w.temperature),
              high: Number(w.high),
              code: w.weather_code,
              isDay: w.is_day,
              unit: w.unit === 'celsius' ? 'celsius' : 'fahrenheit',
              readAt: w.read_at,
              failedAt: w.failed_at,
              error: w.error,
            }
          : null,
        timezone: household.timezone,
        query: params.place ?? null,
        found: found ? (found.ok ? { places: found.places } : { error: found.error }) : null,
        notice: weatherNotice ?? null,
      }}
    />
  );
}
