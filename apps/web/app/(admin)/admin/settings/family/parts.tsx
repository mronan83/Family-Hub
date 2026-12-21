'use client';
// [ACC-08][D-170 (2), (3), (8)] Family options' client parts on the redesign (WP-137): a row that says
// how it is set and opens a sheet, a single choice that applies as it is tapped (the week's day,
// check-offs, °F or °C). Invite an admin and an invite's ⋯ are in ../../invite-form. Every form is
// the server's own, with the field names it had, so each sends what it sent before.
import { Icon, Segmented, Sheet } from '@familywise/ui';
import { type ReactNode, useEffect, useState } from 'react';

/** Submits the form a choice sits in, as it is tapped (D-170 (3)). */
const submitOnChange = (e: { currentTarget: HTMLInputElement }) =>
  e.currentTarget.form?.requestSubmit();

/**
 * [D-170 (2)] A row that says how it is set (its label, then its setting at the end) and opens a sheet
 * with what changes it. A form sent from the sheet closes it, so the notice that follows is in view;
 * a search stays, as its page comes back with what matched.
 */
export function FieldSheet({
  label,
  value,
  sheetTitle,
  open: openAtFirst = false,
  rowLabel,
  children,
}: {
  label: string;
  value: ReactNode;
  sheetTitle: string;
  open?: boolean;
  /** The row's name for a screen reader. */
  rowLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return (
    <li className="fw-cell fw-pickrow">
      <button
        type="button"
        className="fw-fcell fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={rowLabel}
        onClick={() => setOpen(true)}
      >
        <span className="fw-fcell__label">{label}</span>
        <span className="fw-fcell__value">{value}</span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={sheetTitle} cancelLabel="Close">
        <div
          onSubmit={(e) => {
            // A search (a GET form) keeps it open: the page comes back with what matched.
            if ((e.target as HTMLFormElement).method !== 'get') setOpen(false);
          }}
        >
          {children}
        </div>
      </Sheet>
    </li>
  );
}

/** [ACC-08-a] The week's days in its sheet: tapping one sets it (from the next week). */
export function WeekDays({
  days,
  chosen,
  keep,
  action,
}: {
  days: readonly string[];
  chosen: number;
  /** The day the week starts on now, which can be kept. */
  keep: string;
  action: (form: FormData) => Promise<void>;
}) {
  return (
    <form action={action} aria-label="The week starts on">
      <section className="fw-group">
        <ul className="fw-group__list" role="list" aria-label="Days">
          {days.map((d, i) => (
            <li key={d} className="fw-cell">
              <label className="fw-checkrow">
                <input
                  className="fw-visually-hidden"
                  type="radio"
                  name="day"
                  value={i}
                  defaultChecked={i === chosen}
                  onChange={submitOnChange}
                />
                <span>{d}</span>
                <Icon name="check" size={22} className="fw-checkrow__mark" />
              </label>
            </li>
          ))}
        </ul>
        <p className="fw-group__foot">
          A change starts with the next week. Tap a day and it’s set; until then you can keep {keep}
          .
        </p>
      </section>
    </form>
  );
}

/** [ACC-08-a][CHR-05] Check-offs: two rows with a check, applied as tapped. */
export function CheckOffs({
  mode,
  action,
}: {
  mode: 'on' | 'off';
  action: (form: FormData) => Promise<void>;
}) {
  const choices = [
    { value: 'off', label: 'Count straight away', hint: 'A parent can uncheck it later' },
    { value: 'on', label: 'Wait for a parent', hint: 'Each one waits in Waiting for you' },
  ];
  return (
    <form action={action} aria-label="Check-offs">
      <ul className="fw-group__list" role="list">
        {choices.map((c) => (
          <li key={c.value} className="fw-cell">
            <label className="fw-checkrow">
              <input
                className="fw-visually-hidden"
                type="radio"
                name="approval"
                value={c.value}
                defaultChecked={mode === c.value}
                onChange={submitOnChange}
              />
              <span>
                {c.label}
                <small>{c.hint}</small>
              </span>
              <Icon name="check" size={22} className="fw-checkrow__mark" />
            </label>
          </li>
        ))}
      </ul>
    </form>
  );
}

/** [ACC-08-a][BRD-04] °F or °C, as two segments, applied as tapped. */
export function UnitSegments({
  unit,
  action,
}: {
  unit: 'fahrenheit' | 'celsius';
  action: (form: FormData) => Promise<void>;
}) {
  // The unit tapped, until the page comes back with the one saved.
  const [picked, setPicked] = useState<{ from: string; to: string } | null>(null);
  const value = picked?.from === unit ? picked.to : unit;
  return (
    <form action={action} aria-label="Temperatures" className="fw-setseg">
      <Segmented
        label="Show temperatures in"
        name="unit"
        options={[
          { value: 'fahrenheit', label: '°F' },
          { value: 'celsius', label: '°C' },
        ]}
        value={value}
        onChange={(v, e) => {
          setPicked({ from: unit, to: v });
          // The tapped radio is already checked, so the form sends the new unit.
          e.currentTarget.form?.requestSubmit();
        }}
      />
    </form>
  );
}
