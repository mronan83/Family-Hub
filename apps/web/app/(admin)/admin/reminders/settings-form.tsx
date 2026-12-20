'use client';

import { Banner, DatePick, Switch } from '@familywise/ui';
import { useState } from 'react';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { LEAD_CHOICES, type ReminderSettings } from '@/lib/reminder-settings';
import { FieldRow, FormGroup, PickRow } from '../form-parts';
import { saveSettings } from './actions';

/** The form's id: Save on its sheet's bar sends it. */
export const WHEN_FORM = 'when-to-remind';

/**
 * [CHR-16][CHR-17][CHR-20][US-318][US-319][US-322] When to remind me: the bell for new items, how
 * early, the time for items with no due time, an optional morning digest, optional quiet hours, an
 * alert when something waits for a parent, and whether private items show their title on the lock
 * screen. [CHR-15-a][D-170 (9)] Grouped, in a sheet with Save on its bar (WP-137): each tick box a
 * switch, the drop-down a row of choices and each time the system's own time field, every field with
 * the name it had, so the form sends what it sent before.
 */
export function SettingsForm({
  initial,
  formId = WHEN_FORM,
}: {
  initial: ReminderSettings;
  formId?: string;
}) {
  const [state, onSubmit] = useFormAction(saveSettings, {} as FormState);
  const [lead, setLead] = useState(String(initial.defaultLeadMinutes));
  const [morning, setMorning] = useState(initial.morningTime);
  const [digest, setDigest] = useState(initial.digestTime !== null);
  const [digestTime, setDigestTime] = useState(initial.digestTime ?? '07:00');
  const [quiet, setQuiet] = useState(initial.quietStart !== null);
  const [quietStart, setQuietStart] = useState(initial.quietStart ?? '21:00');
  const [quietEnd, setQuietEnd] = useState(initial.quietEnd ?? '07:00');
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label="When to remind me"
    >
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      <FormGroup foot="An item can say otherwise in its own settings.">
        <li className="fw-cell">
          <Switch
            label="New items remind me"
            hint="Each has its own bell"
            name="defaultOn"
            defaultChecked={initial.defaultOn}
          />
        </li>
        <PickRow
          label="Remind me"
          name="defaultLeadMinutes"
          choices={LEAD_CHOICES.map((c) => ({ value: String(c.minutes), label: c.label }))}
          value={lead}
          onChange={(v) => setLead(v as string)}
        />
        <FieldRow label="Items with no due time">
          <DatePick
            type="time"
            className="fw-pick--clock"
            name="morningTime"
            label="Items with no due time remind me at"
            required
            initial={initial.morningTime}
            value={morning}
            onValue={setMorning}
          />
        </FieldRow>
      </FormGroup>
      <FormGroup
        title="Daily digest"
        foot="What’s overdue and due today. Nothing is sent on a day with nothing to do."
      >
        <li className="fw-cell">
          <Switch
            label="A summary of my day"
            name="digest"
            checked={digest}
            onChange={(on) => setDigest(on)}
          />
        </li>
        {digest ? (
          <FieldRow label="At">
            <DatePick
              type="time"
              className="fw-pick--clock"
              name="digestTime"
              label="At"
              required
              initial={digestTime}
              value={digestTime}
              onValue={setDigestTime}
            />
          </FieldRow>
        ) : null}
      </FormGroup>
      <FormGroup title="Quiet hours" foot="A reminder that falls inside them comes when they end.">
        <li className="fw-cell">
          <Switch
            label="Hold reminders"
            name="quiet"
            checked={quiet}
            onChange={(on) => setQuiet(on)}
          />
        </li>
        {quiet ? (
          <>
            <FieldRow label="From">
              <DatePick
                type="time"
                className="fw-pick--clock"
                name="quietStart"
                label="From"
                required
                initial={quietStart}
                value={quietStart}
                onValue={setQuietStart}
              />
            </FieldRow>
            <FieldRow label="To">
              <DatePick
                type="time"
                className="fw-pick--clock"
                name="quietEnd"
                label="To"
                required
                initial={quietEnd}
                value={quietEnd}
                onValue={setQuietEnd}
              />
            </FieldRow>
          </>
        ) : null}
      </FormGroup>
      <FormGroup foot="Approvals: one alert for what is new since the last, at most every 5 minutes. A newer one replaces the older.">
        <li className="fw-cell">
          <Switch
            label="Approvals"
            hint="When a check-off or a reward request waits for me"
            name="approvalAlerts"
            defaultChecked={initial.approvalAlerts}
          />
        </li>
        <li className="fw-cell">
          <Switch
            label="Hide private names on my lock screen"
            name="hidePrivateTitles"
            defaultChecked={initial.hidePrivateTitles}
          />
        </li>
      </FormGroup>
    </form>
  );
}
