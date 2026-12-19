import type { Metadata } from 'next';
import type { BonusRule } from '@/lib/bonus';
import type { PenaltyReason } from '@/lib/penalties';
import type { LedgerEntry } from '@/lib/points';
import { rewardsOpen } from '@/lib/reward-facts';
import type { RedemptionRow, RewardRow } from '../../(admin)/admin/rewards/data';
import { RewardsView } from '../../(admin)/admin/rewards/view';

// The rewards shop for a parent (WP-18) with a made-up family and no database, for the UI suite: the
// page's layout on a phone and a laptop, in Day and Evening (?theme=evening). With bonus rules and
// who is saving for what (WP-30). [PTS-08] With each child's balance and the way to the points register,
// and each bonus's payouts (WP-115). [NFR-18] Folded as WP-95 built it; the address a save comes back to
// opens its folds as on the real page (?archived=1, ?bonus=archive, ?error=bonus_gone).
export const metadata: Metadata = { title: 'Rewards', robots: { index: false } };

const MAYA = 'f1000000-0000-4000-8000-000000000001';
const LEO = 'f1000000-0000-4000-8000-000000000002';
// A small teal square, standing in for a photo.
const PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#1f8a7a"/></svg>',
  );

const reward = (o: Partial<RewardRow> & Pick<RewardRow, 'id' | 'title'>): RewardRow => ({
  description: null,
  icon: 'gift',
  imagePath: null,
  imageUrl: null,
  costPoints: 30,
  stock: null,
  stockLeft: null,
  weeklyLimit: null,
  active: true,
  archivedAt: null,
  ...o,
});
const ask = (
  o: Partial<RedemptionRow> & Pick<RedemptionRow, 'id' | 'memberId' | 'itemId' | 'status'>,
): RedemptionRow => ({
  cost: 30,
  requestedAt: '2026-10-09T20:10:00Z',
  decidedAt: null,
  fulfilledAt: null,
  cancelledAt: null,
  note: null,
  goalTitle: null,
  ...o,
});

const BONUSES: BonusRule[] = [
  {
    id: 'b1',
    ruleType: 'streak_bonus',
    streakDays: 7,
    bonusPoints: 20,
    countsFrom: '2026-10-01',
    active: true,
    archivedAt: null,
  },
  {
    id: 'b2',
    ruleType: 'all_done_bonus',
    streakDays: null,
    bonusPoints: 5,
    countsFrom: '2026-10-05',
    active: false,
    archivedAt: null,
  },
  {
    id: 'b3',
    ruleType: 'streak_bonus',
    streakDays: 3,
    bonusPoints: 2,
    countsFrom: '2026-09-01',
    active: false,
    archivedAt: '2026-09-30T00:00:00Z',
  },
];

// [PTS-01-c] A child's latest points, for their Points sheet (WP-136).
const ENTRIES: LedgerEntry[] = [
  { id: 'e1', type: 'earn', amount: 5, label: 'Make bed', by: null, at: '2026-10-10T11:10:00Z' },
  {
    id: 'e2',
    type: 'spend',
    amount: -60,
    label: 'Movie night',
    by: 'u1',
    at: '2026-10-09T22:00:00Z',
  },
  {
    id: 'e3',
    type: 'adjustment',
    amount: 10,
    label: 'Helped with the groceries',
    by: 'u1',
    at: '2026-10-09T20:00:00Z',
  },
  {
    id: 'e4',
    type: 'bonus',
    amount: 20,
    label: '7 good days in a row',
    by: null,
    at: '2026-10-05T07:05:00Z',
  },
];
const REASONS: PenaltyReason[] = [
  { id: 'p1', name: 'Rude to a sibling', unit: 'points', amount: 10 },
  { id: 'p2', name: 'Left bike in the driveway', unit: 'money', amount: 100 },
];

export default async function DevRewardsPage({
  searchParams,
}: {
  searchParams: Promise<{
    theme?: string;
    archived?: string;
    restored?: string;
    bonus?: string;
    error?: string;
    add?: string;
    who?: string;
    adjusted?: string;
    sheet?: string;
    notice?: string;
  }>;
}) {
  const params = await searchParams;
  const theme = params.theme === 'evening' ? 'theme-evening' : 'theme-day';
  const catalog = [
    reward({
      id: 'r1',
      title: 'Movie night',
      icon: 'ticket',
      costPoints: 100,
      imageUrl: PHOTO,
      imagePath: 'x',
    }),
    reward({ id: 'r2', title: 'Ice cream trip', icon: 'snack', costPoints: 40, weeklyLimit: 1 }),
    reward({ id: 'r3', title: 'Pick the dinner', icon: 'utensils', stock: 2, stockLeft: 1 }),
    reward({ id: 'r4', title: 'Stay up late', icon: 'moon', costPoints: 25, active: false }),
    reward({ id: 'r5', title: 'Old prize', archivedAt: '2026-10-01T00:00:00Z' }),
  ];
  const redemptions = [
    ask({ id: 'a1', memberId: LEO, itemId: 'r3', status: 'requested' }),
    ask({ id: 'a2', memberId: MAYA, itemId: 'r1', status: 'requested', cost: 100 }),
    ask({ id: 'a3', memberId: MAYA, itemId: 'r2', status: 'approved', cost: 40 }),
    ask({
      id: 'a6',
      memberId: LEO,
      itemId: 'r3',
      status: 'approved',
      cost: 0,
      goalTitle: 'Tidy week',
    }),
    ask({
      id: 'a4',
      memberId: LEO,
      itemId: 'r4',
      status: 'fulfilled',
      cost: 25,
      fulfilledAt: '2026-10-10T14:30:00Z',
    }),
    ask({
      id: 'a5',
      memberId: MAYA,
      itemId: 'r2',
      status: 'denied',
      cost: 40,
      decidedAt: '2026-10-09T22:00:00Z',
    }),
  ];
  return (
    <div className={`admin ${theme}`}>
      <RewardsView
        catalog={catalog}
        redemptions={redemptions}
        members={[
          { id: MAYA, displayName: 'Maya', avatarKey: 'fox', color: 'member-3' },
          { id: LEO, displayName: 'Leo', avatarKey: 'frog', color: 'member-4' },
        ]}
        balances={
          new Map([
            [MAYA, 120],
            [LEO, 64],
          ])
        }
        timezone="America/New_York"
        today="2026-10-10"
        bonusRules={BONUSES}
        pointsPeople={[
          { id: MAYA, displayName: 'Maya', avatarKey: 'fox', color: 'member-3' },
          { id: LEO, displayName: 'Leo', avatarKey: 'frog', color: 'member-4' },
        ]}
        payouts={
          new Map([
            ['b1', { times: 1, latest: '2026-10-10T07:05:00Z' }],
            ['b2', { times: 14, latest: '2026-10-09T07:05:00Z' }],
          ])
        }
        wishes={new Map([[MAYA, 'r1']])}
        points={
          new Map([
            [MAYA, { balance: 120, entries: ENTRIES }],
            [
              LEO,
              { balance: 64, entries: ENTRIES.slice(0, 2).map((e) => ({ ...e, id: `l${e.id}` })) },
            ],
          ])
        }
        penalties={{ on: true, reasons: REASONS }}
        requestId="d0000000-0000-4000-8000-000000000136"
        adminName={() => 'Alex'}
        adjusted={
          params.who === 'maya' || params.who === 'leo'
            ? {
                who: params.who === 'maya' ? MAYA : LEO,
                amount: Number(params.adjusted ?? 0),
                page:
                  params.sheet === 'change' || params.sheet === 'give' ? params.sheet : 'points',
              }
            : null
        }
        addBonus={params.add === 'bonus'}
        registerCount={95}
        base="/dev/rewards"
        notice={params.notice ? 'Approved. The points are spent.' : null}
        error={null}
        open={rewardsOpen(params)}
      />
    </div>
  );
}
