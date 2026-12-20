import { Banner, Icon } from '@familywise/ui';
import Link from 'next/link';
import { SETTINGS_HREF } from '@/lib/admin-nav';
import {
  calendarLine,
  eventLine,
  sheetSyncLine,
  syncStatus,
  type CalendarRow,
} from '@/lib/calendars';
import { FormGroup } from '../form-parts';
import { OpenSheet, SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import type { NavWho } from '../nav';
import { ActRow } from '../rewards/rows';
import { removeCalendar } from './actions';
import { CalendarForm, type CalendarPerson } from './calendar-form';
import { calendarFormId } from './ids';
import { CalendarSheetRow, FormSheet } from './sheets';

export interface CalendarsViewProps {
  calendars: CalendarRow[];
  /** The family's members in its order, archived ones too, for who a calendar is for. */
  members: (CalendarPerson & { archived: boolean })[];
  timezone: string;
  /** Now, for how long ago each calendar synced. */
  now: number;
  /** The calendar to show open: one just saved in (its id). */
  open?: string | null;
  /** Add a calendar's sheet open at first (the dev page's picture of it). */
  add?: boolean;
  notice: string | null;
  error: string | null;
  waiting?: number;
  who?: NavWho | null;
}

/**
 * [CAL-01][CAL-03][CAL-06][CAL-09][CAL-09-h][D-170 (6)] The household's calendars (WP-22) on the
 * redesign (WP-137): ‹ Settings and + in the page bar; each calendar a row (its color, name, who it's
 * for with its sync and what's coming up, or Can’t sync in amber with why) that opens a sheet: the sync
 * line, Coming up (and how many more), its fields grouped (Who it's for as faces with Everyone), Save
 * on its bar, and Remove a red row that asks first. + (in the page bar and on the group's heading)
 * opens Add a calendar: the same fields with the public link; Add on its bar. A calendar comes back
 * open after a save in it (NFR-18-i); with none yet, Add a calendar is open. Events themselves are
 * never edited here: Apple Calendar is where they change.
 */
export function CalendarsView({
  calendars,
  members,
  timezone,
  now,
  open,
  add = false,
  notice,
  error,
  waiting,
  who,
}: CalendarsViewProps) {
  const current = members.filter((m) => !m.archived);
  const plus = <OpenSheet name="add-calendar" label="Add a calendar" icon="plus" />;
  return (
    <main className="fw-page fw-page--wide fw-plist fw-ctpage">
      <AdminHeader current="/admin/calendars" waiting={waiting} who={who} crumb={false} />
      <nav className="fw-pagebar" aria-label="Calendars">
        <Link href={SETTINGS_HREF} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Settings
        </Link>
        <span className="fw-pagebar__grow" />
        {plus}
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">Calendars</h1>
        <p className="fw-type-subhead">
          From Apple Calendar by their public link. FamilyWise only reads them, every 15 minutes.
        </p>
      </header>
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <section className="fw-group" aria-labelledby="calendars-heading">
        <h2 className="fw-group__title" id="calendars-heading">
          <span>Calendars</span>
          <span className="fw-group__aside">{plus}</span>
        </h2>
        <ul className="fw-group__list" role="list" aria-label="Calendars">
          {calendars.length === 0 ? (
            <li className="fw-cell">
              <div className="fw-cell__hit">
                <span className="fw-cell__text">
                  <span className="fw-cell__sub">No calendars yet. Add one with +.</span>
                </span>
              </div>
            </li>
          ) : (
            calendars.map((c) => {
              const row = calendarLine(c, members, now, timezone);
              const sync = syncStatus(c, timezone);
              const more = c.upcomingCount - c.upcoming.length;
              return (
                <CalendarSheetRow
                  key={c.id}
                  name={c.name}
                  color={c.color}
                  line={row.line}
                  warning={row.warning}
                  formId={calendarFormId(c.id)}
                  open={open === c.id}
                >
                  {sync.kind === 'error' ? (
                    <p className="fw-calendar__sync fw-calsheet__sync" data-state="error">
                      <span className="fw-health__state">
                        <Icon name="warning" size={20} />
                        {sync.label}
                      </span>
                      <span className="fw-health__message">{sync.detail}</span>
                    </p>
                  ) : (
                    <p className="fw-calsheet__line">{sheetSyncLine(c, now, timezone)}</p>
                  )}
                  {c.upcoming.length > 0 ? (
                    <FormGroup
                      title="Coming up"
                      label={`Coming up on ${c.name}`}
                      foot={more > 0 ? `And ${more} more in the next four months.` : undefined}
                    >
                      {c.upcoming.map((e) => (
                        <li key={e.id} className="fw-cell fw-cell--icon">
                          <div className="fw-cell__hit">
                            <span className="fw-cell__icon" data-tone="plain">
                              <Icon name="calendar" size={20} />
                            </span>
                            <span className="fw-cell__text">
                              <span className="fw-cell__title">{e.title || 'Untitled event'}</span>
                              <span className="fw-cell__sub">{eventLine(e, timezone)}</span>
                            </span>
                          </div>
                        </li>
                      ))}
                    </FormGroup>
                  ) : sync.kind === 'ok' ? (
                    <p className="fw-calsheet__line fw-calsheet__none">
                      Nothing coming up in the next four months.
                    </p>
                  ) : null}
                  <CalendarForm
                    id={c.id}
                    initial={{
                      name: c.name,
                      color: c.color,
                      memberIds: c.memberIds,
                      showOnBoard: c.showOnBoard,
                    }}
                    members={current}
                  />
                  {/* [D-170 (4)] Removing asks first, in a sheet that says what happens. */}
                  <FormGroup foot="It stays in Apple Calendar." className="fw-calsheet__end">
                    <SheetRow
                      icon="trash"
                      danger
                      title={`Remove ${c.name}`}
                      sheetTitle={`Remove ${c.name}?`}
                      cancelLabel="Cancel"
                    >
                      <p className="fw-sheetline fw-menuline">
                        <strong>Its events leave FamilyWise and the boards.</strong>
                        The calendar itself stays in Apple Calendar, and you can add it again any
                        time.
                      </p>
                      <form action={removeCalendar} className="fw-group">
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="name" value={c.name} />
                        <ul className="fw-group__list" role="list">
                          <ActRow
                            icon={<Icon name="trash" size={20} />}
                            title={`Remove ${c.name}`}
                            danger
                          />
                        </ul>
                      </form>
                    </SheetRow>
                  </FormGroup>
                </CalendarSheetRow>
              );
            })
          )}
        </ul>
        <p className="fw-group__foot">Tap one to see what’s coming up and to change it.</p>
      </section>

      {/* With no calendar yet, adding one is all there is to do here. A new calendar comes back
          open in its own sheet, so this one is drawn afresh with each calendar added. */}
      <FormSheet
        key={calendars.length}
        name="add-calendar"
        title="Add a calendar"
        open={add || calendars.length === 0}
        action={{ label: 'Add', form: calendarFormId() }}
      >
        <CalendarForm members={current} />
      </FormSheet>
    </main>
  );
}
