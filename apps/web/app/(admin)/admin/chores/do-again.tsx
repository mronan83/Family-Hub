'use client';

import { DatePick, Icon, Sheet } from '@familywise/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Outcome } from '@/lib/chore-sections';
import type { Kind } from '@/lib/chores';
import { FieldRow, FormGroup } from '../form-parts';
import { doChoreAgain } from './actions';

/**
 * [CHR-23][D-132] Do again's date step (Q7): Tomorrow, the next Saturday, In a week, or any date.
 * Add it adds a new one-time item with the same people, points and time; Change more first opens the
 * form filled in with that date. The first one keeps its completion, points and goal credit.
 * [CHR-23-d][D-167] On the foundation's sheet (WP-135): Cancel and Add it on its bar, the dates
 * segmented, Or a date a row, Change more first a row.
 */
export function DoAgainSheet({
  id,
  title,
  kind,
  who,
  points,
  outcome,
  finishedOn,
  choices,
  cancelHref,
  back,
}: {
  id: string;
  title: string;
  kind: Kind;
  /** "Maya and Leo". */
  who: string;
  points: number;
  outcome: Outcome;
  /** "Sun, Oct 11". */
  finishedOn: string;
  choices: { label: string; date: string }[];
  cancelHref: string;
  back: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Opened by the address, over Completed's sheet when that opens too.
    const t = setTimeout(() => setOpen(true), 60);
    return () => clearTimeout(t);
  }, []);
  const [date, setDate] = useState(choices[1]?.date ?? choices[0]!.date);
  const field = useRef<HTMLInputElement | null>(null);
  const [first] = useState(date);
  const what = kind === 'task' ? 'task' : 'chore';
  const kept =
    outcome === 'done'
      ? `The first one stays done on ${finishedOn}.${
          points > 0
            ? ` ${who} ${who.includes(' and ') ? 'keep' : 'keeps'} its ${points} points and its goal credit.`
            : ''
        }`
      : `The first one stays ${outcome === 'missed' ? 'missed' : 'skipped'} on ${finishedOn}.`;
  return (
    <Sheet
      open={open}
      onClose={() => {
        setOpen(false);
        router.push(cancelHref, { scroll: false });
      }}
      title={`Do again: ${title}`}
      action={{ label: 'Add it', form: 'do-again' }}
    >
      <form id="do-again" action={doChoreAgain} aria-label={`Do again: ${title}`}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="back" value={back} />
        <p className="fw-sheetline">
          Adds a new one-time {what} for {who}
          {points > 0 ? `, +${points},` : ''} on the day you pick.
        </p>
        <FormGroup title="When">
          <li className="fw-cell fw-fcell">
            <fieldset className="fw-segmented">
              <legend className="fw-visually-hidden">When</legend>
              {choices.map((c) => (
                <label key={c.date} className="fw-segmented__opt fw-press">
                  <input
                    className="fw-visually-hidden"
                    type="radio"
                    name="pick"
                    value={c.date}
                    checked={date === c.date}
                    onChange={() => {
                      setDate(c.date);
                      if (field.current) field.current.value = c.date;
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </fieldset>
          </li>
          {/* The date in words, as the mockup writes it (D-128): "Sat, Oct 17, 2026". */}
          <FieldRow label="Or a date">
            <DatePick
              type="date"
              name="on"
              label="Or a date"
              value={date}
              initial={first}
              onValue={setDate}
              required
              inputRef={field}
            />
          </FieldRow>
        </FormGroup>
        <div className="fw-keepnote">
          <Icon name="check-circle" size={18} />
          <span>{kept}</span>
        </div>
        <FormGroup label="Change more first">
          <li className="fw-cell fw-cell--icon">
            <button type="submit" name="then" value="form" className="fw-cell__hit fw-press">
              <span className="fw-cell__icon" data-tone="primary">
                <Icon name="edit" size={20} />
              </span>
              <span className="fw-cell__text">
                <span className="fw-cell__title">Change more first</span>
                <span className="fw-cell__sub">
                  Opens the form with this date; nothing is saved until Save
                </span>
              </span>
              <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
            </button>
          </li>
        </FormGroup>
      </form>
    </Sheet>
  );
}
