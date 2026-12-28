'use client';

import { Sheet } from '@familywise/ui';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { More, useWholeRows } from './whole-rows';

/**
 * [NFR-13][D-164] A sheet of the board's that is drawn only while it is open: the foundation's, a card
 * of rows with Close on top, opening and closing on its own curve (WP-140).
 */
export function BoardSheet({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Cards side by side (the shop): as wide as the screen gives. */
  wide?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Drawn closed, then opened, so it comes up on its curve.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  // The sheet's own effect has shown it by now: the focus goes to what it asks for, else to Close.
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[data-focus]')?.focus();
  }, [open]);
  return (
    <div ref={root} className="fw-boardsheet" data-wide={wide || undefined}>
      <Sheet
        open={open}
        onClose={onClose}
        title={title}
        cancelLabel="Close"
        surface="board"
        fit="rows"
      >
        {children}
      </Sheet>
    </div>
  );
}

const SHEET_ROWS = { units: ':scope > li:not(.fw-more__room)', boxed: true };

/** [BRD-09-c] A sheet's list: whole rows, and "N more" when it holds more than the sheet does. */
export function SheetRows({
  className,
  label,
  holds,
  what,
  children,
}: {
  className: string;
  label: string;
  holds: unknown;
  what: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLUListElement>(null);
  const { hidden, next } = useWholeRows(box, holds, SHEET_ROWS);
  return (
    <div className="fw-sheetrows">
      <ul ref={box} className={`${className} fw-sheetrows__list`} aria-label={label}>
        {children}
        <li className="fw-more__room" aria-hidden />
      </ul>
      <More hidden={hidden} onNext={next} what={what} />
    </div>
  );
}
