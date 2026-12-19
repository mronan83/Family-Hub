'use client';

import { Banner, Button, Segmented } from '@familywise/ui';
import { useEffect, useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { MAX_ADJUSTMENT, MAX_REASON } from '@/lib/points';
import { type Face, Faces, FieldRow, FormGroup } from '../form-parts';
import { adjustPoints } from './actions';

export type Direction = 'add' | 'take';

/**
 * [PTS-01][US-1106] Add or take away a member's points, with a reason. An entry is never edited or
 * deleted; a mistake is put right with another one. The request id comes from the page, so a double
 * tap posts once. [PTS-12][D-168 (6)] Its own sheet on the redesign (WP-136): Add | Take away, Points
 * and Why, grouped; Add or Take away on the sheet's bar (`formId`). From the register, `people` asks
 * whose points first.
 */
export function PointsForm({
  memberId,
  name,
  requestId,
  formId,
  back,
  people,
  onDirection,
}: {
  /** The member it is for; none when `people` asks. */
  memberId?: string;
  name?: string;
  requestId: string;
  /** In a sheet: the form's id, for its action on the bar; the form's own button goes. */
  formId?: string;
  /** The admin page to come back to (the member's page when none). */
  back?: string;
  /** [PTS-12-a] Whose: the children to choose from, in the register's sheet. */
  people?: Face[];
  /** Told which way it goes, for the bar's Add or Take away. */
  onDirection?: (d: Direction) => void;
}) {
  const [state, onSubmit, pending] = useFormAction(adjustPoints, {} as FormState);
  const [direction, setDirection] = useState<Direction>('add');
  const [who, setWho] = useState<string[]>(memberId ? [memberId] : []);
  const whom = name ?? people?.find((p) => p.id === who[0])?.displayName ?? null;
  useEffect(() => {
    onDirection?.(direction);
  }, [direction, onDirection]);

  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={whom ? `Change ${whom}’s points` : 'Change points'}
    >
      {memberId ? <input type="hidden" name="memberId" value={memberId} /> : null}
      <input type="hidden" name="requestId" value={requestId} />
      {back ? <input type="hidden" name="back" value={back} /> : null}
      {people && !memberId ? (
        <FormGroup title="Whose">
          <Faces name="memberId" legend="Whose" people={people} value={who} onChange={setWho} one />
        </FormGroup>
      ) : null}
      <FormGroup>
        <li className="fw-cell fw-fcell fw-fcell--seg">
          <Segmented
            label="Add or take away"
            name="direction"
            options={[
              { value: 'add', label: 'Add' },
              { value: 'take', label: 'Take away' },
            ]}
            value={direction}
            onChange={(v) => setDirection(v as Direction)}
          />
        </li>
        <FieldRow label="Points" htmlFor={`${formId ?? 'points'}-points`}>
          <input
            id={`${formId ?? 'points'}-points`}
            className="fw-input fw-input--end"
            name="points"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ADJUSTMENT}
            step={1}
            required
          />
        </FieldRow>
      </FormGroup>
      {/* [PTS-12][D-155] The board shows the reason for points added and taken away. */}
      <FormGroup
        title="Why"
        foot={`Shown with the points in ${whom ?? 'their'}${whom ? '’s' : ''} history on the board, so word it for the family.`}
      >
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="reason"
            aria-label="Why"
            maxLength={MAX_REASON}
            required
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {formId ? null : (
        <div className="fw-formend">
          <Button type="submit" disabled={pending} icon={direction === 'add' ? 'plus' : 'minus'}>
            {direction === 'add' ? 'Add points' : 'Take away points'}
          </Button>
        </div>
      )}
    </form>
  );
}
