'use client';

import { Banner, Segmented } from '@familywise/ui';
import { useFormAction } from '@/lib/forms';
import { useEffect, useRef } from 'react';
import { type FormState, MIN_PASSWORD } from '@/lib/auth/messages';
import { setUpHousehold } from './actions';

const WEEK_STARTS = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '6', label: 'Saturday' },
];

/**
 * [ACC-01] The setup form; `withAccount` adds email and password when nobody is signed in.
 * [ACC-01-a][D-170 (13)] One grouped form (WP-137): the setup code; your email and a password when
 * signed out; the household's name; Timezone a row with the system's own picker; Week starts on as
 * three segments; Create household a full-width button at its end. The fields keep their names.
 */
export function SetupForm({
  timezones,
  withAccount,
}: {
  timezones: string[];
  withAccount: boolean;
}) {
  const [state, onSubmit, pending] = useFormAction(setUpHousehold, {} as FormState);
  const zone = useRef<HTMLSelectElement>(null);

  // Start from this device's timezone; the list is rendered on the server, so pick it after mount.
  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone.current && timezones.includes(here)) zone.current.value = here;
  }, [timezones]);

  return (
    <form onSubmit={onSubmit} className="fw-setup__form" aria-label="Set up your household">
      <section className="fw-group" aria-labelledby="setup-code-heading">
        <h2 className="fw-group__title" id="setup-code-heading">
          <span>Setup code</span>
        </h2>
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell">
            <input
              className="fw-input"
              name="code"
              aria-label="Setup code"
              placeholder="8 letters and numbers"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
            />
          </li>
        </ul>
        <p className="fw-group__foot">It works once, for 24 hours.</p>
      </section>
      {withAccount ? (
        <section className="fw-group" aria-labelledby="setup-account-heading">
          <h2 className="fw-group__title" id="setup-account-heading">
            <span>Your account</span>
          </h2>
          <ul className="fw-group__list" role="list">
            <li className="fw-cell fw-fcell">
              <label className="fw-fcell__label" htmlFor="setup-email">
                Your email
              </label>
              <input
                id="setup-email"
                className="fw-input"
                type="email"
                name="email"
                autoComplete="email"
                required
              />
            </li>
            <li className="fw-cell fw-fcell">
              <label className="fw-fcell__label" htmlFor="setup-password">
                Choose a password
              </label>
              <input
                id="setup-password"
                className="fw-input"
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD}
                required
              />
            </li>
          </ul>
          <p className="fw-group__foot">At least {MIN_PASSWORD} characters.</p>
        </section>
      ) : null}
      <section className="fw-group" aria-labelledby="setup-name-heading">
        <h2 className="fw-group__title" id="setup-name-heading">
          <span>Household name</span>
        </h2>
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell">
            <input
              className="fw-input"
              name="name"
              aria-label="Household name"
              maxLength={80}
              placeholder="The Rivera family"
              required
            />
          </li>
        </ul>
      </section>
      <section className="fw-group">
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell fw-setup__zone">
            <label className="fw-fcell__label" htmlFor="setup-timezone">
              Timezone
            </label>
            <select
              id="setup-timezone"
              className="fw-input"
              name="timezone"
              ref={zone}
              defaultValue="America/New_York"
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </li>
        </ul>
        <p className="fw-group__foot">
          From this device. The board’s day starts and ends in this timezone.
        </p>
      </section>
      <section className="fw-group" aria-labelledby="setup-week-heading">
        <h2 className="fw-group__title" id="setup-week-heading">
          <span>Week starts on</span>
        </h2>
        <ul className="fw-group__list" role="list">
          <li className="fw-cell fw-fcell">
            <Segmented
              label="Week starts on"
              name="weekStart"
              options={WEEK_STARTS}
              defaultValue="0"
            />
          </li>
        </ul>
      </section>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
      <div className="fw-formend">
        <button type="submit" className="fw-btn fw-btn--primary fw-press" disabled={pending}>
          <span>Create household</span>
        </button>
      </div>
    </form>
  );
}
