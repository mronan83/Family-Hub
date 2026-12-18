'use client';

import {
  Banner,
  Button,
  DatePick,
  IconPicker,
  Segmented,
  Switch,
  type AvatarKey,
  type IconName,
  type MemberColor,
} from '@familywise/ui';
import Link from 'next/link';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import {
  ASSIGNMENT_LABELS,
  ASSIGNMENTS,
  DAY_TYPE_LABELS,
  DAY_TYPES,
  defaultAssignment,
  LUNCH_DAYS,
  LUNCH_DAYS_LABELS,
  WEEKDAYS,
  type Assignment,
  type ChoreInput,
  type Freq,
  type Kind,
  type LunchDays,
} from '@/lib/chores';
import { useFormAction } from '@/lib/forms';
import { LEAD_CHOICES } from '@/lib/reminder-settings';
import { DayCircles, Faces, FieldRow, FormGroup, PickRow, Stepper, TickChips } from '../form-parts';
import { saveChore } from './actions';

export interface MemberOption {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

export interface TagOption {
  id: string;
  name: string;
  color: MemberColor;
  icon: IconName | null;
}

const FREQ_LABELS: Record<Freq, string> = {
  daily: 'Every day',
  weekly: 'Some days',
  monthly: 'Monthly',
  once: 'Once',
};

/** The form's id: the bar's Save (outside the form) submits it. */
export const CHORE_FORM = 'chore-form';

/**
 * [CHR-01][CHR-09][CHR-10][CHR-11][CHR-13] Add or edit a chore (a routine) or a task (a to-do).
 * [CHR-01-a][D-167] As grouped rows (WP-135): Chore | Task, Name, Who it's for, When, On the board,
 * Tags, Private and More options; choices of two to four segmented, more as a row that opens a sheet.
 * Save sits in the form's bar. A new chore starts daily at 5 points and a new task once, today, at 0
 * points, until the admin changes them; a copy (CHR-22) starts as its original.
 */
export function ChoreForm({
  id,
  initial,
  defaultKind = 'chore',
  today,
  members,
  tags,
  approvalMode,
  offerVisibility,
  note,
}: {
  id?: string;
  initial?: ChoreInput;
  defaultKind?: Kind;
  /** Household-local today, "YYYY-MM-DD", for a new task's date. */
  today: string;
  members: MemberOption[];
  /** Active tags, plus any archived ones already on the item (shown, not offered). */
  tags: TagOption[];
  approvalMode: 'on' | 'off';
  /** Only an item's creator changes who sees it. */
  offerVisibility: boolean;
  /** [CHR-22] A line above the buttons: a copy's "starts fresh". */
  note?: string;
}) {
  const [state, onSubmit, pending] = useFormAction(saveChore, {} as FormState);
  const [kind, setKind] = useState<Kind>(initial?.kind ?? defaultKind);
  const [freq, setFreq] = useState<Freq>(
    initial?.schedule.freq ?? (defaultKind === 'task' ? 'once' : 'daily'),
  );
  const [points, setPoints] = useState(String(initial?.points ?? (defaultKind === 'task' ? 0 : 5)));
  const [assignment, setAssignment] = useState<Assignment>(
    initial?.assignment ?? defaultAssignment(initial?.kind ?? defaultKind),
  );
  const [who, setWho] = useState<string[]>(initial?.assignees ?? []);
  const people = who.length;
  const [remind, setRemind] = useState(
    initial?.remindLeadMinutes == null ? '' : String(initial.remindLeadMinutes),
  );
  const [opens, setOpens] = useState<string>(initial?.opens ?? '');
  const [approval, setApproval] = useState<string>(initial?.approval ?? 'inherit');
  const [dayTypes, setDayTypes] = useState<string[]>(initial?.dayTypes ?? [...DAY_TYPES]);
  const [lunchDays, setLunchDays] = useState<LunchDays | null>(initial?.lunchDays ?? null);
  const [touched, setTouched] = useState({
    points: Boolean(initial),
    freq: Boolean(initial),
    assignment: Boolean(initial),
  });
  const s = initial?.schedule;
  // [NFR-16][D-128] The date and the time written as the mockups write them (DatePick).
  const [firstDate] = useState(s?.freq === 'once' ? s.on_date : today);
  const [onDate, setOnDate] = useState(firstDate);
  const [firstTime] = useState(initial?.dueTime ?? '');
  const [dueTime, setDueTime] = useState(firstTime);
  const [monthDay, setMonthDay] = useState(
    String(s?.freq === 'monthly' ? (s.by_month_day[0] ?? 1) : 1),
  );

  function chooseKind(next: Kind) {
    setKind(next);
    if (!touched.points) setPoints(next === 'task' ? '0' : '5');
    if (!touched.freq) setFreq(next === 'task' ? 'once' : 'daily');
    if (!touched.assignment) setAssignment(defaultAssignment(next));
  }

  const names = (ids: string[]) =>
    members.filter((m) => ids.includes(m.id)).map((m) => m.displayName);
  const whoLine =
    people === 0
      ? 'Anyone in the family.'
      : `${names(who).join(' and ')}. None chosen means anyone in the family.`;

  return (
    <form
      id={CHORE_FORM}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={id ? 'Edit item' : 'Add an item'}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <input type="hidden" name="visibilityOffered" value={String(offerVisibility)} />

      <div className="fw-topseg">
        <Segmented
          label="What it is"
          name="kind"
          options={[
            { value: 'chore', label: 'Chore' },
            { value: 'task', label: 'Task' },
          ]}
          value={kind}
          onChange={(v) => chooseKind(v as Kind)}
        />
      </div>
      <p className="fw-formfoot">
        {kind === 'chore'
          ? 'A routine. If it isn’t done on its day, it counts as missed.'
          : 'A to-do. It stays open, and shows as overdue, until it’s done.'}
      </p>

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
            placeholder={kind === 'task' ? 'Book the dentist' : 'Make bed'}
          />
        </FieldRow>
      </FormGroup>

      <FormGroup
        title="Who it’s for"
        foot={
          people > 1
            ? lunchDays
              ? 'Everyone does their own, because each child has their own lunch.'
              : assignment === 'each'
                ? 'Each person has their own to check off, like making their own bed.'
                : 'Done once, by whoever gets to it, like feeding the dog.'
            : whoLine
        }
      >
        <Faces
          name="assignees"
          legend="Who it’s for"
          people={members}
          value={who}
          onChange={setWho}
        />
        {/* [CHR-18] Only a question once there are several people (D-47). */}
        {people > 1 && !lunchDays ? (
          <FieldRow>
            <Segmented
              label="With several people"
              name="assignment"
              options={ASSIGNMENTS.map((a) => ({ value: a, label: ASSIGNMENT_LABELS[a] }))}
              value={assignment}
              onChange={(v) => {
                setAssignment(v as Assignment);
                setTouched((t) => ({ ...t, assignment: true }));
              }}
            />
          </FieldRow>
        ) : null}
      </FormGroup>
      {people > 1 && !lunchDays ? null : (
        <input type="hidden" name="assignment" value={lunchDays ? 'each' : assignment} />
      )}

      <FormGroup
        title="When"
        foot="A time orders the day into morning, after school and evening. It never changes points. Reminders go to people who turned them on."
      >
        <FieldRow>
          <Segmented
            label="How often"
            name="freq"
            options={(Object.keys(FREQ_LABELS) as Freq[]).map((f) => ({
              value: f,
              label: FREQ_LABELS[f],
            }))}
            value={freq}
            onChange={(v) => {
              setFreq(v as Freq);
              setTouched((t) => ({ ...t, freq: true }));
            }}
          />
        </FieldRow>
        {freq === 'weekly' ? (
          <DayCircles
            name="weekdays"
            defaultDays={
              s?.freq === 'weekly' ? s.by_weekday : WEEKDAYS.filter((d) => d <= 5).map(Number)
            }
          />
        ) : null}
        {freq === 'monthly' ? (
          <Stepper
            label="Day of the month"
            name="monthDay"
            value={monthDay}
            onChange={setMonthDay}
            min={1}
            max={31}
          />
        ) : null}
        {freq === 'once' ? (
          <FieldRow label={kind === 'task' ? 'Due date' : 'Date'}>
            <DatePick
              type="date"
              name="onDate"
              label={kind === 'task' ? 'Due date' : 'Date'}
              value={onDate}
              initial={firstDate}
              onValue={setOnDate}
              className="fw-pick--row"
            />
          </FieldRow>
        ) : null}
        <FieldRow label="Due time">
          <DatePick
            type="time"
            name="dueTime"
            label="Due time (optional)"
            value={dueTime}
            initial={firstTime}
            onValue={setDueTime}
            empty="Anytime"
            className="fw-pick--row"
          />
        </FieldRow>
        <PickRow
          label="Reminders"
          name="remindLeadMinutes"
          choices={[
            { value: '', label: 'As each person chose' },
            ...LEAD_CHOICES.map((c) => ({ value: String(c.minutes), label: c.label })),
          ]}
          value={remind}
          onChange={(v) => setRemind(v as string)}
          foot="For people who turned reminders on. An item without a time reminds at their morning time. Each person switches an item’s reminders on or off with its bell in My tasks."
        />
      </FormGroup>

      <FormGroup title="On the board" foot="Only members who earn rewards collect points.">
        <IconPicker
          variant="row"
          legend="Icon"
          selected={initial?.icon ?? 'chore-bed'}
          start="home"
        />
        {/* [MEAL-09] What a tap on the board opens (WP-49, D-95). */}
        <PickRow
          label="A tap"
          name="opens"
          choices={[
            { value: '', label: 'Checks it off' },
            {
              value: 'lunches',
              label: 'Opens Lunches',
              hint: 'For example, “Pick next week’s lunches”: a tap opens the child’s coming week on Lunches, and Done there checks it off.',
            },
          ]}
          value={opens}
          onChange={(v) => setOpens(v as string)}
        />
        <Stepper
          label="Points"
          name="points"
          value={points}
          onChange={(v) => {
            setPoints(v);
            setTouched((t) => ({ ...t, points: true }));
          }}
        />
      </FormGroup>

      {tags.length > 0 ? (
        <FormGroup title="Tags">
          <TickChips
            legend="Tags"
            name="tags"
            choices={tags.map((t) => ({
              value: t.id,
              label: t.name,
              dot: t.color,
              icon: t.icon,
            }))}
            defaultValue={initial?.tags ?? []}
            end={<Link href="/admin/tags">Add or change tags</Link>}
          />
        </FormGroup>
      ) : (
        <p className="fw-formfoot">
          No tags yet. <Link href="/admin/tags">Add tags</Link> to filter the list and set goals by
          category.
        </p>
      )}

      {offerVisibility ? (
        <FormGroup foot="Only you and the people it’s for who sign in can see it. It never shows on the board.">
          <li className="fw-cell">
            <Switch
              label="Private"
              name="private"
              defaultChecked={initial?.visibility === 'private'}
            />
          </li>
        </FormGroup>
      ) : null}

      <FormGroup
        title="More options"
        foot="For example, homework on school days only, or packing a lunch only on days a child brings one. These follow the school year once it’s set up, and each child’s lunch on the Meals page."
      >
        <PickRow
          label="Approval"
          name="approval"
          choices={[
            { value: 'inherit', label: `Family setting (approval is ${approvalMode})` },
            { value: 'required', label: 'Always needs a parent’s OK' },
            { value: 'none', label: 'Never needs a parent’s OK' },
          ]}
          rowLabel={approval === 'inherit' ? `Family setting (${approvalMode})` : undefined}
          value={approval}
          onChange={(v) => setApproval(v as string)}
        />
        <PickRow
          label="On these days"
          name="dayTypes"
          multiple
          choices={DAY_TYPES.map((d) => ({ value: d, label: DAY_TYPE_LABELS[d] }))}
          rowLabel={dayTypes.length === DAY_TYPES.length ? 'Every kind of day' : undefined}
          value={dayTypes}
          onChange={(v) => setDayTypes(v as string[])}
          foot="For example, homework on school days only."
        />
        {/* [CHR-19] Follows each child's school lunch (WP-61, D-86). */}
        <PickRow
          label="School lunch"
          name="lunchDays"
          choices={[
            { value: '', label: 'Any day' },
            ...LUNCH_DAYS.map((l) => ({ value: l, label: LUNCH_DAYS_LABELS[l] })),
          ]}
          value={lunchDays ?? ''}
          onChange={(v) => {
            const next = ((v as string) || null) as LunchDays | null;
            setLunchDays(next);
            if (next) setAssignment('each');
          }}
          foot="For example, packing a lunch or emptying the lunch box only on days a child brings lunch. It never comes up for an adult, or on a day without school."
        />
      </FormGroup>

      {note ? <p className="fw-formfoot">{note}</p> : null}
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {id ? null : (
        <div className="fw-formend">
          <Button type="submit" variant="secondary" name="then" value="another" disabled={pending}>
            Save and add another
          </Button>
        </div>
      )}
    </form>
  );
}
