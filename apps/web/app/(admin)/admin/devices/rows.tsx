'use client';
// [DEV-09][NFR-13][D-170] The client parts of Boards and a board's page on the redesign (WP-137): rows
// that say how a thing is set and open one sheet with its form (Save on the sheet's bar), a red row
// that asks first, a form that applies as it is tapped, and the Theme picker. Each sheet
// holds the server's own forms, so every button sends what it sent before; only where it sits changes.
import { Icon, type IconName, Sheet } from '@familywise/ui';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

/** The event `OpenSheet` (groceries/sheets.tsx) sends: + in the page bar and on a heading. */
export const OPEN_EVENT = 'fw-open-sheet';

/**
 * A sheet closes as a form in it is sent, so the page's notice is in view after; it stays open for a
 * form or a button marked `data-keep` (a card moved up or down, "its own layout" switched), whose
 * answer is the sheet itself again.
 */
function closeOnSubmit(close: () => void) {
  return (e: FormEvent) => {
    const form = e.target as HTMLFormElement;
    const by = (e.nativeEvent as SubmitEvent).submitter;
    if (form.dataset.keep === undefined && by?.dataset.keep === undefined) close();
  };
}

/** Opens at first (by the address, or after a save that comes back to it), and again if it turns true. */
function useOpen(openAtFirst: boolean): [boolean, (on: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return [open, setOpen];
}

/**
 * [DEV-09-b][D-170 (2)] One or more rows that say how something is set ("Asleep 9:30 pm–6:30 am") and
 * open one sheet with its form: Sleep and wake's three rows open the one sheet. Save on its bar
 * submits the form `action.form`.
 */
export function SheetRows({
  rows,
  title,
  cancelLabel = 'Cancel',
  action,
  open: openAtFirst = false,
  children,
}: {
  rows: { label: string; value: ReactNode }[];
  title: string;
  cancelLabel?: string;
  action?: { label: string; form: string; ariaLabel?: string };
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useOpen(openAtFirst);
  return (
    <>
      {rows.map((r, i) => (
        <li key={r.label} className="fw-cell fw-pickrow">
          <button
            type="button"
            className="fw-fcell fw-press"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <span className="fw-fcell__label">{r.label}</span>
            <span className="fw-fcell__value">{r.value}</span>
            <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
          </button>
          {i === rows.length - 1 ? (
            <Sheet
              open={open}
              onClose={() => setOpen(false)}
              title={title}
              cancelLabel={cancelLabel}
              action={action}
            >
              <div onSubmit={closeOnSubmit(() => setOpen(false))}>{children}</div>
            </Sheet>
          ) : null}
        </li>
      ))}
    </>
  );
}

/**
 * [DEV-09-a] A row with an icon, its title and line, that opens a sheet: every board's Home screen and
 * Disconnected on Boards. `warning` is a line in amber, its sign before it.
 */
export function IconSheetRow({
  icon,
  tone = 'primary',
  title,
  sub,
  sheetTitle,
  cancelLabel = 'Close',
  action,
  open: openAtFirst = false,
  children,
}: {
  icon: IconName;
  tone?: 'primary' | 'reward' | 'plain';
  title: string;
  sub?: ReactNode;
  sheetTitle: string;
  cancelLabel?: string;
  action?: { label: string; form: string };
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useOpen(openAtFirst);
  return (
    <li className="fw-cell fw-cell--icon">
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="fw-cell__icon" data-tone={tone}>
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={sheetTitle}
        cancelLabel={cancelLabel}
        action={action}
      >
        <div onSubmit={closeOnSubmit(() => setOpen(false))}>{children}</div>
      </Sheet>
    </li>
  );
}

/**
 * [DEV-09-b][D-170 (4)] A red row that asks first: Disconnect Kitchen opens a sheet that says what
 * happens, with the red button that does it; Cancel at its start.
 */
export function AskFirstRow({
  icon,
  title,
  sheetTitle,
  open: openAtFirst = false,
  children,
}: {
  icon: IconName;
  title: string;
  sheetTitle: string;
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useOpen(openAtFirst);
  return (
    <li className="fw-cell fw-cell--icon fw-cell--danger">
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="fw-cell__icon" data-tone="missed">
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{title}</span>
        </span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={sheetTitle} cancelLabel="Cancel">
        <div onSubmit={closeOnSubmit(() => setOpen(false))}>{children}</div>
      </Sheet>
    </li>
  );
}

/**
 * [DEV-09-b][D-170 (3)] A form that applies as it is tapped: a change in it sends it, with the same
 * server action as its Save button did (a board's text size, its own layout).
 */
export function ApplyForm({
  action,
  label,
  keep = false,
  className,
  children,
}: {
  action: (form: FormData) => Promise<void>;
  label: string;
  /** Inside a sheet that stays open after it (its own layout). */
  keep?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form
      action={action}
      aria-label={label}
      className={className}
      data-keep={keep ? '' : undefined}
      onChange={(e) => e.currentTarget.requestSubmit()}
    >
      {children}
    </form>
  );
}

/**
 * [DEV-09-b][DEV-05][D-170 (3)] A board's Theme: its row opens a picker, and the theme tapped applies
 * at once (setBoardTheme), the sheet closing as it goes.
 */
export function ThemeRow({
  device,
  name,
  value,
  choices,
  action,
  open: openAtFirst = false,
}: {
  device: string;
  name: string;
  value: string;
  choices: readonly { value: string; label: string }[];
  action: (form: FormData) => Promise<void>;
  open?: boolean;
}) {
  const [open, setOpen] = useOpen(openAtFirst);
  const label = choices.find((c) => c.value === value)?.label ?? '';
  return (
    <li className="fw-cell fw-pickrow">
      <button
        type="button"
        className="fw-fcell fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className="fw-fcell__label">Theme</span>
        <span className="fw-fcell__value">{label}</span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Theme" cancelLabel="Close">
        <form
          action={action}
          aria-label={`Theme for ${name}`}
          onChange={(e) => e.currentTarget.requestSubmit()}
          onSubmit={() => setOpen(false)}
        >
          <input type="hidden" name="id" value={device} />
          <section className="fw-group">
            <ul className="fw-group__list" role="list" aria-label={`Theme for ${name}`}>
              {choices.map((c) => (
                <li key={c.value} className="fw-cell">
                  <label className="fw-checkrow">
                    <input
                      className="fw-visually-hidden"
                      type="radio"
                      name="theme"
                      value={c.value}
                      defaultChecked={c.value === value}
                    />
                    <span>{c.label}</span>
                    <Icon name="check" size={22} className="fw-checkrow__mark" />
                  </label>
                </li>
              ))}
            </ul>
            <p className="fw-group__foot">{name} switches as soon as you pick one.</p>
          </section>
        </form>
      </Sheet>
    </li>
  );
}

/** [DEV-09-a] A button that opens Add a board: the row a household with no board yet has. */
export function AddBoardRow() {
  return (
    <li className="fw-cell fw-cell--icon">
      <button
        type="button"
        className="fw-cell__hit fw-press"
        aria-haspopup="dialog"
        onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: 'add-board' }))}
      >
        <span className="fw-cell__icon" data-tone="primary">
          <Icon name="plus" size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">Add a board</span>
          <span className="fw-cell__sub">No boards yet. Pair the first one.</span>
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </button>
    </li>
  );
}
