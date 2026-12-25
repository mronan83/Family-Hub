'use client';
// [NFR-11][NFR-13][D-164] The sheet (WP-132): a modal <dialog> from the bottom on a phone (and on the
// board), in the middle on a laptop, solid over a dimming scrim, with Cancel and its one action on
// top. It opens and closes on the spring's linear() curve, run by the compositor. On a phone a
// finger drags it 1:1 from the grabber or the header; let go, it closes or settles back on the
// spring with the finger's velocity (the admin app), or on the same curve from where it is (the
// board, D-164 (2)). Escape, Cancel and the scrim close it; the focus goes back to what opened it.
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { project, rubberBand, SHEET_CLOSE, SHEET_OPEN, spring, type SpringRun } from './spring';

export interface SheetProps {
  open: boolean;
  /** Called once the sheet has closed by Cancel, Escape, the scrim or a drag. */
  onClose: () => void;
  title: string;
  cancelLabel?: string;
  /**
   * The sheet's one action, at the top end (Save). With `form`, it submits that form; with `name`
   * (and `value`), it submits the form the sheet sits in, as that button (WP-133: Today's Done).
   */
  action?: {
    label: string;
    onAction?: () => void;
    form?: string;
    name?: string;
    value?: string;
    disabled?: boolean;
    /** Its words for a screen reader, when the label alone is too short ("Mark Feed the dog done"). */
    ariaLabel?: string;
  };
  /** The board drags on the same curve as it opens, with no script spring after the finger. */
  surface?: 'admin' | 'board';
  /** [D-172] A board sheet that is a card of rows (WP-145): narrower, Close a button of its own. */
  fit?: 'rows';
  /**
   * [NFR-13-s] A page inside the sheet (WP-134: List settings' Categories): its top start reads
   * "‹ Back" and goes back a page instead of closing.
   */
  back?: { label: string; onBack: () => void };
  children: ReactNode;
}

type State = 'closed' | 'open' | 'closing';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** The panel's translateY on screen, mid-transition included. */
function shownY(el: HTMLElement) {
  const t = getComputedStyle(el).transform;
  return t && t !== 'none' ? new DOMMatrixReadOnly(t).m42 : 0;
}

export function Sheet({
  open,
  onClose,
  title,
  cancelLabel = 'Cancel',
  action,
  surface = 'admin',
  fit,
  back,
  children,
}: SheetProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const run = useRef<SpringRun | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{
    id: number;
    y0: number;
    from: number;
    hist: { t: number; y: number }[];
  } | null>(null);
  const [state, setState] = useState<State>(open ? 'open' : 'closed');
  const first = useRef(true);

  const clearInline = () => {
    if (panel.current) panel.current.style.cssText = '';
    if (scrim.current) scrim.current.style.cssText = '';
  };
  const finish = (byUser: boolean) => {
    clearTimeout(timer.current);
    run.current?.stop();
    run.current = null;
    clearInline();
    dialog.current?.close();
    setState('closed');
    opener.current?.focus({ preventScroll: true });
    if (byUser) onClose();
  };
  /** Closes on the CSS curve from wherever the panel is. */
  const close = (byUser = true) => {
    run.current?.stop();
    run.current = null;
    clearInline();
    setState('closing');
    clearTimeout(timer.current);
    const p = panel.current;
    const ms = p
      ? parseFloat(getComputedStyle(p).getPropertyValue('--spring-close-dur')) || 480
      : 0;
    timer.current = setTimeout(() => finish(byUser), ms + 30);
  };

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement as HTMLElement | null;
      d.showModal();
      // Where overflow: clip isn't known, undo the scroll showModal()'s focus made (see ui.css).
      d.scrollTop = 0;
      if (first.current) {
        // Open from the start (a link to it): no animation.
        setState('open');
      } else {
        setState('closed');
        // Start from the closed place, then let the transition run to open.
        requestAnimationFrame(() => {
          panel.current?.getBoundingClientRect();
          setState('open');
        });
      }
    } else if (!open && d.open && state === 'open') {
      close(false);
    }
    first.current = false;
    // Runs on `open` only.
  }, [open]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      run.current?.stop();
    },
    [],
  );

  /** [D-162 (9)] Tab and Shift+Tab go round the sheet's own controls, never out to the browser. */
  const keepTab = (e: ReactKeyboardEvent<HTMLDialogElement>) => {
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
  };

  const draggable = () =>
    !!panel.current &&
    getComputedStyle(panel.current).getPropertyValue('--sheet-drag').trim() === '1';

  const place = (y: number, height: number) => {
    const p = panel.current!;
    p.style.transition = 'none';
    p.style.transform = `translateY(${y}px)`;
    if (scrim.current) {
      scrim.current.style.transition = 'none';
      scrim.current.style.opacity = String(Math.max(0, Math.min(1, 1 - y / height)));
    }
  };

  const onDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (state !== 'open' || !draggable() || (e.target as Element).closest('button')) return;
    const p = panel.current!;
    const from = shownY(p); // grabbed mid-flight: it stops where it is
    run.current?.stop();
    run.current = null;
    place(from, p.offsetHeight);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      y0: e.clientY,
      from,
      hist: [{ t: e.timeStamp, y: e.clientY }],
    };
  };
  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const height = panel.current!.offsetHeight;
    const raw = d.from + (e.clientY - d.y0);
    place(raw < 0 ? -rubberBand(-raw, height) : raw, height);
    d.hist.push({ t: e.timeStamp, y: e.clientY });
    if (d.hist.length > 6) d.hist.shift();
  };
  const onUp = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const p = panel.current!;
    const height = p.offsetHeight;
    const y = shownY(p);
    const a = d.hist[0]!;
    const b = d.hist.at(-1)!;
    const velocity = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0;
    const dismiss = y + project(velocity) > height / 2;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (surface === 'board' || still) {
      // The compositor's curve, from where the finger left it.
      if (dismiss) close();
      else clearInline();
      return;
    }
    const shape = dismiss ? SHEET_CLOSE : SHEET_OPEN;
    run.current = spring({
      from: y,
      to: dismiss ? height : 0,
      velocity,
      ...shape,
      onUpdate: (v) => place(v, height),
      onDone: () => {
        run.current = null;
        if (dismiss) finish(true);
        else clearInline();
      },
    });
  };
  const dragProps = {
    onPointerDown: onDown,
    onPointerMove: onMove,
    onPointerUp: onUp,
    onPointerCancel: onUp,
  };

  return (
    <dialog
      ref={dialog}
      className="fw-bsheet"
      data-state={state}
      data-surface={surface}
      data-fit={fit}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={keepTab}
    >
      <div className="fw-bsheet__scrim" ref={scrim} onClick={() => close()} />
      <div className="fw-bsheet__panel" ref={panel}>
        <div className="fw-bsheet__grab" aria-hidden="true" {...dragProps}>
          <i />
        </div>
        <header className="fw-bsheet__head" {...dragProps}>
          {back ? (
            <button
              type="button"
              className="fw-bsheet__cancel fw-bsheet__back fw-press"
              onClick={back.onBack}
            >
              <svg
                className="fw-icon"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
              {back.label}
            </button>
          ) : (
            <button type="button" className="fw-bsheet__cancel fw-press" onClick={() => close()}>
              {cancelLabel}
            </button>
          )}
          <h2 id={titleId}>{title}</h2>
          {action ? (
            <button
              type={action.form || action.name ? 'submit' : 'button'}
              form={action.form}
              name={action.name}
              value={action.value}
              aria-label={action.ariaLabel}
              className="fw-bsheet__action fw-press"
              disabled={action.disabled}
              onClick={action.onAction}
            >
              {action.label}
            </button>
          ) : (
            <span className="fw-bsheet__spacer" />
          )}
        </header>
        <div className="fw-bsheet__body">{children}</div>
      </div>
    </dialog>
  );
}
