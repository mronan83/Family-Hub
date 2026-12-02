'use client';

import { Icon, type IconName } from '@familywise/ui';
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/**
 * [NFR-17][US-109] A Home quick-action tile that opens a sheet (WP-129, D-162): Give a penalty, Add a
 * meal and School today. The sheet is a modal dialog, from the bottom on a phone and in the middle on
 * a laptop, as the app's other sheets (Add to groceries, Do again). It keeps the focus inside while
 * open (Tab and Shift+Tab go round), closes on Escape, its close button and a tap on the scrim, and
 * gives the focus back to its tile. Its content is whatever the tile holds (a form, links).
 */
export function QuickSheet({
  id,
  icon,
  label,
  line,
  tone,
  narrow = false,
  open: openAtFirst = false,
  children,
}: {
  /** The tile's id, for a link or a redirect back to it (`/admin#penalties`). */
  id?: string;
  icon: IconName;
  /** The tile's name, and the sheet's heading. */
  label: string;
  /** A short line under the tile's name ("A school day"). */
  line?: string;
  /** The penalty tint, as Give a penalty's icon elsewhere. */
  tone?: 'penalty';
  /** A narrower sheet on a laptop, for a choice or a short form. */
  narrow?: boolean;
  /** Open at first: the dev page's pictures only. */
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  const dialog = useRef<HTMLDialogElement>(null);
  const tile = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const iconClass =
    tone === 'penalty' ? 'fw-quick__icon fw-quick__icon--penalty' : 'fw-quick__icon';

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    // The sheet itself takes the focus, as the app's other sheets do; Tab goes on to its controls.
    if (open && !d.open) {
      d.showModal();
      box.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  function close() {
    // Closed at once, so the focus guard below never pulls the focus back into a closing sheet.
    if (dialog.current?.open) dialog.current.close();
    setOpen(false);
    tile.current?.focus();
  }

  // Tab and Shift+Tab go round the sheet's own controls, never out to the page or the browser.
  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== 'Tab' || !dialog.current) return;
    const all = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
    if (all.length === 0) return;
    const first = all[0]!;
    const last = all[all.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <li id={id}>
      <button
        ref={tile}
        type="button"
        className="fw-quick__tile"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className={iconClass}>
          <Icon name={icon} size={24} />
        </span>
        <span className="fw-quick__name">{label}</span>
        {line ? <span className="fw-quick__line2">{line}</span> : null}
      </button>
      <dialog
        ref={dialog}
        className="fw-sheet fw-sheet--quick"
        aria-labelledby={headingId}
        // Escape: the browser's cancel, closed our way so the focus goes back to the tile.
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={onKeyDown}
        // A browser whose Tab skips some controls (Safari skips links) may still send the focus out:
        // it comes back to the sheet's first control.
        onBlur={(e) => {
          const d = dialog.current;
          if (!d?.open || (e.relatedTarget && d.contains(e.relatedTarget as Node))) return;
          requestAnimationFrame(() => {
            if (d.open && !d.contains(document.activeElement)) {
              d.querySelector<HTMLElement>(FOCUSABLE)?.focus();
            }
          });
        }}
      >
        <div className="fw-sheet__scrim" onClick={close} aria-hidden="true" />
        <div
          ref={box}
          tabIndex={-1}
          className={narrow ? 'fw-sheet__box fw-sheet__box--narrow' : 'fw-sheet__box'}
        >
          <div className="fw-sheet__head">
            <span className={iconClass}>
              <Icon name={icon} size={24} />
            </span>
            <h2 id={headingId}>{label}</h2>
            <button type="button" className="fw-sheet__close" aria-label="Close" onClick={close}>
              <Icon name="close" size={24} />
            </button>
          </div>
          {open ? children : null}
        </div>
      </dialog>
    </li>
  );
}
