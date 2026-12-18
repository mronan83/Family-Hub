import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { serverClient } from '@/lib/supabase/server';
import { AdminHeader } from '../../header';
import { FormBar } from '../../form-parts';
import { REWARD_FORM, RewardForm } from '../reward-form';

export const metadata: Metadata = { title: 'Add a reward' };

/** [PTS-03] A new reward for the shop. */
export default async function NewRewardPage() {
  const db = await serverClient();
  const user = await requireSignedIn(db, '/admin/rewards/new');
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  return (
    <main className="fw-page fw-page--sheet">
      <AdminHeader current="/admin/rewards" />
      <FormBar
        title="Add a reward"
        back={{ href: '/admin/rewards', label: 'Rewards' }}
        cancel={{ href: '/admin/rewards' }}
        save={{ label: 'Add reward' }}
        form={REWARD_FORM}
      />
      <div className="fw-formcol">
        <RewardForm />
      </div>
    </main>
  );
}
