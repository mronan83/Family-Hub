'use client';

import { Banner, Button, DatePick, Segmented } from '@familywise/ui';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { MAX_BONUS, MAX_STREAK_DAYS, type BonusRuleType } from '@/lib/bonus';
import { useFormAction } from '@/lib/forms';
import { FieldRow, FormGroup } from '../form-parts';
import { saveBonusRule } from './actions';

export const BONUS_FORM = 'add-bonus';

/**
 * [PTS-05][US-1107] Add a bonus: points for a run of good days (the same good days as the flame), or
 * for each day with everything done, counting from a day (today unless you choose). [D-168 (4)] In a
 * sheet on the redesign (WP-136): Pays for segmented, the numbers at their rows' end, Counts from a
 * row that opens the date picker; Add on the sheet's bar.
 */
export function BonusForm({ today, formId }: { today: string; formId?: string }) {
  const [state, onSubmit, pending] = useFormAction(saveBonusRule, {} as FormState);
  const [type, setType] = useState<BonusRuleType>('streak_bonus');
  const [from, setFrom] = useState(today);
  return (
    <form id={formId} onSubmit={onSubmit} className="fw-form fw-groupform" aria-label="Add a bonus">
      <FormGroup
        title="Pays for"
        foot={
          type === 'streak_bonus'
            ? 'Once for each run of good days that reaches the length.'
            : 'Each day with everything on the list done.'
        }
      >
        <li className="fw-cell fw-fcell fw-fcell--seg">
          <Segmented
            label="Pays for"
            name="ruleType"
            options={[
              { value: 'streak_bonus', label: 'A streak' },
              { value: 'all_done_bonus', label: 'A perfect day' },
            ]}
            value={type}
            onChange={(v) => setType(v as BonusRuleType)}
          />
        </li>
      </FormGroup>
      <FormGroup>
        {type === 'streak_bonus' ? (
          <FieldRow label="Good days in a row" htmlFor="bonus-days">
            <input
              id="bonus-days"
              className="fw-input fw-input--end"
              name="streakDays"
              type="number"
              inputMode="numeric"
              min={2}
              max={MAX_STREAK_DAYS}
              required
              defaultValue={7}
            />
          </FieldRow>
        ) : null}
        <FieldRow label="Bonus points" htmlFor="bonus-points">
          <input
            id="bonus-points"
            className="fw-input fw-input--end"
            name="bonusPoints"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_BONUS}
            required
            defaultValue={type === 'streak_bonus' ? 20 : 5}
            key={type}
          />
        </FieldRow>
      </FormGroup>
      <FormGroup foot="Days before this never pay.">
        <FieldRow label="Counts from">
          <DatePick
            type="date"
            name="countsFrom"
            label="Counts from"
            value={from}
            initial={today}
            onValue={setFrom}
            required
            className="fw-pick--row"
          />
        </FieldRow>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {formId ? null : (
        <div className="fw-formend">
          <Button type="submit" icon="plus" disabled={pending}>
            Add bonus
          </Button>
        </div>
      )}
    </form>
  );
}
