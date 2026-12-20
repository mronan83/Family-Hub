'use client';

import { Banner, Button, DatePick, Switch, type AvatarKey, type MemberColor } from '@familywise/ui';
import { useEffect, useRef, useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import {
  CLOSURE_LABELS,
  CLOSURE_TYPES,
  type ClosureType,
  type SchoolYearInput,
} from '@/lib/school';
import { CheckRows, Faces, FieldRow, FormGroup } from '../form-parts';
import { saveClosure, saveFollowers, saveLunchCutoff, saveSchoolYear, saveTerm } from './actions';

/** [D-170 (7)] The ids of the forms a sheet's bar submits (Add, Save). */
export const YEAR_FORM = 'school-year-form';
export const DAY_OFF_FORM = 'day-off-form';
export const TERM_FORM = 'term-form';
export const LUNCH_FORM = 'lunch-form';

function Message({ state }: { state: FormState }) {
  return state.message ? <Banner kind="notice">{state.message}</Banner> : null;
}

/**
 * [SCH-01] Add or edit a school year. [D-170 (7)] Grouped, in a sheet (Add a school year from +, or
 * the year's Dates and name rows): Name and School, First day and Last day, and Default a switch;
 * Add or Save on the sheet's bar.
 */
export function SchoolYearForm({ id, initial }: { id?: string; initial?: SchoolYearInput }) {
  const [state, onSubmit] = useFormAction(saveSchoolYear, {} as FormState);
  const [start, setStart] = useState(initial?.startDate ?? '');
  const [end, setEnd] = useState(initial?.endDate ?? '');
  return (
    <form
      id={YEAR_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={id ? 'Edit school year' : 'Add a school year'}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <FormGroup>
        <FieldRow label="Name" htmlFor="year-name">
          <input
            id="year-name"
            className="fw-input fw-input--end fw-school__text"
            name="name"
            maxLength={40}
            required
            placeholder="2026–27"
            defaultValue={initial?.name ?? ''}
            autoComplete="off"
          />
        </FieldRow>
        <FieldRow label="School" htmlFor="year-school">
          <input
            id="year-school"
            className="fw-input fw-input--end fw-school__text"
            name="schoolName"
            maxLength={80}
            placeholder="Optional"
            defaultValue={initial?.schoolName ?? ''}
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup>
        <FieldRow label="First day">
          <DatePick
            type="date"
            name="startDate"
            label="First day"
            required
            initial={initial?.startDate ?? ''}
            value={start}
            onValue={setStart}
            empty="Choose"
          />
        </FieldRow>
        <FieldRow label="Last day">
          <DatePick
            type="date"
            name="endDate"
            label="Last day"
            required
            initial={initial?.endDate ?? ''}
            value={end}
            onValue={setEnd}
            empty="Choose"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup foot="Next year can be a default too, as long as the dates don’t overlap.">
        <li className="fw-cell">
          <Switch
            label="Default"
            hint="Everyone not given another year follows it"
            name="isDefault"
            defaultChecked={initial?.isDefault ?? true}
          />
        </li>
      </FormGroup>
      <Message state={state} />
    </form>
  );
}

/** [SCH-01] Add a break or a day off: one day, or a range. */
export function ClosureForm({
  schoolYearId,
  fromHome = false,
}: {
  schoolYearId: string;
  /** [NFR-17] On Home (WP-57): a day off to start with, and back to Home once saved. */
  fromHome?: boolean;
}) {
  const [state, onSubmit, pending] = useFormAction(saveClosure, {} as FormState);
  return (
    <form onSubmit={onSubmit} className="fw-form" aria-label="Add a day off">
      <input type="hidden" name="schoolYearId" value={schoolYearId} />
      {fromHome ? <input type="hidden" name="back" value="home" /> : null}
      <label className="fw-field">
        <span className="fw-field__label">Name</span>
        <input
          className="fw-input"
          name="name"
          maxLength={60}
          required
          placeholder="Winter break"
          autoComplete="off"
        />
      </label>
      <label className="fw-field">
        <span className="fw-field__label">Kind</span>
        <select className="fw-input" name="closureType" defaultValue={fromHome ? 'other' : 'break'}>
          {CLOSURE_TYPES.map((t) => (
            <option key={t} value={t}>
              {CLOSURE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>
      <div className="fw-dates">
        <label className="fw-field">
          <span className="fw-field__label">From</span>
          <input className="fw-input" type="date" name="startDate" required />
        </label>
        <label className="fw-field">
          <span className="fw-field__label">To (optional)</span>
          <input className="fw-input" type="date" name="endDate" />
        </label>
      </div>
      <p className="fw-field__help">
        A break makes its weekdays “Break”; any other kind makes them “Day off school”.
      </p>
      <Message state={state} />
      <div className="fw-actions">
        <Button type="submit" disabled={pending} icon="plus">
          Add day off
        </Button>
      </div>
    </form>
  );
}

/**
 * [SCH-01] Add a break or a day off on a school year's page. [D-170 (7)] A sheet from + on Breaks and
 * days off: its name, Kind as rows with a check, From and To; Add on the sheet's bar. (Home's School
 * today keeps `ClosureForm`, WP-129.)
 */
export function DayOffForm({ schoolYearId }: { schoolYearId: string }) {
  const [state, onSubmit] = useFormAction(saveClosure, {} as FormState);
  const [kind, setKind] = useState<ClosureType>('break');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  return (
    <form
      id={DAY_OFF_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label="Add a day off"
    >
      <input type="hidden" name="schoolYearId" value={schoolYearId} />
      <FormGroup>
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Name"
            maxLength={60}
            required
            placeholder="Like “Winter break”"
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup
        title="Kind"
        label="Kind"
        foot="A break makes its weekdays “Break”; any other kind makes them “Day off school”."
      >
        <CheckRows
          name="closureType"
          choices={CLOSURE_TYPES.map((t) => ({ value: t, label: CLOSURE_LABELS[t] }))}
          value={kind}
          onChange={(v) => setKind(v as ClosureType)}
        />
      </FormGroup>
      <FormGroup foot="One day, or a break of several.">
        <FieldRow label="From">
          <DatePick
            type="date"
            name="startDate"
            label="From"
            required
            initial=""
            value={from}
            onValue={setFrom}
            empty="Choose"
          />
        </FieldRow>
        <FieldRow label="To">
          <DatePick
            type="date"
            name="endDate"
            label="To (optional)"
            initial=""
            value={to}
            onValue={setTo}
            empty="Optional"
          />
        </FieldRow>
      </FormGroup>
      <Message state={state} />
    </form>
  );
}

/**
 * [SCH-01] Add a term (for reference and, later, goal windows). [D-170 (7)] A sheet from + on Terms:
 * its name, From and To; Add on the sheet's bar.
 */
export function TermForm({ schoolYearId }: { schoolYearId: string }) {
  const [state, onSubmit] = useFormAction(saveTerm, {} as FormState);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  return (
    <form
      id={TERM_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label="Add a term"
    >
      <input type="hidden" name="schoolYearId" value={schoolYearId} />
      <FormGroup>
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Name"
            maxLength={40}
            required
            placeholder="Like “Fall”"
            autoComplete="off"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup foot="Terms are for reference, and later for goal dates.">
        <FieldRow label="From">
          <DatePick
            type="date"
            name="startDate"
            label="From"
            required
            initial=""
            value={from}
            onValue={setFrom}
            empty="Choose"
          />
        </FieldRow>
        <FieldRow label="To">
          <DatePick
            type="date"
            name="endDate"
            label="To"
            required
            initial=""
            value={to}
            onValue={setTo}
            empty="Choose"
          />
        </FieldRow>
      </FormGroup>
      <Message state={state} />
    </form>
  );
}

export interface FollowerOption {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/**
 * [SCH-02] Who follows this school year instead of the default. [D-170 (3)] Faces that apply as
 * tapped: each tap sends the form as Save did, and the notice follows as before.
 */
export function FollowersForm({
  schoolYearId,
  members,
  following,
}: {
  schoolYearId: string;
  members: FollowerOption[];
  following: string[];
}) {
  const [state, onSubmit, pending] = useFormAction(saveFollowers, {} as FormState);
  const [picked, setPicked] = useState(following);
  const [tapped, setTapped] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Sent once React has drawn the tap, so the form sends the faces as they now stand.
    if (tapped > 0) form.current?.requestSubmit();
  }, [tapped]);
  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      className="fw-form"
      aria-label="Who follows this school year"
      aria-busy={pending}
    >
      <input type="hidden" name="schoolYearId" value={schoolYearId} />
      <ul className="fw-group__list" role="list">
        <Faces
          name="members"
          legend="Who follows it"
          people={members}
          value={picked}
          onChange={(next) => {
            setPicked(next);
            setTapped((n) => n + 1);
          }}
        />
      </ul>
      <Message state={state} />
    </form>
  );
}

/**
 * [MEAL-09][US-707] Lunch changes on the board close at a time each morning (D-95). [D-170 (7)] A
 * sheet from the Lunch changes row: the time, Save on the sheet's bar.
 */
export function LunchForm({ cutoff, help }: { cutoff: string; help: string }) {
  const [time, setTime] = useState(cutoff);
  return (
    <form
      id={LUNCH_FORM}
      action={saveLunchCutoff}
      className="fw-form fw-groupform"
      aria-label="Lunch changes"
    >
      <FormGroup foot={help}>
        <FieldRow label="Today’s lunch can change until">
          <DatePick
            type="time"
            name="cutoff"
            label="Today’s lunch can change until"
            required
            initial={cutoff}
            value={time}
            onValue={setTime}
          />
        </FieldRow>
      </FormGroup>
    </form>
  );
}
