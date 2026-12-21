import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { serverClient } from '@/lib/supabase/server';
import { AdminHeader } from '../../header';
import { BoardView } from '../board-view';
import { schoolNights } from '../school';

export const metadata: Metadata = { title: 'Board' };

interface CalendarRow {
  id: string;
  name: string;
  color: string;
  show_on_board: boolean;
}

// [DEV-09][DEV-09-b][D-170 (5)] A board's own page (WP-137): its theme and text size (DEV-05, BRD-08),
// sleep and wake (DEV-07), calendars (CAL-05: the calendars' own setting until a board's choice is
// saved), home screen (BRD-05, D-67), name and Disconnect (DEV-03). A disconnected board, or one of
// another household, has no page.
export default async function BoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ did?: string; error?: string; keep?: string }>;
}) {
  const { id } = await params;
  const db = await serverClient();
  const user = await requireSignedIn(db, `/admin/devices/${id}`);
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  const [device, cals, choices, school] = await Promise.all([
    db!
      .from('device')
      .select('id, name, last_seen_at, board_config')
      .eq('household_id', household.id)
      .eq('id', id)
      .eq('status', 'active')
      .maybeSingle(),
    db!
      .from('calendar_source')
      .select('id, name, color, show_on_board')
      .eq('household_id', household.id)
      .order('created_at'),
    db!
      .from('device_calendar')
      .select('calendar_source_id, visible')
      .eq('household_id', household.id)
      .eq('device_id', id),
    schoolNights(db!, household),
  ]);
  // An id that isn't a uuid is an error from the database: no such board either way.
  if (device.error || !device.data) notFound();
  if (cals.error) throw new Error(`calendars: ${cals.error.message}`);
  if (choices.error) throw new Error(`board calendars: ${choices.error.message}`);
  const calendars = (cals.data ?? []) as CalendarRow[];
  const own = choices.data ?? [];
  const d = device.data as {
    id: string;
    name: string;
    last_seen_at: string | null;
    board_config: unknown;
  };
  return (
    <BoardView
      header={<AdminHeader current="/admin/devices" crumb={false} />}
      board={{
        id: d.id,
        name: d.name,
        lastSeenAt: d.last_seen_at,
        config: d.board_config,
        // A board shows its own choice once one is saved, else each calendar's "show on the boards".
        calendars: {
          own: own.length > 0,
          shown: new Set(
            own.length > 0
              ? own.filter((c) => c.visible).map((c) => c.calendar_source_id as string)
              : calendars.filter((c) => c.show_on_board).map((c) => c.id),
          ),
        },
      }}
      calendars={calendars}
      now={new Date().getTime()}
      timeZone={household.timezone}
      school={school}
      params={await searchParams}
    />
  );
}
