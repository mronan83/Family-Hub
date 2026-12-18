'use client';

import { Icon, Sheet } from '@familywise/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { HOLD_MS } from '../hold-row';

/** A press that moves further than this is a scroll, not a hold. */
const SLOP_PX = 10;

/**
 * [CHR-23-d][D-167] A row of Chores on the redesign (WP-135): its icon and two lines, with ⋯ opening
 * a sheet of what can be done with it; pressing and holding the row, by touch or mouse, opens the
 * same sheet (D-132 Q5, kept). A choice in the sheet closes it once its work has started.
 */
export function MenuRow({
  id,
  menuLabel,
  menuTitle,
  open: openAtFirst = false,
  menu,
  children,
}: {
  id?: string;
  /** The ⋯ button's name: "More for Homework". */
  menuLabel: string;
  /** The sheet's title: the item's name. */
  menuTitle: string;
  /** Open at first (the dev page's picture of an open menu). */
  open?: boolean;
  menu: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Opened by the address (the dev page's picture): after a sheet it sits in has opened.
    if (!openAtFirst) return;
    // Only the copy that is shown: Completed's rows are drawn for a phone and for a laptop. The
    // sheet it sits in opens on a later frame, and later in Safari than in Chrome, so each frame
    // checks whether the row is shown yet, for up to about a second; the hidden copy never is.
    let frames = 0;
    let frame = requestAnimationFrame(function check() {
      if (row.current && row.current.getClientRects().length > 0) setOpen(true);
      else if (++frames < 60) frame = requestAnimationFrame(check);
    });
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  const row = useRef<HTMLLIElement>(null);
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const held = useRef(false);
  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  };
  return (
    <li
      ref={row}
      id={id}
      className="fw-cell fw-cell--icon fw-chorerow"
      data-hold=""
      onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as Element).closest('dialog, .fw-rowmore')) return;
        held.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        timer.current = window.setTimeout(() => {
          held.current = true;
          stop();
          setOpen(true);
        }, HOLD_MS);
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > SLOP_PX) stop();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      // A hold ends in a click on the name's link: it only opened the sheet.
      onClickCapture={(e) => {
        if (held.current && !(e.target as Element).closest('dialog')) {
          e.preventDefault();
          e.stopPropagation();
        }
        held.current = false;
      }}
      // A long press on Android, or a right click, opens the row's sheet, not the browser's menu.
      onContextMenu={(e) => {
        if ((e.target as Element).closest('dialog')) return;
        e.preventDefault();
        stop();
        setOpen(true);
      }}
    >
      <div className="fw-cell__hit">
        {children}
        <span className="fw-cell__end">
          <button
            type="button"
            className="fw-rowmore fw-press"
            aria-label={menuLabel}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Icon name="more" size={22} />
          </button>
        </span>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={menuTitle} cancelLabel="Close">
        <div
          onClick={(e) => {
            if ((e.target as Element).closest('a[href]')) setTimeout(() => setOpen(false));
          }}
          onSubmit={() => setOpen(false)}
        >
          {menu}
        </div>
      </Sheet>
    </li>
  );
}
