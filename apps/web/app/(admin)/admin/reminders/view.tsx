import { Banner, Icon } from '@familywise/ui';
import Link from 'next/link';
import { day, dayAndTime, isoDay, time } from '@/lib/format';
import type { ReminderSettings } from '@/lib/reminder-settings';
import { remindLine } from '@/lib/setup-facts';
import { RouteSheet } from '../groceries/sheets';
import { AdminHeader } from '../header';
import { type LinkCandidate, LinkMe } from '../link-me';
import { deviceAction, setReminders } from './actions';
import type { DeviceRow } from './data';
import { DeviceMenu } from './device-menu';
import { SettingsForm, WHEN_FORM } from './settings-form';
import { ThisDevice } from './this-device';

export interface RemindersViewProps {
  /** The member linked to this sign-in; null when there is none yet. */
  me: string | null;
  /** [D-61] Without one: the adults this sign-in can be linked to, to choose from here. */
  candidates?: LinkCandidate[];
  settings: ReminderSettings;
  devices: DeviceRow[];
  vapidKey: string | null;
  timezone: string;
  notice: string | null;
  error: string | null;
  /** [CHR-15-a] When to remind me's sheet open (`?open=when`). */
  open?: 'when' | null;
  /** The page's own address (the dev page's for the UI suite). */
  base?: string;
  /** For when a device was last reached; a dev page fixes it. */
  now?: Date;
  /** The first device's ⋯ open, on its menu or its Remove (a dev page's address). */
  menu?: 'menu' | 'remove' | null;
}

/** When a device was last reached, as its row says it: the time today, else the day and time. */
function reachedWords(at: string, now: Date, timeZone: string): string {
  return isoDay(timeZone, new Date(at)) === isoDay(timeZone, now)
    ? time(at, timeZone)
    : dayAndTime(at, timeZone);
}

/** A phone or tablet, by the words its device row was saved with ("iPhone · Safari"). */
const handheld = (label: string) => /^(iPhone|iPad|Android)\b/.test(label);

/**
 * [CHR-15][CHR-16][CHR-17][US-317][US-318][US-319] A person's own reminders: on or off, the devices
 * they go to (test, switch off, remove), and when to remind. Nobody else sees these.
 * [CHR-15-a][D-170 (9)] On the redesign (WP-137): on or off a switch; each device a row with its
 * switch and ⋯ (Send a test; Remove, which asks first); Add this device a row; When to remind me a
 * row with its line that opens the sheet, Save on its bar; on a laptop When sits beside the devices.
 */
export function RemindersView({
  me,
  candidates = [],
  settings,
  devices,
  vapidKey,
  timezone,
  notice,
  error,
  open = null,
  base = '/admin/reminders',
  menu = null,
  now = new Date(),
}: RemindersViewProps) {
  const banner = error ? (
    <Banner kind="notice">{error}</Banner>
  ) : notice ? (
    <Banner kind="info">{notice}</Banner>
  ) : null;
  if (!me) {
    return (
      <main className="fw-page fw-page--wide fw-plist fw-reminders">
        <AdminHeader current="/admin/reminders" />
        <header className="fw-groc__head">
          <h1 className="fw-type-large">Reminders</h1>
          <p className="fw-type-subhead">Reminders are for someone in the family with a sign-in.</p>
        </header>
        {banner}
        <LinkMe candidates={candidates} back="/admin/reminders" purpose="your reminders" />
      </main>
    );
  }
  const on = settings.enabled;
  // [CHR-15] The switch stands where Turn off reminders and Turn reminders back on stood: with
  // reminders on, or off with a device to send to; with neither, Turn on reminders on this device.
  const switchable = on || devices.length > 0;
  const state = on
    ? devices.some((d) => d.enabled)
      ? 'On. They come to the devices below.'
      : 'On, but no device is switched on: nothing comes yet.'
    : 'Off. Nothing is sent to you.';
  return (
    <main className="fw-page fw-page--wide fw-plist fw-reminders">
      <AdminHeader current="/admin/reminders" />
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Reminders</h1>
        <p className="fw-type-subhead">
          Your own reminders: when they come, and on which phones and laptops.
        </p>
      </header>
      {banner}

      <div className="fw-sidecols">
        <div>
          <section className="fw-group" aria-label="Reminders on or off">
            <ul className="fw-group__list" role="list">
              <li className="fw-cell">
                {switchable ? (
                  <form action={setReminders}>
                    <input type="hidden" name="enabled" value={on ? 'off' : 'on'} />
                    <button
                      type="submit"
                      role="switch"
                      aria-checked={on}
                      aria-label="Reminders"
                      aria-describedby="reminders-state"
                      className="fw-cell__hit fw-press fw-reminders__switch"
                    >
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">Reminders</span>
                        <span className="fw-cell__sub" id="reminders-state">
                          {state}
                        </span>
                      </span>
                      <span className="fw-toggle__track" aria-hidden="true">
                        <span className="fw-toggle__knob" />
                      </span>
                    </button>
                  </form>
                ) : (
                  <div className="fw-cell__hit">
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">Reminders</span>
                      <span className="fw-cell__sub">{state}</span>
                    </span>
                  </div>
                )}
              </li>
            </ul>
            <p className="fw-group__foot">
              On an iPhone or iPad, add FamilyWise to your Home Screen first: tap Share, then Add to
              Home Screen, and open it from there.
            </p>
          </section>

          <section className="fw-group" aria-labelledby="devices-heading">
            <h2 className="fw-group__title" id="devices-heading">
              <span>My devices</span>
            </h2>
            <ul className="fw-group__list" role="list" aria-label="My devices">
              {devices.map((d, n) => {
                const reached = d.lastSuccessAt
                  ? `last reached ${reachedWords(d.lastSuccessAt, now, timezone)}`
                  : null;
                const added = `added ${day(d.createdAt, timezone)}`;
                const state = d.enabled ? 'On' : 'Off';
                return (
                  <li
                    key={d.id}
                    className="fw-cell fw-cell--icon fw-reminders__device"
                    data-device={d.id}
                  >
                    <div className="fw-cell__hit">
                      <span className="fw-cell__icon" data-tone={d.enabled ? 'primary' : 'plain'}>
                        <Icon name={handheld(d.label) ? 'smartphone' : 'laptop'} size={20} />
                      </span>
                      <span className="fw-cell__text">
                        <span className="fw-cell__title">{d.label}</span>
                        <span className="fw-cell__sub">
                          {state} · {reached ?? added}
                        </span>
                      </span>
                      <span className="fw-cell__end">
                        <form action={deviceAction} className="fw-reminders__devswitch">
                          <button
                            type="submit"
                            name="act"
                            value={`${d.enabled ? 'off' : 'on'}:${d.id}`}
                            role="switch"
                            aria-checked={d.enabled}
                            aria-label={d.label}
                            className="fw-swbtn fw-press"
                          >
                            <span className="fw-toggle__track" aria-hidden="true">
                              <span className="fw-toggle__knob" />
                            </span>
                          </button>
                        </form>
                        <DeviceMenu
                          label={d.label}
                          openAt={n === 0 ? menu : null}
                          line={[
                            state,
                            `added ${dayAndTime(d.createdAt, timezone)}`,
                            d.lastSuccessAt
                              ? `last reached ${dayAndTime(d.lastSuccessAt, timezone)}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                          test={
                            <li className="fw-cell fw-cell--icon">
                              <form action={deviceAction}>
                                <button
                                  type="submit"
                                  name="act"
                                  value={`test:${d.id}`}
                                  className="fw-cell__hit fw-press"
                                  aria-label={`Send a test to ${d.label}`}
                                  disabled={!d.enabled}
                                >
                                  <span className="fw-cell__icon" data-tone="primary">
                                    <Icon name="bell" size={20} />
                                  </span>
                                  <span className="fw-cell__text">
                                    <span className="fw-cell__title">Send a test</span>
                                    {d.enabled ? null : (
                                      <span className="fw-cell__sub">
                                        It’s switched off: switch it on to send one.
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </form>
                            </li>
                          }
                          remove={
                            <form action={deviceAction} className="fw-group">
                              <ul className="fw-group__list" role="list">
                                <li className="fw-cell fw-cell--icon fw-cell--danger">
                                  <button
                                    type="submit"
                                    name="act"
                                    value={`remove:${d.id}`}
                                    className="fw-cell__hit fw-press"
                                    aria-label={`Remove ${d.label}`}
                                  >
                                    <span className="fw-cell__icon" data-tone="missed">
                                      <Icon name="trash" size={20} />
                                    </span>
                                    <span className="fw-cell__text">
                                      <span className="fw-cell__title">Remove</span>
                                    </span>
                                  </button>
                                </li>
                              </ul>
                            </form>
                          }
                        />
                      </span>
                    </div>
                  </li>
                );
              })}
              <ThisDevice
                vapidKey={vapidKey}
                label={on || devices.length > 0 ? 'Add this device' : 'Turn on reminders'}
              />
            </ul>
            {devices.length === 0 ? (
              <p className="fw-group__foot">
                None yet. Turn on reminders on each phone or computer you want them on.
              </p>
            ) : null}
          </section>
        </div>

        <div>
          <section className="fw-group" aria-labelledby="when-heading">
            <h2 className="fw-group__title" id="when-heading">
              <span>When to remind me</span>
            </h2>
            <ul className="fw-group__list" role="list">
              <li className="fw-cell fw-cell--icon">
                <Link
                  className="fw-cell__hit fw-press"
                  href={`${base}?open=when`}
                  scroll={false}
                  aria-haspopup="dialog"
                >
                  <span className="fw-cell__icon" data-tone="primary">
                    <Icon name="clock" size={20} />
                  </span>
                  <span className="fw-cell__text">
                    <span className="fw-cell__title">When</span>
                    <span className="fw-cell__sub">{remindLine(settings)}</span>
                  </span>
                  <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                </Link>
              </li>
            </ul>
            <p className="fw-group__foot">
              Each item has its own bell on <Link href="/admin/my">My tasks</Link>. Nothing comes
              for an item once it’s done.
            </p>
          </section>
        </div>
      </div>

      {open === 'when' ? (
        <RouteSheet
          title="When to remind me"
          closeHref={base}
          action={{ label: 'Save', form: WHEN_FORM }}
        >
          <div className="fw-sheetform">
            <SettingsForm initial={settings} formId={WHEN_FORM} />
          </div>
        </RouteSheet>
      ) : null}
    </main>
  );
}
