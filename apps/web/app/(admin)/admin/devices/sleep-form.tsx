'use client';

import { Banner, Segmented, Switch } from '@familywise/ui';
import { useState } from 'react';
import { idleWords, MISSED_WORDS } from '@/lib/board-facts';
import { type BoardSleep, hhmm, IDLE_CHOICES, idleLabel, MISSED_CHOICES } from '@/lib/board-sleep';
import { FieldRow, FormGroup, PickRow } from '../form-parts';
import { setBoardSleep } from './actions';

/** The times a board without set times is offered: the mockup's (D-116). */
const DEFAULT_TIMES = {
  school: { sleep: 21 * 60 + 30, wake: 6 * 60 + 30 },
  weekend: { sleep: 22 * 60 + 30, wake: 7 * 60 + 30 },
};

/**
 * [DEV-07][US-207] A board's "Sleep and wake" (WP-34, D-116): its set times for school nights and
 * weekends, when it counts as missed, and how long untouched before it sleeps. [DEV-09-b][D-170 (5)]
 * The one sheet a board's three Sleep and wake rows open (WP-137), grouped, Save on its bar; the
 * fields and their names as before, so it sends what it sent.
 */
export function SleepForm({
  formId,
  device,
  name,
  sleep,
  failed = false,
}: {
  /** Its id, for Save on the sheet's bar. */
  formId: string;
  device: string;
  name: string;
  sleep: BoardSleep;
  /** Not saved just now. */
  failed?: boolean;
}) {
  const times = sleep.schedule ?? DEFAULT_TIMES;
  const [idle, setIdle] = useState(sleep.idleMinutes ? String(sleep.idleMinutes) : 'never');
  const id = (k: string) => `${k}-${device}`;
  return (
    <form
      id={formId}
      action={setBoardSleep}
      className="fw-form fw-groupform"
      aria-label={`Sleep and wake for ${name}`}
    >
      <input type="hidden" name="id" value={device} />
      <input type="hidden" name="name" value={name} />
      {failed ? (
        <Banner kind="notice">
          That wasn’t saved. Give each night a sleep time and a different wake time.
        </Banner>
      ) : null}
      <FormGroup>
        <li className="fw-cell">
          <Switch
            label="Sleeps and wakes at set times"
            name="scheduled"
            defaultChecked={sleep.schedule !== null}
          />
        </li>
      </FormGroup>
      {(
        [
          ['school', 'School nights', 'Sunday to Thursday night, when school is the next day.'],
          [
            'weekend',
            'Weekends and days off',
            'Friday and Saturday night, and any night before a day off from school. School days come from School in Settings. Without a school year, every weekday is a school day.',
          ],
        ] as const
      ).map(([k, title, help]) => (
        <FormGroup key={k} title={title} foot={help}>
          <FieldRow label="Sleeps at" htmlFor={id(`${k}-sleep`)}>
            <input
              id={id(`${k}-sleep`)}
              className="fw-input fw-input--end"
              type="time"
              name={`${k}_sleep`}
              defaultValue={hhmm(times[k].sleep)}
            />
          </FieldRow>
          <FieldRow label="Wakes at" htmlFor={id(`${k}-wake`)}>
            <input
              id={id(`${k}-wake`)}
              className="fw-input fw-input--end"
              type="time"
              name={`${k}_wake`}
              defaultValue={hhmm(times[k].wake)}
            />
          </FieldRow>
        </FormGroup>
      ))}
      <FormGroup
        title={`Tell me when ${name} isn’t seen`}
        foot={
          <>
            {MISSED_CHOICES.map((c) => (
              <span key={c.value} className="fw-sleep-hint">
                <b>{MISSED_WORDS[c.value]}:</b> {c.hint}{' '}
              </span>
            ))}
          </>
        }
      >
        <li className="fw-cell fw-fcell">
          <Segmented
            label={`Tell me when ${name} isn’t seen`}
            name="missed"
            options={MISSED_CHOICES.map((c) => ({ value: c.value, label: MISSED_WORDS[c.value] }))}
            defaultValue={sleep.missed}
          />
        </li>
      </FormGroup>
      <FormGroup>
        <PickRow
          label="Sleep when nobody touches it"
          name="idle"
          choices={[
            { value: 'never', label: 'Never' },
            ...IDLE_CHOICES.map((m) => ({ value: String(m), label: `After ${idleLabel(m)}` })),
          ]}
          value={idle}
          onChange={(v) => setIdle(v as string)}
          rowLabel={idle === 'never' ? 'Never' : `After ${idleWords(Number(idle))}`}
          foot="A touch, a click or moving the mouse wakes it. That first touch only wakes it: it never checks off a chore or presses a button. A touch in the night wakes it for this long (5 minutes if Never), then it sleeps again."
        />
      </FormGroup>
    </form>
  );
}
