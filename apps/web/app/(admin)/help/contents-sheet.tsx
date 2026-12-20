'use client';
// [NFR-15-e][D-170 (12)] Help's contents on a phone: a Contents row that opens Part A and Part B's
// sections as a sheet. A section tapped closes the sheet, then goes to its heading.
import { Icon, Sheet } from '@familywise/ui';
import { type MouseEvent, useState } from 'react';
import type { HelpPart } from './contents';
import { HelpParts } from './parts';

export function ContentsRow({ parts, line }: { parts: HelpPart[]; line: string }) {
  const [open, setOpen] = useState(false);
  const go = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const hash = a.getAttribute('href')!;
    // Once the sheet has closed (and given the focus back), the page goes to the section.
    document.addEventListener(
      'close',
      () => requestAnimationFrame(() => (window.location.hash = hash)),
      { capture: true, once: true },
    );
    setOpen(false);
  };
  return (
    <section className="fw-group fw-phone-only">
      <ul className="fw-group__list" role="list">
        <li className="fw-cell fw-cell--icon">
          <button
            type="button"
            className="fw-cell__hit fw-press"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <span className="fw-cell__icon" data-tone="primary">
              <Icon name="list-check" size={20} />
            </span>
            <span className="fw-cell__text">
              <span className="fw-cell__title">Contents</span>
              <span className="fw-cell__sub">{line}</span>
            </span>
            <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
          </button>
        </li>
      </ul>
      <Sheet open={open} onClose={() => setOpen(false)} title="Contents" cancelLabel="Close">
        <div onClick={go}>
          <HelpParts parts={parts} />
        </div>
      </Sheet>
    </section>
  );
}
