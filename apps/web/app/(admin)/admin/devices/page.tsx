import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { effectiveLayout } from '@/lib/board-layout';
import { serverClient } from '@/lib/supabase/server';
import { AdminHeader } from '../header';
import { schoolNights } from './school';
import { BoardsView } from './view';

export const metadata: Metadata = { title: 'Boards' };

interface DeviceRow {
  id: string;
  name: string;
  status: 'active' | 'revoked';
  last_seen_at: string | null;
  revoked_at: string | null;
  board_config: unknown;
}

// [DEV-01][DEV-03][DEV-05] The household's boards: pair a new one, see when each was last seen, and
// the ones disconnected. [BRD-05][US-1004] The household's home screen layout (WP-35, D-67).
// [DEV-07][US-207] Whether each board is asleep now (WP-34, D-116). [DEV-09][D-170 (5)] Each board's
// row opens its own page (WP-137, ./[id]); the page is BoardsView.
export default async function DevicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    did?: string;
    name?: string;
    error?: string;
    board?: string;
    keep?: string;
  }>;
}) {
  const db = await serverClient();
  const user = await requireSignedIn(db, '/admin/devices');
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  const [{ data, error }, settings, school] = await Promise.all([
    db!
      .from('device')
      .select('id, name, status, last_seen_at, revoked_at, board_config')
      .eq('household_id', household.id)
      .order('created_at'),
    db!
      .from('household_settings')
      .select('board_layout')
      .eq('household_id', household.id)
      .maybeSingle(),
    schoolNights(db!, household),
  ]);
  if (error) throw new Error(`devices: ${error.message}`);
  if (settings.error) throw new Error(`settings: ${settings.error.message}`);
  const devices = (data ?? []) as DeviceRow[];
  const params = await searchParams;
  return (
    <BoardsView
      header={<AdminHeader current="/admin/devices" crumb={false} />}
      boards={devices
        .filter((d) => d.status === 'active')
        .map((d) => ({
          id: d.id,
          name: d.name,
          lastSeenAt: d.last_seen_at,
          config: d.board_config,
        }))}
      disconnected={devices
        .filter((d) => d.status === 'revoked')
        .map((d) => ({ id: d.id, name: d.name, revokedAt: d.revoked_at }))}
      householdLayout={effectiveLayout(settings.data?.board_layout, null)}
      now={new Date().getTime()}
      timeZone={household.timezone}
      school={school}
      params={params}
      // [D-120] Disconnected opens on the board just disconnected; a layout not saved, on itself.
      open={
        params.did === 'disconnected'
          ? 'disconnected'
          : params.board === 'household' && (params.error === 'layout' || params.keep === '1')
            ? 'household'
            : null
      }
    />
  );
}
