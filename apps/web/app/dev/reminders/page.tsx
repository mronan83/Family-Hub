import type { Metadata } from 'next';
import { DEFAULT_SETTINGS, type ReminderSettings } from '@/lib/reminder-settings';
import type { DeviceRow } from '../../(admin)/admin/reminders/data';
import { RemindersView } from '../../(admin)/admin/reminders/view';

// A person's reminders (WP-40) with made-up devices and no database, for the UI suite: the page's
// layout on a phone and a laptop, in Day and Evening (?theme=evening). ?state=off for reminders not
// yet turned on, ?state=unlinked for a sign-in not linked to a member ("Which one is you?", D-61;
// &none=1 with no adult left to choose), ?keys=none for a site without web push keys; ?error=gone
// for a device just removed; ?did=saved for the notice after a save. [CHR-15-a] On the redesign
// (WP-137): ?open=when for When to remind me's sheet; ?menu=1 for the first device's ⋯
// (&menu=remove: its Remove, which asks first). Thursday, Oct 15, 2026 at 2:45 pm.
export const metadata: Metadata = { title: 'Reminders', robots: { index: false } };

// A well-formed public key (65 bytes, base64url); nothing is ever sent with it here.
const KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

const ON: ReminderSettings = {
  enabled: true,
  defaultOn: true,
  defaultLeadMinutes: 15,
  morningTime: '08:00',
  digestTime: '07:00',
  quietStart: '21:00',
  quietEnd: '07:00',
  hidePrivateTitles: true,
  approvalAlerts: true,
};
const DEVICES: DeviceRow[] = [
  {
    id: 'd1000000-0000-4000-8000-000000000001',
    label: 'iPhone · Safari',
    enabled: true,
    createdAt: '2026-10-08T14:00:00Z',
    lastSuccessAt: '2026-10-15T13:14:00Z',
    failureCount: 0,
  },
  {
    id: 'd1000000-0000-4000-8000-000000000002',
    label: 'Mac · Chrome',
    enabled: false,
    createdAt: '2026-10-09T18:30:00Z',
    lastSuccessAt: null,
    failureCount: 0,
  },
];

export default async function DevRemindersPage({
  searchParams,
}: {
  searchParams: Promise<{
    theme?: string;
    state?: string;
    keys?: string;
    none?: string;
    open?: string;
    error?: string;
    menu?: string;
    did?: string;
  }>;
}) {
  const params = await searchParams;
  const theme = params.theme === 'evening' ? 'theme-evening' : 'theme-day';
  const off = params.state === 'off';
  return (
    <div className={`admin ${theme}`}>
      <RemindersView
        me={params.state === 'unlinked' ? null : 'f1000000-0000-4000-8000-000000000003'}
        // [D-61] Unlinked: the adults with no sign-in to choose from (&none=1: none left).
        candidates={
          params.none === '1'
            ? []
            : [
                {
                  id: 'f1000000-0000-4000-8000-000000000003',
                  displayName: 'Alex',
                  avatarKey: 'owl',
                  color: 'member-1',
                },
                {
                  id: 'f1000000-0000-4000-8000-000000000004',
                  displayName: 'Sam',
                  avatarKey: 'bear',
                  color: 'member-2',
                },
              ]
        }
        settings={off ? DEFAULT_SETTINGS : ON}
        devices={off ? [] : DEVICES}
        vapidKey={params.keys === 'none' ? null : KEY}
        timezone="America/New_York"
        notice={params.did === 'saved' ? 'Saved.' : null}
        error={
          params.error === 'gone'
            ? 'That device can’t get notifications any more, so it was removed. Turn reminders on there again.'
            : null
        }
        open={params.open === 'when' ? 'when' : null}
        menu={params.menu === 'remove' ? 'remove' : params.menu ? 'menu' : null}
        base="/dev/reminders"
        now={new Date('2026-10-15T18:45:00Z')}
      />
    </div>
  );
}
