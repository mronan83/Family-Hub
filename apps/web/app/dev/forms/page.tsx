import type { Metadata } from 'next';
import { CalendarForm } from '../../(admin)/admin/calendars/calendar-form';
import {
  CHORE_FORM,
  ChoreForm,
  type MemberOption,
  type TagOption,
} from '../../(admin)/admin/chores/chore-form';
import { AdminHeader } from '../../(admin)/admin/header';
import { FormBar, FormGroup } from '../../(admin)/admin/form-parts';
import { SheetRow } from '../../(admin)/admin/groceries/sheets';
import { MEMBER_FORM, MemberForm } from '../../(admin)/admin/members/member-form';
import { REWARD_FORM, RewardForm } from '../../(admin)/admin/rewards/reward-form';
import { TagForm } from '../../(admin)/admin/tags/tag-form';

// The forms that choose an icon or a color (WP-46, D-70) with a made-up family and no database, for
// the UI suite: the one icon picker (search, groups, chosen) and the sixteen colors, on a phone and a
// laptop, in Day and Evening (?theme=evening). ?form=chore (default), tag, member or calendar;
// ?form=chore&icon=washing-machine edits an item with a Lucide icon, and &icon=image one whose icon
// the picker no longer offers; ?kind=task a new task (WP-135's side-by-side).
export const metadata: Metadata = { title: 'Forms', robots: { index: false } };

const MEMBERS: MemberOption[] = [
  {
    id: 'f1000000-0000-4000-8000-000000000001',
    displayName: 'Maya',
    avatarKey: 'fox',
    color: 'member-3',
  },
  {
    id: 'f1000000-0000-4000-8000-000000000002',
    displayName: 'Leo',
    avatarKey: 'frog',
    color: 'member-11',
  },
  {
    id: 'f1000000-0000-4000-8000-000000000003',
    displayName: 'Alex',
    avatarKey: null,
    color: 'member-14',
  },
];
const TAGS: TagOption[] = [
  {
    id: 'f2a00000-0000-4000-8000-000000000001',
    name: 'Morning',
    color: 'member-8',
    icon: 'sunrise',
  },
  {
    id: 'f2a00000-0000-4000-8000-000000000002',
    name: 'Kitchen',
    color: 'member-12',
    icon: 'cooking-pot',
  },
  { id: 'f2a00000-0000-4000-8000-000000000003', name: 'Garden', color: 'member-9', icon: null },
];

export default async function DevFormsPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; form?: string; icon?: string; kind?: string }>;
}) {
  const params = await searchParams;
  const theme = params.theme === 'evening' ? 'theme-evening' : 'theme-day';
  const form = params.form ?? 'chore';
  const editing = params.icon === 'washing-machine' || params.icon === 'image';
  return (
    <div className={`admin ${theme}`}>
      {form === 'tag' || form === 'calendar' ? (
        <main className="fw-page">
          <AdminHeader current={form === 'tag' ? '/admin/tags' : '/admin'} />
          <section className="fw-card">
            {form === 'tag' ? (
              <>
                <h1>Add a tag</h1>
                <TagForm />
              </>
            ) : (
              <>
                <h1>Add a calendar</h1>
                <CalendarForm members={MEMBERS} />
              </>
            )}
          </section>
        </main>
      ) : form === 'member' ? (
        <main className="fw-page fw-page--sheet">
          <AdminHeader current="/admin/members" />
          <FormBar
            title="Add a member"
            back={{ href: '/admin/members', label: 'Members' }}
            cancel={{ href: '/admin/members' }}
            save={{ label: 'Add member' }}
            form={MEMBER_FORM}
          />
          <div className="fw-formcol">
            <MemberForm admins={[]} />
          </div>
        </main>
      ) : form === 'reward' ? (
        // [PTS-03-d] A reward's page (WP-135): its form as groups, Archive the last row.
        <main className="fw-page">
          <AdminHeader current="/admin/rewards" />
          <FormBar
            title="Movie night"
            sub="300 points · in the shop"
            back={{ href: '/admin/rewards', label: 'Rewards' }}
            save={{ label: 'Save changes' }}
            form={REWARD_FORM}
          />
          <div className="fw-formcol">
            <RewardForm
              id="f2c00000-0000-4000-8000-000000000301"
              initial={{
                title: 'Movie night',
                description: 'Pick the film and the snacks',
                icon: 'clapperboard',
                costPoints: 300,
                stock: null,
                weeklyLimit: 1,
                active: true,
              }}
              hasPhoto
              photo={{
                url: '/brand/avatars/avatar-bear.svg',
                alt: 'Movie night',
                removeForm: 'reward-remove-photo',
              }}
            />
            {/* Remove photo's own form, outside the reward's: here it goes nowhere. */}
            <form id="reward-remove-photo" action="/dev/forms?form=reward" method="get" hidden>
              <input type="hidden" name="form" value="reward" />
            </form>
            <FormGroup label="Archive">
              <SheetRow
                icon="minus-circle"
                danger
                title="Archive Movie night"
                sub="It leaves the shop. Requests made for it keep the cost they had."
                sheetTitle="Archive"
              >
                <p className="fw-sheetline">
                  It leaves the shop. Requests made for it keep the cost they had.
                </p>
              </SheetRow>
            </FormGroup>
          </div>
        </main>
      ) : (
        <main className="fw-page fw-page--sheet">
          <AdminHeader current="/admin/chores" />
          <FormBar
            title={editing ? 'Do the laundry' : params.kind === 'task' ? 'New task' : 'New chore'}
            back={{ href: '/admin/chores', label: 'Chores' }}
            cancel={editing ? undefined : { href: '/admin/chores' }}
            save={{ label: 'Save' }}
            form={CHORE_FORM}
          />
          <div className="fw-formcol">
            <ChoreForm
              id={editing ? 'f2c00000-0000-4000-8000-000000000001' : undefined}
              initial={
                editing
                  ? {
                      kind: 'chore',
                      title: 'Do the laundry',
                      icon: params.icon === 'image' ? 'image' : 'washing-machine',
                      assignees: [MEMBERS[0]!.id],
                      assignment: 'each',
                      lunchDays: null,
                      schedule: { freq: 'weekly', by_weekday: [6] },
                      dueTime: null,
                      points: 10,
                      tags: [TAGS[0]!.id],
                      visibility: 'family',
                      approval: 'inherit',
                      dayTypes: ['school_day', 'no_school', 'break', 'weekend', 'summer'],
                      remindLeadMinutes: null,
                    }
                  : undefined
              }
              today="2026-10-10"
              members={MEMBERS}
              tags={TAGS}
              defaultKind={params.kind === 'task' ? 'task' : 'chore'}
              approvalMode="off"
              offerVisibility
            />
          </div>
        </main>
      )}
    </div>
  );
}
