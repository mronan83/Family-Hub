import { Banner, Button } from '@familywise/ui';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { adminHousehold, requireSignedIn } from '@/lib/auth/session';
import { serverClient } from '@/lib/supabase/server';
import { AdminHeader } from '../../header';
import { removePhoto, setRewardArchived } from '../actions';
import { loadCatalog } from '../data';
import { FormBar, FormGroup } from '../../form-parts';
import { SheetRow } from '../../groceries/sheets';
import { REWARD_FORM, RewardForm } from '../reward-form';

export const metadata: Metadata = { title: 'Edit reward' };

/** [PTS-03] Change a reward, its photo, or archive it (past requests keep the cost they had). */
export default async function EditRewardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ photo?: string }>;
}) {
  const { id } = await params;
  const db = await serverClient();
  const user = await requireSignedIn(db, `/admin/rewards/${id}`);
  const household = await adminHousehold(db!, user.userId);
  if (!household) redirect('/setup');
  const item = (await loadCatalog(db!, household.id)).find((r) => r.id === id);
  if (!item) notFound();
  const removed = (await searchParams).photo === 'removed';

  return (
    <main className="fw-page">
      <AdminHeader current="/admin/rewards" />
      <FormBar
        title={item.title}
        sub={`${item.costPoints.toLocaleString('en-US')} points · ${item.archivedAt ? 'archived' : item.active ? 'in the shop' : 'not in the shop now'}`}
        back={{ href: '/admin/rewards', label: 'Rewards' }}
        save={{ label: 'Save changes' }}
        form={REWARD_FORM}
      />
      {removed ? <Banner kind="info">The photo is removed; the icon shows instead.</Banner> : null}
      {item.imageUrl ? (
        <form id="reward-remove-photo" action={removePhoto} hidden>
          <input type="hidden" name="id" value={item.id} />
        </form>
      ) : null}
      <div className="fw-formcol">
        <RewardForm
          id={item.id}
          initial={item}
          hasPhoto={!!item.imagePath}
          photo={
            item.imageUrl
              ? {
                  url: item.imageUrl,
                  alt: `Photo of ${item.title}`,
                  removeForm: 'reward-remove-photo',
                }
              : undefined
          }
        />
        <FormGroup label={item.archivedAt ? 'Put back' : 'Archive'}>
          <SheetRow
            icon={item.archivedAt ? 'undo' : 'minus-circle'}
            danger={!item.archivedAt}
            title={item.archivedAt ? `Put ${item.title} back` : `Archive ${item.title}`}
            sub={
              item.archivedAt
                ? 'Put it back in the shop.'
                : 'It leaves the shop. Requests made for it keep the cost they had.'
            }
            sheetTitle={item.archivedAt ? 'Put back' : 'Archive'}
          >
            <div className="fw-sheetpad">
              <p className="fw-muted">
                {item.archivedAt
                  ? 'Put it back in the shop.'
                  : 'It leaves the shop. Requests made for it keep the cost they had.'}
              </p>
              <form action={setRewardArchived}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="archive" value={item.archivedAt ? 'false' : 'true'} />
                <div className="fw-actions">
                  <Button
                    type="submit"
                    variant={item.archivedAt ? 'secondary' : 'danger'}
                    icon={item.archivedAt ? 'undo' : 'minus-circle'}
                  >
                    {item.archivedAt ? `Put ${item.title} back` : `Archive ${item.title}`}
                  </Button>
                </div>
              </form>
            </div>
          </SheetRow>
        </FormGroup>
      </div>
    </main>
  );
}
