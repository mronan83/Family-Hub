'use client';

import { Banner, Button, Sheet } from '@familywise/ui';
import { useEffect, useState } from 'react';
import { formatCode } from '@/lib/devices';
import { time } from '@/lib/format';
import { useFormAction } from '@/lib/forms';
import { FieldRow, FormGroup } from '../form-parts';
import { startPairing, type PairingState } from './actions';
import { OPEN_EVENT } from './rows';

/**
 * [DEV-01][DEV-09-a][D-170 (5)] Add a board (WP-137): + in the page bar and on Paired boards' heading
 * (or the row of a household with no board yet) opens it as a sheet: its name, Get a pairing code,
 * then the code in large type and until when it works. Each opening starts afresh.
 */
export function AddBoardSheet({
  timeZone,
  open: openAtFirst = false,
  shown,
}: {
  timeZone: string;
  open?: boolean;
  /** The dev page's picture of a code already given (no database there). */
  shown?: PairingState;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === 'add-board') setN((k) => (k > 0 ? k : Date.now()));
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);
  useEffect(() => {
    if (!openAtFirst) return;
    const frame = requestAnimationFrame(() => setN(1));
    return () => cancelAnimationFrame(frame);
  }, [openAtFirst]);
  return n > 0 ? (
    <Sheet open onClose={() => setN(0)} title="Add a board" cancelLabel="Close">
      <PairingForm key={n} timeZone={timeZone} shown={shown} />
    </Sheet>
  ) : null;
}

/** [DEV-01] Add a board: name it, get a code to type on the board. */
export function PairingForm({ timeZone, shown }: { timeZone: string; shown?: PairingState }) {
  const [state, onSubmit, pending] = useFormAction(startPairing, shown ?? ({} as PairingState));
  const until = state.expiresAt ? time(state.expiresAt, timeZone) : '';
  return (
    <form onSubmit={onSubmit} className="fw-form fw-groupform" aria-label="Add a board">
      <FormGroup title="Board name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Board name"
            maxLength={60}
            placeholder="Like “Kitchen”"
            autoComplete="off"
            defaultValue={shown?.name}
            required
          />
        </FieldRow>
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      {state.code ? (
        <FormGroup
          foot={`On the board, open FamilyWise and type this code. It works once, until ${until}.`}
        >
          <li className="fw-cell" aria-live="polite">
            <div className="fw-boards__code">
              <b>Pairing code</b>
              <span className="fw-pairing-code" data-testid="pairing-code">
                {formatCode(state.code)}
              </span>
            </div>
          </li>
        </FormGroup>
      ) : (
        <div className="fw-formend">
          <Button type="submit" icon="plus" disabled={pending}>
            Get a pairing code
          </Button>
        </div>
      )}
    </form>
  );
}
