'use client';

import {
  Avatar,
  AVATAR_KEYS,
  Banner,
  MEMBER_COLORS,
  type MemberColor,
  Segmented,
  Switch,
} from '@familywise/ui';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { COLOR_NAMES, type MemberInput } from '@/lib/members';
import { FieldRow, FormGroup, PickRow } from '../form-parts';
import { saveMember } from './actions';

/** The form's id: the bar's Save (outside the form) submits it. */
export const MEMBER_FORM = 'member-form';

export interface AdminOption {
  userId: string;
  email: string;
}

/**
 * [ACC-04][PTS-07] Add or edit a member. For a new member the earns-rewards switch follows the
 * role (on for a child, off for an adult, D-32) until the admin sets it. [ACC-04-c][D-167] As
 * groups (WP-135); Save in the form's bar.
 */
export function MemberForm({
  id,
  initial,
  admins,
  elsewhere = [],
}: {
  id?: string;
  initial?: MemberInput;
  /** Admins of the household who are not linked to another member. */
  admins: AdminOption[];
  /** [D-61] Sign-ins linked to another member (archived ones too), said here rather than left out. */
  elsewhere?: { email: string; name: string; archived: boolean }[];
}) {
  const [state, onSubmit] = useFormAction(saveMember, {} as FormState);
  const [role, setRole] = useState(initial?.role ?? 'child');
  const [earns, setEarns] = useState(initial?.earnsRewards ?? true);
  const [earnsTouched, setEarnsTouched] = useState(Boolean(initial));
  const [color, setColor] = useState<MemberColor>(initial?.color ?? 'member-1');
  const [name, setName] = useState(initial?.displayName ?? '');

  function chooseRole(next: 'child' | 'adult') {
    setRole(next);
    if (!earnsTouched) setEarns(next === 'child');
  }

  const [userId, setUserId] = useState(initial?.userId ?? '');
  return (
    <form
      id={MEMBER_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={id ? 'Edit member' : 'Add a member'}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormGroup title="Name" foot="A first name or nickname is enough.">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="displayName"
            aria-label="Name"
            maxLength={40}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>

      <FormGroup title="Who they are" foot="Children never sign in; they use the board.">
        <FieldRow>
          <Segmented
            label="Who they are"
            name="role"
            options={[
              { value: 'child', label: 'Child' },
              { value: 'adult', label: 'Adult' },
            ]}
            value={role}
            onChange={(v) => chooseRole(v as 'child' | 'adult')}
          />
        </FieldRow>
      </FormGroup>

      <FormGroup title="Avatar">
        <li className="fw-cell">
          <fieldset className="fw-circles">
            <legend className="fw-visually-hidden">Avatar</legend>
            {AVATAR_KEYS.map((key) => (
              <label key={key} className="fw-press">
                <input
                  type="radio"
                  name="avatarKey"
                  value={key}
                  defaultChecked={(initial ? initial.avatarKey : 'owl') === key}
                  aria-label={key[0]!.toUpperCase() + key.slice(1)}
                  className="fw-visually-hidden"
                />
                <Avatar name={key} avatarKey={key} size={48} decorative />
              </label>
            ))}
            <label className="fw-press">
              <input
                type="radio"
                name="avatarKey"
                value="initials"
                defaultChecked={initial ? initial.avatarKey === null : false}
                aria-label="Initials"
                className="fw-visually-hidden"
              />
              <Avatar name={name || '?'} color={color} size={48} decorative />
            </label>
          </fieldset>
        </li>
      </FormGroup>

      <FormGroup title="Color">
        <li className="fw-cell">
          <fieldset className="fw-circles">
            <legend className="fw-visually-hidden">Color</legend>
            {MEMBER_COLORS.map((c) => (
              <label key={c} className="fw-press">
                <input
                  type="radio"
                  name="color"
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                  aria-label={COLOR_NAMES[c]}
                  className="fw-visually-hidden"
                />
                <span
                  className="fw-circles__swatch"
                  style={{ background: `var(--${c})` }}
                  aria-hidden
                />
              </label>
            ))}
          </fieldset>
        </li>
        <FieldRow label="Color name">
          <span className="fw-fcell__value">{COLOR_NAMES[color]}</span>
        </FieldRow>
      </FormGroup>

      <FormGroup foot="Members who earn rewards collect points, go through approval and count toward goals. On for children and off for adults to start; change it for anyone.">
        <FieldRow label="Birth year (optional)" htmlFor="member-birth-year">
          <input
            id="member-birth-year"
            className="fw-input fw-input--end"
            name="birthYear"
            inputMode="numeric"
            pattern="[0-9]{4}"
            defaultValue={initial?.birthYear ?? ''}
            autoComplete="off"
          />
        </FieldRow>
        <li className="fw-cell">
          <Switch
            label="Earns rewards"
            name="earnsRewards"
            checked={earns}
            onChange={(on) => {
              setEarns(on);
              setEarnsTouched(true);
            }}
          />
        </li>
      </FormGroup>

      {role === 'adult' ? (
        <FormGroup
          title="Their sign-in"
          foot={`Link the adult who is an admin, so their own tasks and reminders find them.${
            elsewhere.length > 0
              ? ` Already linked: ${elsewhere
                  .map((e) => `${e.email} to ${e.name}${e.archived ? ' (archived)' : ''}`)
                  .join('; ')}.`
              : ''
          }`}
        >
          <PickRow
            label="Their sign-in"
            name="userId"
            choices={[
              { value: '', label: 'Not linked' },
              ...admins.map((a) => ({ value: a.userId, label: a.email })),
            ]}
            value={userId}
            onChange={(v) => setUserId(v as string)}
          />
        </FormGroup>
      ) : (
        <FormGroup title="Their sign-in">
          <li className="fw-cell fw-fcell fw-fcell--read">
            <span className="fw-fcell__label">Sign-in</span>
            <span className="fw-fcell__value" data-testid="sign-in-child">
              Only an adult can have a sign-in. Choose Adult above to link one.
            </span>
          </li>
        </FormGroup>
      )}

      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
