'use client';

import { Banner, IconPicker } from '@familywise/ui';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import type { TagInput } from '@/lib/tags';
import { tagFormId } from '../calendars/ids';
import { ColorRow } from '../calendars/sheets';
import { FieldRow, FormGroup } from '../form-parts';
import { saveTag } from './actions';

/**
 * [CHR-10][CHR-10-a] Add a tag, or rename, recolor or re-icon one: Name, then Color and Icon as rows
 * that open their pickers (D-170 (10)); Save or Add is on the sheet's bar and sends this form by its
 * id. The color always sits beside the name.
 */
export function TagForm({ id, initial }: { id?: string; initial?: TagInput }) {
  const [state, onSubmit, pending] = useFormAction(saveTag, {} as FormState);
  const label = id ? `Edit ${initial?.name ?? 'tag'}` : 'Add a tag';
  return (
    <form
      id={tagFormId(id)}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={label}
      aria-busy={pending}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormGroup title="Name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Name"
            maxLength={30}
            required
            defaultValue={initial?.name ?? ''}
            placeholder="Like “Morning”"
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup>
        <ColorRow initial={initial?.color ?? 'member-6'} />
        <IconPicker
          variant="row"
          legend="Icon"
          selected={initial?.icon ?? null}
          start="tags"
          optional
        />
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
