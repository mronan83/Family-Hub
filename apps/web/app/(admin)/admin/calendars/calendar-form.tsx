'use client';

import { useState } from 'react';
import { Avatar, Banner, Icon, Switch, type AvatarKey, type MemberColor } from '@familywise/ui';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { FieldRow, FormGroup } from '../form-parts';
import { saveCalendar } from './actions';
import { calendarFormId } from './ids';
import { ColorRow } from './sheets';

export interface CalendarFormInitial {
  name: string;
  color: MemberColor;
  memberIds: string[];
  showOnBoard: boolean;
}

/** A person a calendar can be for: the family's members still in it, in the family's order. */
export interface CalendarPerson {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/**
 * [CAL-09][CAL-09-h][US-508] Who a calendar is for (WP-50, D-122) as faces (D-170 (6)): Everyone
 * first, then a face a person. Ticking a person clears Everyone; clearing every person ticks it
 * again; ticking it clears them. Everyone is the form's `wholeFamily`, each face a `memberIds`.
 */
function WhoFor({ members, initial }: { members: CalendarPerson[]; initial: string[] }) {
  const [ticked, setTicked] = useState(initial.filter((id) => members.some((m) => m.id === id)));
  return (
    <li className="fw-cell">
      <fieldset className="fw-faces">
        <legend className="fw-visually-hidden">Who it’s for</legend>
        <label className="fw-faces__one fw-press">
          <input
            className="fw-visually-hidden"
            type="checkbox"
            name="wholeFamily"
            checked={ticked.length === 0}
            onChange={(e) => e.target.checked && setTicked([])}
          />
          <span className="fw-faces__face fw-faces__face--family">
            <Icon name="family" size={26} />
            <span className="fw-faces__tick" aria-hidden="true">
              <Icon name="check" size={13} />
            </span>
          </span>
          Everyone
        </label>
        {members.map((m) => (
          <label key={m.id} className="fw-faces__one fw-press">
            <input
              className="fw-visually-hidden"
              type="checkbox"
              name="memberIds"
              value={m.id}
              checked={ticked.includes(m.id)}
              onChange={(e) =>
                setTicked((t) => (e.target.checked ? [...t, m.id] : t.filter((id) => id !== m.id)))
              }
            />
            <span className="fw-faces__face">
              <Avatar
                name={m.displayName}
                avatarKey={m.avatarKey}
                color={m.color}
                size={48}
                decorative
              />
              <span className="fw-faces__tick" aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
            </span>
            {m.displayName}
          </label>
        ))}
      </fieldset>
    </li>
  );
}

/**
 * [CAL-01][CAL-05][CAL-09][CAL-09-h] Add a calendar by its public link, or change one: its name,
 * color, who it's for and whether boards show it, grouped (D-170 (6)); Save or Add is on the sheet's
 * bar and sends this form by its id. The link is never shown again (it is in Vault); typing a new one
 * replaces it.
 */
export function CalendarForm({
  id,
  initial,
  members,
}: {
  id?: string;
  initial?: CalendarFormInitial;
  members: CalendarPerson[];
}) {
  const [state, onSubmit, pending] = useFormAction(saveCalendar, {} as FormState);
  const label = id ? `Edit ${initial?.name ?? 'calendar'}` : 'Add a calendar';
  const formId = calendarFormId(id);
  return (
    <form
      id={formId}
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
            maxLength={40}
            required
            defaultValue={initial?.name ?? ''}
            placeholder="Like “Family”"
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup
        title={id ? 'Replace the link' : 'Public link'}
        foot={
          id
            ? 'Optional. Leave it empty to keep the link it has.'
            : 'In Apple Calendar: the calendar’s Share, Public Calendar, Copy Link.'
        }
      >
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="url"
            type="text"
            inputMode="url"
            aria-label={id ? 'Replace the link' : 'Public link'}
            required={!id}
            placeholder="webcal://…"
            autoComplete="off"
            spellCheck={false}
          />
        </FieldRow>
      </FormGroup>
      <FormGroup title="Who it’s for">
        <WhoFor members={members} initial={initial?.memberIds ?? []} />
      </FormGroup>
      <FormGroup>
        <ColorRow initial={initial?.color ?? 'member-6'} />
        <li className="fw-cell">
          <Switch
            label="Show on the boards"
            name="showOnBoard"
            defaultChecked={initial?.showOnBoard ?? true}
          />
        </li>
      </FormGroup>
      {pending ? (
        <p className="fw-sheetline" role="status">
          {id ? 'Saving…' : 'Adding and syncing…'}
        </p>
      ) : null}
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
