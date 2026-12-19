'use client';

import { Avatar, type AvatarKey, Banner, Button, Icon, type MemberColor } from '@familywise/ui';
import { CheckRows, Faces, FieldRow, FormGroup } from '../form-parts';
import { useEffect, useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { amountInput, penaltyAmount, type PenaltyReason } from '@/lib/penalties';
import { boardActivity } from '@/lib/today';
import { givePenalty } from './actions';

export interface PenaltyPerson {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/**
 * [PTS-09][US-1111] Give a penalty (WP-120, the approved mockup): who (on Home; a member's page has
 * one), a reason from the household's list, and its amount, filled in from the reason and changeable,
 * in the reason's points or money. It says what the board will show. The request id comes from the
 * page, so a double tap gives it once.
 */
export function GivePenaltyForm({
  people,
  reasons,
  requestId,
  back,
  fixed = null,
  formId,
  onReady,
}: {
  /** Who can get one: members who earn rewards. */
  people: PenaltyPerson[];
  reasons: PenaltyReason[];
  requestId: string;
  /** The page to come back to. */
  back: string;
  /** On a member's page, the member it is for. */
  fixed?: string | null;
  /**
   * [D-165 (10)] In Home's sheet: the form's id, for the sheet's Give on top; the form's own button
   * goes.
   */
  formId?: string;
  /** In Home's sheet: told whether Give can be pressed (someone chosen, nothing sending). */
  onReady?: (ready: boolean) => void;
}) {
  const [state, onSubmit, pending] = useFormAction(givePenalty, {} as FormState);
  const [who, setWho] = useState<string | null>(
    fixed ?? (people.length === 1 ? people[0]!.id : null),
  );
  const [reasonId, setReasonId] = useState<string | null>(reasons[0]?.id ?? null);
  const reason = reasons.find((r) => r.id === reasonId) ?? null;
  const [amount, setAmount] = useState(reason ? amountInput(reason.unit, reason.amount) : '');
  const person = people.find((p) => p.id === who) ?? null;
  const ready = !pending && !!who;
  useEffect(() => {
    onReady?.(ready);
  }, [ready, onReady]);

  if (reasons.length === 0) {
    return (
      <p className="fw-sheetline">
        No penalty reasons yet. Add them in{' '}
        <a href="/admin/settings/penalties">Settings, Penalties</a>.
      </p>
    );
  }
  const money = reason?.unit === 'money';
  // [PTS-09][D-168 (10)] Grouped as WP-135's forms (WP-136): who, the reasons as rows with a check
  // and their amount, the amount, and what the board shows. Each field keeps its name, so the form
  // sends what it sent before.
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label="Give a penalty"
    >
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="back" value={back} />
      {fixed ? (
        <>
          <input type="hidden" name="memberId" value={fixed} />
          <FormGroup>
            <li className="fw-cell fw-fcell fw-fcell--read">
              <span className="fw-fcell__label">For</span>
              <span className="fw-fcell__value fw-give__for">
                {person ? (
                  <Avatar
                    name={person.displayName}
                    avatarKey={person.avatarKey}
                    color={person.color}
                    size={28}
                    decorative
                  />
                ) : null}
                {person?.displayName ?? ''}
              </span>
              {/* Fixed on a child's page: who it's for doesn't change here. */}
              <Icon name="lock" size={16} className="fw-fcell__lock" />
            </li>
          </FormGroup>
        </>
      ) : (
        <FormGroup title="Who">
          <Faces
            name="memberId"
            legend="Who"
            people={people}
            value={who ? [who] : []}
            onChange={(next) => setWho(next[0] ?? null)}
            one
          />
        </FormGroup>
      )}
      <FormGroup
        title="Reason"
        foot={
          <>
            The household’s penalty reasons. <a href="/admin/settings/penalties">Edit reasons</a> in
            Settings.
          </>
        }
      >
        <CheckRows
          name="reasonId"
          value={reasonId ?? ''}
          choices={reasons.map((r) => ({
            value: r.id,
            label: r.name,
            hint: penaltyAmount(r.unit, r.amount),
          }))}
          onChange={(id) => {
            const r = reasons.find((x) => x.id === id);
            setReasonId(id);
            if (r) setAmount(amountInput(r.unit, r.amount));
          }}
        />
      </FormGroup>
      <FormGroup foot="Filled in from the reason; change it for this one.">
        <FieldRow label={`Penalty, in ${money ? 'dollars' : 'points'}`} htmlFor="give-amount">
          {money ? (
            <span className="fw-unit" aria-hidden>
              $
            </span>
          ) : null}
          <input
            id="give-amount"
            className="fw-input fw-input--end"
            name="amount"
            inputMode={money ? 'decimal' : 'numeric'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            autoComplete="off"
          />
          <span className="fw-unit">{money ? 'owed' : 'points'}</span>
        </FieldRow>
      </FormGroup>
      {reason ? (
        <p className="fw-penalty__preview fw-callout">
          On the board, {person?.displayName ?? 'they'} see{person ? 's' : ''}:{' '}
          <b>
            {boardActivity({ type: 'penalty', amount: -1, label: reason.name })}{' '}
            {money ? `$${amount || '0'} owed` : `−${amount || '0'}`}
          </b>
          .{' '}
          {money
            ? 'Money is paid outside FamilyWise; record it here when it’s paid.'
            : `Points are taken at once, so ${person?.displayName ?? 'their'}${person ? '’s' : ''} points can go below 0.`}
        </p>
      ) : null}
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {formId ? null : (
        <div className="fw-formend">
          <Button type="submit" disabled={!ready} icon="minus-circle">
            Give the penalty
          </Button>
        </div>
      )}
    </form>
  );
}
