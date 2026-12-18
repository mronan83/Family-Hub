'use client';
// [NFR-13-u][D-166] A planned meal's ⋯ on Meals (WP-134): a sheet with the entry's own form (its
// day, meal, what, who and note) and Save on the bar, then Move earlier, Move later and Remove.
import { Icon, Sheet } from '@familywise/ui';
import { type ReactNode, useState } from 'react';

export function EntryMenu({
  title,
  label,
  formId,
  open: openAtFirst = false,
  form,
  more,
}: {
  /** "Tacos · Mon, dinner". */
  title: string;
  /** The ⋯ button's name: "Change Tacos, Monday dinner". */
  label: string;
  /** The form's id, for the bar's Save. */
  formId: string;
  /** Open at first: ?edit= (WP-76), or the dev page's picture. */
  open?: boolean;
  /** The entry's form, drawn only while the sheet is open. */
  form: ReactNode;
  /** Move earlier, Move later and Remove. */
  more: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <>
      <button
        type="button"
        className="fw-rowmore fw-press"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="more" size={22} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        action={{ label: 'Save', form: formId }}
      >
        <div className="fw-meal-sheet">{open ? form : null}</div>
        {more}
      </Sheet>
    </>
  );
}
