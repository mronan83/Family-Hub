'use client';
// [NFR-13][NFR-16][D-167] The parts every add and edit form is built from on the redesign (WP-135):
// the form's bar (a sheet's head on a phone, the page's bar on a laptop), a field on a grouped
// list's row, a row that opens a sheet of choices, faces to tick, the seven day circles, the
// stepper, chips to tick and rows with a check. Every choice is still a form field with the name
// it had, so each form sends what it sent before; only where it sits changes.
import {
  Avatar,
  type AvatarKey,
  Icon,
  type IconName,
  type MemberColor,
  Sheet,
} from '@familywise/ui';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';

/**
 * [NFR-13-z] A form's bar. On a phone: Cancel (or ‹ back), the title and Save on the bar's material
 * at the top; on a laptop: ‹ back, Cancel and Save above the large title. Save submits `form`.
 */
export function FormBar({
  title,
  sub,
  back,
  cancel,
  save,
  form,
}: {
  title: string;
  sub?: ReactNode;
  /** Where ‹ goes: the list the form belongs to. */
  back: { href: string; label: string };
  /** A new item's Cancel; an item's page has none (‹ back is its way out). */
  cancel?: { href: string; label?: string };
  save?: { label: string; disabled?: boolean; phoneLabel?: string };
  /** The id of the form Save submits. */
  form: string;
}) {
  const saveBtn = (cls: string, label: string) =>
    save ? (
      <button type="submit" form={form} className={cls} disabled={save.disabled}>
        {label}
      </button>
    ) : (
      <span />
    );
  return (
    <>
      <div className="fw-formbar">
        {cancel ? (
          <Link href={cancel.href} className="fw-pagebar__btn fw-press">
            {cancel.label ?? 'Cancel'}
          </Link>
        ) : (
          <Link href={back.href} className="fw-pagebar__btn fw-press">
            <Icon name="chevron-left" size={22} />
            {back.label}
          </Link>
        )}
        <p className="fw-formbar__title" aria-hidden="true">
          {title}
        </p>
        {saveBtn('fw-pagebar__btn fw-press', save?.phoneLabel ?? save?.label ?? '')}
      </div>
      <div className="fw-formlap">
        <Link href={back.href} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          {back.label}
        </Link>
        <span className="fw-pagebar__grow" />
        {cancel ? (
          <Link href={cancel.href} className="fw-pagebar__btn fw-press">
            {cancel.label ?? 'Cancel'}
          </Link>
        ) : null}
        {saveBtn('fw-btn fw-btn--primary fw-press', save?.label ?? '')}
      </div>
      <header className="fw-formhead">
        <h1 className="fw-type-large">{title}</h1>
        {sub ? <p>{sub}</p> : null}
      </header>
    </>
  );
}

/** A grouped list with its heading outside and its footnote under it. */
export function FormGroup({
  title,
  aside,
  foot,
  label,
  className,
  children,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  foot?: ReactNode;
  /** The list's name for a screen reader, when it has no heading. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`fw-group${className ? ` ${className}` : ''}`}>
      {title ? (
        <h2 className="fw-group__title">
          <span>{title}</span>
          {aside ? <span className="fw-group__aside">{aside}</span> : null}
        </h2>
      ) : null}
      <ul className="fw-group__list" role="list" aria-label={label}>
        {children}
      </ul>
      {foot ? <p className="fw-group__foot">{foot}</p> : null}
    </section>
  );
}

/** A field on a row: its label, then its input (or setting) at the row's end. */
export function FieldRow({
  label,
  htmlFor,
  children,
  className,
}: {
  label?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <li className={`fw-cell fw-fcell${className ? ` ${className}` : ''}`}>
      {label ? (
        htmlFor ? (
          <label className="fw-fcell__label" htmlFor={htmlFor}>
            {label}
          </label>
        ) : (
          <span className="fw-fcell__label">{label}</span>
        )
      ) : null}
      {children}
    </li>
  );
}

/** A field that can't change any more, with a lock (D-56, D-115). */
export function ReadRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="fw-cell fw-fcell fw-fcell--read">
      <span className="fw-fcell__label">{label}</span>
      <span className="fw-fcell__value" aria-readonly="true">
        {children}
      </span>
      <Icon name="lock" size={16} className="fw-fcell__lock" />
    </li>
  );
}

export interface Choice {
  value: string;
  label: string;
  /** A line under it in the sheet. */
  hint?: string;
  disabled?: boolean;
  /** Something before the words: a tag's color, an icon. */
  lead?: ReactNode;
}

/**
 * [CHR-01-a] A row that shows its setting and opens a sheet of its choices, each with a check (one,
 * or several with `multiple`). The choices are the form's own radios or tick boxes, named as the
 * drop-down or ticks they replace, so the form sends the same; Done closes it, Cancel puts back what
 * was chosen when it opened.
 */
/**
 * A row's sheet held by a parent that outlives the row (WP-142): a goal's rule changing kind draws its
 * Counts row again, and the sheet stays open, Cancel still going back to the value it opened with.
 */
export interface HeldSheet {
  open: boolean;
  atOpen: string | string[];
  set: (open: boolean, atOpen?: string | string[]) => void;
}

export function PickRow({
  label,
  name,
  choices,
  value,
  onChange,
  multiple = false,
  foot,
  none = 'None',
  rowLabel,
  held,
}: {
  label: string;
  name: string;
  choices: Choice[];
  /** The chosen value (or values, with `multiple`). */
  value: string | string[];
  onChange: (next: string | string[]) => void;
  multiple?: boolean;
  /** Words under the choices in the sheet. */
  foot?: ReactNode;
  /** The row's words when nothing is ticked (`multiple`). */
  none?: string;
  /** The row's words when they should differ from the chosen choice's label. */
  rowLabel?: string;
  /** Its sheet's state, held by a parent that outlives this row. */
  held?: HeldSheet;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const [ownAtOpen, setOwnAtOpen] = useState(value);
  const open = held ? held.open : ownOpen;
  const atOpen = held ? held.atOpen : ownAtOpen;
  const setOpen = (on: boolean) => (held ? held.set(on) : setOwnOpen(on));
  const setAtOpen = (v: string | string[]) => (held ? held.set(held.open, v) : setOwnAtOpen(v));
  const chosen = Array.isArray(value) ? value : [value];
  const shown =
    rowLabel ??
    (chosen.length === 0
      ? none
      : choices
          .filter((c) => chosen.includes(c.value))
          .map((c) => c.label)
          .join(', '));
  return (
    <li className="fw-cell fw-pickrow">
      <button
        type="button"
        className="fw-fcell fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (held) held.set(true, value);
          else {
            setAtOpen(value);
            setOpen(true);
          }
        }}
      >
        <span className="fw-fcell__label">{label}</span>
        <span className="fw-fcell__value">{shown}</span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet
        open={open}
        onClose={() => {
          onChange(atOpen);
          setOpen(false);
        }}
        title={label}
        action={{ label: 'Done', onAction: () => setOpen(false) }}
      >
        <FormGroup label={label} foot={foot}>
          {choices.map((c) => (
            <li key={c.value} className="fw-cell">
              <label className="fw-checkrow">
                {multiple ? (
                  <span className="fw-checkrow__box" aria-hidden="true">
                    <Icon name="check" size={16} />
                  </span>
                ) : null}
                <input
                  className="fw-visually-hidden"
                  type={multiple ? 'checkbox' : 'radio'}
                  name={name}
                  value={c.value}
                  disabled={c.disabled}
                  checked={chosen.includes(c.value)}
                  onChange={(e) => {
                    if (!multiple) return onChange(c.value);
                    const on = e.currentTarget.checked;
                    onChange(on ? [...chosen, c.value] : chosen.filter((v) => v !== c.value));
                  }}
                />
                {c.lead}
                <span>
                  {c.label}
                  {c.hint ? <small>{c.hint}</small> : null}
                </span>
                {multiple ? null : <Icon name="check" size={22} className="fw-checkrow__mark" />}
              </label>
            </li>
          ))}
        </FormGroup>
      </Sheet>
    </li>
  );
}

/** Choices as rows with a check, in place (a goal's Repeats and What it pays). */
export function CheckRows({
  name,
  choices,
  value,
  onChange,
}: {
  name: string;
  choices: Choice[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <>
      {choices.map((c) => (
        <li key={c.value} className="fw-cell">
          <label className="fw-checkrow">
            <input
              className="fw-visually-hidden"
              type="radio"
              name={name}
              value={c.value}
              disabled={c.disabled}
              checked={value === c.value}
              onChange={() => onChange(c.value)}
            />
            <span>
              {c.label}
              {c.hint ? <small>{c.hint}</small> : null}
            </span>
            <Icon name="check" size={22} className="fw-checkrow__mark" />
          </label>
        </li>
      ))}
    </>
  );
}

export interface Face {
  id: string;
  displayName: string;
  avatarKey: AvatarKey | null;
  color: MemberColor;
}

/** [CHR-01-a][RWD-01-a] Who it's for: faces to tick (or pick one, with `one`). */
export function Faces({
  name,
  legend,
  people,
  value,
  onChange,
  one = false,
  family,
  disabled = false,
}: {
  name: string;
  legend: string;
  people: Face[];
  value: string[];
  onChange: (next: string[]) => void;
  one?: boolean;
  /** "The whole family", as one more choice (a goal). */
  family?: { value: string; label: string };
  disabled?: boolean;
}) {
  const pick = (id: string, on: boolean) =>
    onChange(one ? [id] : on ? [...value, id] : value.filter((v) => v !== id));
  return (
    <li className="fw-cell">
      <fieldset className="fw-faces">
        <legend className="fw-visually-hidden">{legend}</legend>
        {people.map((m) => (
          <label key={m.id} className="fw-faces__one fw-press">
            <input
              className="fw-visually-hidden"
              type={one ? 'radio' : 'checkbox'}
              name={name}
              value={m.id}
              checked={value.includes(m.id)}
              disabled={disabled}
              onChange={(e) => pick(m.id, e.currentTarget.checked)}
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
        {family ? (
          <label className="fw-faces__one fw-press">
            <input
              className="fw-visually-hidden"
              type="radio"
              name={name}
              value={family.value}
              checked={value.includes(family.value)}
              disabled={disabled}
              onChange={() => pick(family.value, true)}
            />
            <span className="fw-faces__face fw-faces__face--family">
              <Icon name="family" size={26} />
              <span className="fw-faces__tick" aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
            </span>
            {family.label}
          </label>
        ) : null}
      </fieldset>
    </li>
  );
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** [CHR-01-a] Some days: seven day circles, Monday first, each a tick box named `name`. */
export function DayCircles({
  name,
  defaultDays,
}: {
  name: string;
  /** ISO weekdays, 1 Monday to 7 Sunday. */
  defaultDays: number[];
}) {
  return (
    <li className="fw-cell">
      <fieldset className="fw-weekdays">
        <legend className="fw-visually-hidden">Days of the week</legend>
        {DAY_NAMES.map((d, i) => (
          <label key={d} className="fw-press">
            <input
              className="fw-visually-hidden"
              type="checkbox"
              name={name}
              value={i + 1}
              defaultChecked={defaultDays.includes(i + 1)}
              aria-label={d}
            />
            <span aria-hidden="true">{d[0]}</span>
          </label>
        ))}
      </fieldset>
    </li>
  );
}

/** [CHR-01-a] − n +, the number itself a field (so 25 is typed, not tapped twenty times). */
export function Stepper({
  label,
  name,
  value,
  onChange,
  min = 0,
  max = 10000,
  id,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
  min?: number;
  max?: number;
  id?: string;
}) {
  const n = Number.parseInt(value, 10);
  const at = Number.isFinite(n) ? n : min;
  return (
    <FieldRow label={label} htmlFor={id}>
      <span className="fw-stepper">
        <button
          type="button"
          aria-label={`Fewer: ${label}`}
          disabled={at <= min}
          onClick={() => onChange(String(Math.max(min, at - 1)))}
        >
          −
        </button>
        <input
          id={id}
          className="fw-input"
          name={name}
          inputMode="numeric"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={`More: ${label}`}
          disabled={at >= max}
          onClick={() => onChange(String(Math.min(max, at + 1)))}
        >
          +
        </button>
      </span>
    </FieldRow>
  );
}

/** Chips to tick: a tag's (or a meal's Good for) tick box as a chip. */
export function TickChips({
  legend,
  name,
  choices,
  defaultValue,
  end,
}: {
  legend: string;
  name: string;
  choices: { value: string; label: string; dot?: string; icon?: IconName | null }[];
  defaultValue: string[];
  /** What follows the chips: a link. */
  end?: ReactNode;
}) {
  return (
    <li className="fw-cell">
      <fieldset className="fw-tagchips">
        <legend className="fw-visually-hidden">{legend}</legend>
        {choices.map((c) => (
          <label key={c.value} className="fw-press">
            <input
              className="fw-visually-hidden"
              type="checkbox"
              name={name}
              value={c.value}
              defaultChecked={defaultValue.includes(c.value)}
            />
            {c.dot ? (
              <span
                className="fw-tagchips__dot"
                style={{ background: `var(--${c.dot}-line)` }}
                aria-hidden="true"
              />
            ) : null}
            {c.icon ? <Icon name={c.icon} size={16} /> : null}
            {c.label}
          </label>
        ))}
        {end}
      </fieldset>
    </li>
  );
}
