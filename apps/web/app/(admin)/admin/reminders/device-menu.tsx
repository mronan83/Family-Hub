'use client';
// [CHR-15-a][D-170 (9)] A reminders device's ⋯ (WP-137): a sheet with how it stands, Send a test, and
// Remove this device in red, which asks first on a page of the same sheet before it removes. The
// rows are the server's own forms (`deviceAction`), so each sends what its button sent before.
import { Icon, Sheet } from '@familywise/ui';
import { type ReactNode, useState } from 'react';

export function DeviceMenu({
  label,
  line,
  test,
  remove,
  openAt = null,
}: {
  /** The device's name: "iPhone · Safari". */
  label: string;
  /** How it stands: "On · added Oct 8, 10:00 am · last reached Oct 15, 9:14 am". */
  line: string;
  /** Send a test: its form, a row. */
  test: ReactNode;
  /** Remove: its form, the red row that acts. */
  remove: ReactNode;
  /** Open from the start, on this page (a dev page's address). */
  openAt?: 'menu' | 'remove' | null;
}) {
  const [open, setOpen] = useState(openAt !== null);
  const [page, setPage] = useState<'menu' | 'remove'>(openAt ?? 'menu');
  return (
    <>
      <button
        type="button"
        className="fw-rowmore fw-press"
        aria-label={`More for ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setPage('menu');
          setOpen(true);
        }}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={page === 'menu' ? label : `Remove ${label}?`}
        cancelLabel={page === 'menu' ? 'Close' : 'Cancel'}
        back={page === 'remove' ? { label: 'Back', onBack: () => setPage('menu') } : undefined}
      >
        {/* A form sent from the sheet closes it, so the notice that follows is in view. */}
        <div onSubmit={() => setOpen(false)}>
          {page === 'menu' ? (
            <>
              <p className="fw-sheetline fw-menuline">{line}</p>
              <section className="fw-group">
                <ul className="fw-group__list" role="list">
                  {test}
                  <li className="fw-cell fw-cell--icon fw-cell--danger">
                    <button
                      type="button"
                      className="fw-cell__hit fw-press"
                      onClick={() => setPage('remove')}
                    >
                      <span className="fw-cell__icon" data-tone="missed">
                        <Icon name="trash" size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">Remove this device</span>
                      </span>
                      <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                    </button>
                  </li>
                </ul>
                <p className="fw-group__foot">
                  Removing it stops reminders to it; add it again from that device.
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="fw-sheetline fw-menuline">
                <strong>{label} gets nothing more.</strong>
                <br />
                To have reminders there again, turn them on from that device.
              </p>
              {remove}
            </>
          )}
        </div>
      </Sheet>
    </>
  );
}
