'use client';
// [CAL-09-h][CHR-10-a][D-170 (6), (10)] The client parts of Calendars and Tags on the redesign
// (WP-137): a calendar's row that opens its sheet, a sheet that + opens (Add a calendar, Add a tag),
// and a color as a row that opens its sheet of colors. Each sheet holds the server's own forms, so
// every button sends what it sent before; only where it sits changes.
import { Icon, type MemberColor, MEMBER_COLORS, Sheet } from '@familywise/ui';
import { type ReactNode, useEffect, useState } from 'react';
import { COLOR_NAMES } from '@/lib/members';
import { FormGroup } from '../form-parts';

/** The event `OpenSheet` (groceries/sheets.tsx) sends with a sheet's name: + in the page bar. */
const OPEN_EVENT = 'fw-open-sheet';

/** Opens a sheet by the address (`?open=`, after a save in it) once the page is drawn. */
function useOpenAtFirst(openAtFirst: boolean, setOpen: (on: boolean) => void) {
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst, setOpen]);
}

/**
 * [CAL-09-h] A calendar's row: its color, name, line (who it's for, its sync, what's coming up) and,
 * while it can't sync, the warning in amber with why; a tap opens its sheet, Cancel at its start and
 * Save (its form, by id) at its end. The sheet stays open while its form is sent, so a refusal shows
 * in it; the calendar saved in comes back open (`open`, NFR-18-i). Each opening starts from what is
 * saved.
 */
export function CalendarSheetRow({
  name,
  color,
  line,
  warning,
  formId,
  open: openAtFirst = false,
  children,
}: {
  name: string;
  color: MemberColor;
  line: string;
  warning: string | null;
  /** The id of the calendar's form, which Save on the sheet's bar sends. */
  formId: string;
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);
  useOpenAtFirst(openAtFirst, setOpen);
  return (
    <li className="fw-cell fw-cell--icon">
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpened((n) => n + 1);
          setOpen(true);
        }}
      >
        <span
          className="fw-calrow__dot"
          style={{ background: `var(--${color}-line)` }}
          aria-hidden
        />
        <span className="fw-cell__text">
          <span className="fw-cell__title">{name}</span>
          {line ? <span className="fw-cell__sub">{line}</span> : null}
          {warning ? (
            <span className="fw-cell__sub">
              <span className="fw-calrow__warn">
                <Icon name="warning" size={16} />
                {warning}
              </span>
            </span>
          ) : null}
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={name}
        action={{ label: 'Save', form: formId, ariaLabel: `Save ${name}` }}
      >
        {/* Drawn once it is first opened, so a long list of calendars stays light. */}
        {opened > 0 || openAtFirst ? (
          <div key={opened} className="fw-calsheet">
            {children}
          </div>
        ) : null}
      </Sheet>
    </li>
  );
}

/**
 * [CAL-09-h][CHR-10-a] A sheet with no row of its own, opened by an `OpenSheet` button of its name
 * (+ in the page bar and on the group's heading), or open at first (no calendar yet). Its action on
 * the bar sends its form by id (Add); it stays open while the form is sent, so a refusal shows in it.
 */
export function FormSheet({
  name,
  title,
  open: openAtFirst = false,
  action,
  children,
}: {
  name: string;
  title: string;
  open?: boolean;
  action: { label: string; form: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== name) return;
      setOpened((n) => n + 1);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, [name]);
  useOpenAtFirst(openAtFirst, setOpen);
  return (
    <Sheet open={open} onClose={() => setOpen(false)} title={title} action={action}>
      {/* Drawn once it is first opened: Add a tag's icon picker holds every icon. */}
      {opened > 0 || openAtFirst ? (
        <div key={opened} className="fw-calsheet">
          {children}
        </div>
      ) : null}
    </Sheet>
  );
}

/**
 * [CAL-09-h][CHR-10-a] Color as a row: the chosen color's swatch and name; a tap opens the sixteen
 * colors, each a radio named `name` with a check, Done on the bar and Cancel back to the color it
 * opened with. The radios are the form's own field, so the form sends what it sent before.
 */
export function ColorRow({ name = 'color', initial }: { name?: string; initial: MemberColor }) {
  const [color, setColor] = useState<MemberColor>(initial);
  const [atOpen, setAtOpen] = useState<MemberColor>(initial);
  const [open, setOpen] = useState(false);
  return (
    <li className="fw-cell fw-pickrow">
      <button
        type="button"
        className="fw-fcell fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setAtOpen(color);
          setOpen(true);
        }}
      >
        <span className="fw-fcell__label">Color</span>
        <span className="fw-fcell__value">
          <span
            className="fw-calrow__swatch"
            style={{ background: `var(--${color}-line)` }}
            aria-hidden
          />
          {COLOR_NAMES[color]}
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet
        open={open}
        onClose={() => {
          setColor(atOpen);
          setOpen(false);
        }}
        title="Color"
        action={{ label: 'Done', onAction: () => setOpen(false) }}
      >
        <FormGroup label="Color">
          {MEMBER_COLORS.map((c) => (
            <li key={c} className="fw-cell">
              <label className="fw-checkrow">
                <input
                  className="fw-visually-hidden"
                  type="radio"
                  name={name}
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                />
                <span
                  className="fw-calrow__swatch"
                  style={{ background: `var(--${c}-line)` }}
                  aria-hidden
                />
                <span>{COLOR_NAMES[c]}</span>
                <Icon name="check" size={22} className="fw-checkrow__mark" />
              </label>
            </li>
          ))}
        </FormGroup>
      </Sheet>
    </li>
  );
}
