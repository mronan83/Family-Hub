'use client';

import { Banner, Button, Sheet } from '@familywise/ui';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { money } from '@/lib/penalties';
import { FieldRow, FormGroup } from '../form-parts';
import { recordPaid, recordRulePaid } from './actions';

type PaidProps = {
  penaltyId?: string;
  ruleId?: string;
  memberId: string;
  reason: string;
  /** Cents. */
  owed: number;
  requestId: string;
  back: string;
  /** In a sheet: the form's id, for Record on its bar. */
  formId?: string;
};

/**
 * [PTS-09][US-1111] Record paid on one money penalty: money paid outside FamilyWise, from $0.01 up to
 * what is owed on it, filled in with all of it (D-156 (4)). [PTS-10] With `ruleId`, on a rule's misses
 * for this person, spread over them oldest first (WP-121). [D-168 (9)] Grouped, in its own sheet
 * (WP-136).
 */
export function PaidForm({
  penaltyId,
  ruleId,
  memberId,
  reason,
  owed,
  requestId,
  back,
  formId,
}: PaidProps) {
  const [state, onSubmit, pending] = useFormAction(
    ruleId ? recordRulePaid : recordPaid,
    {} as FormState,
  );
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform fw-penalty__paid"
      aria-label={`Record paid for ${reason}`}
    >
      {ruleId ? (
        <input type="hidden" name="ruleId" value={ruleId} />
      ) : (
        <input type="hidden" name="penaltyId" value={penaltyId} />
      )}
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="back" value={back} />
      <FormGroup
        foot={`Up to ${money(owed)}, what is owed on this ${ruleId ? 'rule' : 'penalty'}. Any amount from $0.01.`}
      >
        <FieldRow label="Paid" htmlFor={`${formId ?? 'paid'}-amount`}>
          <span className="fw-unit" aria-hidden>
            $
          </span>
          <input
            id={`${formId ?? 'paid'}-amount`}
            className="fw-input fw-input--end"
            name="amount"
            inputMode="decimal"
            defaultValue={(owed / 100).toFixed(2)}
            required
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {formId ? null : (
        <div className="fw-formend">
          <Button type="submit" disabled={pending} icon="check">
            Record paid
          </Button>
        </div>
      )}
    </form>
  );
}

/**
 * [PTS-09-c][D-168 (1), (9)] Record paid on a row: an outlined button under the row's words that opens
 * the form in a sheet, filled in with what is owed; Record on the sheet's bar.
 */
export function RecordPaid({
  where = 'laptop',
  ...props
}: PaidProps & { who: string; where?: string }) {
  const [open, setOpen] = useState(false);
  const formId = `paid-${where}-${props.ruleId ?? props.penaltyId}`;
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        icon="check"
        aria-label={`Record paid for ${props.reason}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Record paid
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Record paid"
        action={{ label: 'Record', form: formId }}
      >
        <p className="fw-sheetline fw-menuline">
          <strong>{props.reason}</strong>
          <br />
          {props.who} owes {money(props.owed)} on it.
        </p>
        <PaidForm {...props} formId={formId} />
      </Sheet>
    </>
  );
}
