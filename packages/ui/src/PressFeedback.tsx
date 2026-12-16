'use client';
// [NFR-11][D-164] Press feedback on pointer-down (WP-132). iPhone Safari shows :active only once a
// touch has lingered, so a press marks its `.fw-press` element at once with data-pressed; the CSS
// scales it to --press-scale (or dims it, with reduced motion). Moving 10 px away cancels the press,
// as a scroll starting on a row does. Mount once per page.
import { useEffect } from 'react';

/** How far a pointer may move before the press is taken back, in px. */
export const PRESS_SLOP = 10;

export function pressHandlers(doc: Document) {
  const down = (e: PointerEvent) => {
    const el = (e.target as Element | null)?.closest?.('.fw-press');
    if (!el || (el as HTMLButtonElement).disabled) return;
    el.setAttribute('data-pressed', '');
    const x0 = e.clientX;
    const y0 = e.clientY;
    const release = () => {
      el.removeAttribute('data-pressed');
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', release);
      doc.removeEventListener('pointercancel', release);
    };
    const move = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) > PRESS_SLOP) release();
    };
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', release);
    doc.addEventListener('pointercancel', release);
  };
  doc.addEventListener('pointerdown', down);
  return () => doc.removeEventListener('pointerdown', down);
}

export function PressFeedback() {
  useEffect(() => pressHandlers(document), []);
  return null;
}
