'use client';

import { Icon, type IconName, Sheet } from '@familywise/ui';
import { type ReactNode, useState } from 'react';
import { GivePenaltyForm, type PenaltyPerson } from './penalties/give-form';
import type { PenaltyReason } from '@/lib/penalties';

/** A Home tile's face: its icon in a tinted tile, its name and a short line. */
export function TileFace({
  icon,
  label,
  line,
  tone,
}: {
  icon: IconName;
  label: string;
  line?: string;
  tone?: 'penalty';
}) {
  return (
    <>
      <span className="fw-cell__icon" data-tone={tone === 'penalty' ? 'missed' : 'primary'}>
        <Icon name={icon} size={20} />
      </span>
      <span className="fw-qtile__name">{label}</span>
      {line ? <span className="fw-qtile__line">{line}</span> : null}
    </>
  );
}

/**
 * [NFR-17][US-109][NFR-13] A Home quick-action tile that opens a sheet (WP-129, D-162; WP-133,
 * D-165 (10)): Give a penalty, Add a meal and School today. The sheet is the foundation's (WP-132):
 * from the bottom on a phone, dragged down to close, in the middle on a laptop; a modal dialog that
 * keeps Tab inside, closes on Escape, Close (or Cancel) and the scrim, and gives the focus back to its
 * tile. Its content is whatever the tile holds (a form, links), made afresh each time it opens.
 */
export function QuickSheet({
  id,
  icon,
  label,
  line,
  tone,
  open: openAtFirst = false,
  cancelLabel = 'Close',
  action,
  children,
}: {
  /** The tile's id, for a link or a redirect back to it (`/admin#penalties`). */
  id?: string;
  icon: IconName;
  /** The tile's name, and the sheet's title. */
  label: string;
  /** A short line under the tile's name ("A school day"). */
  line?: string;
  /** The penalty tint, as Give a penalty's icon elsewhere. */
  tone?: 'penalty';
  /** Open at first: the dev page's pictures only. */
  open?: boolean;
  cancelLabel?: string;
  /** The sheet's one action on top (Give). */
  action?: { label: string; form: string; disabled?: boolean };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(openAtFirst);
  return (
    <li id={id}>
      <button
        type="button"
        className="fw-qtile fw-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <TileFace icon={icon} label={label} line={line} tone={tone} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        cancelLabel={cancelLabel}
        action={action}
      >
        {open ? children : null}
      </Sheet>
    </li>
  );
}

/**
 * [PTS-09][US-1111] Give a penalty's tile (WP-120; D-165 (10)): its form as it was, in the sheet,
 * with Give on the sheet's top bar, off until someone is chosen.
 */
export function PenaltyTile({
  people,
  reasons,
  requestId,
  open = false,
}: {
  people: PenaltyPerson[];
  reasons: PenaltyReason[];
  requestId: string;
  open?: boolean;
}) {
  const [ready, setReady] = useState(false);
  return (
    <QuickSheet
      id="penalties"
      icon="minus-circle"
      label="Give a penalty"
      tone="penalty"
      open={open}
      cancelLabel="Cancel"
      action={
        reasons.length > 0 ? { label: 'Give', form: 'give-penalty', disabled: !ready } : undefined
      }
    >
      <div className="fw-sheetform">
        <GivePenaltyForm
          people={people}
          reasons={reasons}
          requestId={requestId}
          back="/admin"
          formId="give-penalty"
          onReady={setReady}
        />
      </div>
    </QuickSheet>
  );
}
