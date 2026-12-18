'use client';

import { Banner, FileField, IconPicker, type IconName, Switch } from '@familywise/ui';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { FieldRow, FormGroup } from '../form-parts';
import { PhotoRow } from '../photo-row';
import { saveReward } from './actions';

/** The form's id: the bar's Save (outside the form) submits it. */
export const REWARD_FORM = 'reward-form';

export interface RewardInitial {
  title: string;
  description: string | null;
  icon: IconName;
  costPoints: number;
  stock: number | null;
  weeklyLimit: number | null;
  active: boolean;
}

/**
 * [PTS-03] Add a reward to the shop, or change one: a name and a cost, and if you like a description,
 * an icon or a photo, how many there are, and how often a child may ask for it in a week.
 * [PTS-03-d][D-167] As groups (WP-135): Name, In the shop and Picture; Save in the form's bar.
 */
export function RewardForm({
  id,
  initial,
  hasPhoto,
  photo,
}: {
  id?: string;
  initial?: RewardInitial;
  hasPhoto?: boolean;
  /** Its photo, with the form (outside this one) that removes it. */
  photo?: { url: string; alt: string; removeForm: string };
}) {
  const [state, onSubmit] = useFormAction(saveReward, {} as FormState);
  const label = id ? `Edit ${initial?.title ?? 'reward'}` : 'Add a reward';
  return (
    <form
      id={REWARD_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={label}
      encType="multipart/form-data"
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormGroup title="Name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="title"
            aria-label="Name"
            maxLength={80}
            required
            defaultValue={initial?.title ?? ''}
            autoComplete="off"
            placeholder="Movie night"
          />
        </FieldRow>
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="description"
            aria-label="Description (optional)"
            maxLength={300}
            defaultValue={initial?.description ?? ''}
            autoComplete="off"
            placeholder="Description (optional)"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup title="In the shop" foot="Leave How many blank for as many as are asked for.">
        <FieldRow label="Cost in points" htmlFor="reward-cost">
          <input
            id="reward-cost"
            className="fw-input fw-input--end"
            name="costPoints"
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            required
            defaultValue={initial?.costPoints ?? ''}
          />
        </FieldRow>
        <FieldRow label="How many there are (optional)" htmlFor="reward-stock">
          <input
            id="reward-stock"
            className="fw-input fw-input--end"
            name="stock"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Any"
            defaultValue={initial?.stock ?? ''}
          />
        </FieldRow>
        <FieldRow label="Times each child may ask in a week (optional)" htmlFor="reward-weekly">
          <input
            id="reward-weekly"
            className="fw-input fw-input--end"
            name="weeklyLimit"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            defaultValue={initial?.weeklyLimit ?? ''}
          />
        </FieldRow>
        <li className="fw-cell">
          <Switch label="In the shop now" name="active" defaultChecked={initial?.active ?? true} />
        </li>
      </FormGroup>
      <FormGroup
        title="Picture"
        foot="The icon shows when there’s no photo. A photo: JPEG, PNG or WebP, up to 2 MB."
      >
        <IconPicker
          variant="row"
          legend="Icon, shown when there’s no photo"
          rowLabel="Icon"
          selected={initial?.icon ?? 'gift'}
          start="rewards"
        />
        {photo ? <PhotoRow {...photo} /> : null}
        <li className="fw-cell fw-photo">
          <FileField
            label={hasPhoto ? 'A new photo (optional)' : 'Photo (optional)'}
            name="photo"
            accept="image/jpeg,image/png,image/webp"
            button="Choose a photo"
            empty="No photo chosen"
          />
        </li>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
