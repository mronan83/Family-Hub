import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { isoDay } from '@/lib/format';
import { serverClient } from '@/lib/supabase/server';
import { AdminHeader } from '../../header';
import { countableGoals, loadGoals } from '../data';
import { FormBar } from '../../form-parts';
import { GOAL_FORM, GoalForm } from '../goal-form';
import { loadGoalContext } from '../load';

export const metadata: Metadata = { title: 'Set a goal' };

/** [RWD-01] A new goal. Its id is made here, so sending the form twice sets one goal. */
export default async function NewGoalPage() {
  const db = await serverClient();
  const user = await requireSignedIn(db, '/admin/goals/new');
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  const [ctx, goals] = await Promise.all([
    loadGoalContext(db!, household),
    loadGoals(db!, household.id),
  ]);
  return (
    <main className="fw-page fw-page--sheet">
      <AdminHeader current="/admin/goals" />
      <FormBar
        title="Set a goal"
        back={{ href: '/admin/goals', label: 'Goals' }}
        cancel={{ href: '/admin/goals' }}
        save={{ label: 'Set the goal' }}
        form={GOAL_FORM}
      />
      <div className="fw-formcol">
        <GoalForm
          id={crypto.randomUUID()}
          members={ctx.earners}
          tags={ctx.tags}
          items={ctx.items}
          prizes={ctx.prizes}
          today={isoDay(household.timezone)}
          countable={countableGoals(goals)}
        />
      </div>
    </main>
  );
}
