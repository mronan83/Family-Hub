'use client';

import { Banner, Button, Segmented } from '@familywise/ui';
import { FieldRow, FormGroup } from '../../form-parts';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { MAX_REASON_NAME, type PenaltyUnit } from '@/lib/penalties';
import { addReason } from '../../penalties/actions';

export const REASON_FORM = 'add-reason';

/**
 * [PTS-09] Add a reason: its name, its amount, and points or money. [D-168 (11)] Grouped, in a sheet
 * from + on Penalty reasons (WP-136); Add on the sheet's bar.
 */
export function AddReasonForm({ formId }: { formId?: string }) {
  const [state, onSubmit, pending] = useFormAction(addReason, {} as FormState);
  const [unit, setUnit] = useState<PenaltyUnit>('points');
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label="Add a reason"
    >
      <FormGroup title="Name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Add a reason"
            maxLength={MAX_REASON_NAME}
            placeholder="Like “Left the lights on”"
            required
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup foot="What you pick from when you give a penalty; the amount can be changed each time.">
        <FieldRow label="Amount" htmlFor="reason-amount">
          <input
            id="reason-amount"
            className="fw-input fw-input--end"
            name="amount"
            inputMode={unit === 'money' ? 'decimal' : 'numeric'}
            required
            autoComplete="off"
          />
        </FieldRow>
        <li className="fw-cell fw-fcell fw-fcell--seg">
          <Segmented
            label="In"
            name="unit"
            options={[
              { value: 'points', label: 'Points' },
              { value: 'money', label: 'Money' },
            ]}
            value={unit}
            onChange={(v) => setUnit(v as PenaltyUnit)}
          />
        </li>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {formId ? null : (
        <div className="fw-formend">
          <Button type="submit" disabled={pending} icon="plus">
            Add
          </Button>
        </div>
      )}
    </form>
  );
}
