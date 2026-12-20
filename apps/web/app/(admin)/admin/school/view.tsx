import { Avatar, Banner, Icon, type IconName } from '@familywise/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SETTINGS_HREF } from '@/lib/admin-nav';
import type { DayType } from '@/lib/chores';
import { calendarDay } from '@/lib/chores';
import { cutoffWords } from '@/lib/lunch-picks';
import { CLOSURE_LABELS, DAY_TYPE_NAMES, type Day } from '@/lib/school';
import { archiveLine, closuresLine } from '@/lib/setup-facts';
import { Line } from '../fold-line';
import { FormGroup } from '../form-parts';
import { ItemMenu, RouteSheet, SheetRow } from '../groceries/sheets';
import { AdminHeader } from '../header';
import type { NavWho } from '../nav';
import { ActRow } from '../rewards/rows';
import { removeSchoolDate, setSchoolYearArchived } from './actions';
import type { ClosureRow, SchoolYearRow, TermRow } from './data';
import {
  DAY_OFF_FORM,
  DayOffForm,
  type FollowerOption,
  FollowersForm,
  LUNCH_FORM,
  LunchForm,
  SchoolYearForm,
  TERM_FORM,
  TermForm,
  YEAR_FORM,
} from './forms';
import { Timeline } from './timeline';

function span(start: string, end: string): string {
  return start === end ? calendarDay(start) : `${calendarDay(start)} to ${calendarDay(end)}`;
}

const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const WITH_YEAR = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const at = (d: string) => new Date(`${d}T12:00:00Z`);
/** A term's dates as the mockup writes them: "Aug 26 to Jan 15". */
const termSpan = (start: string, end: string) =>
  `${SHORT.format(at(start))} to ${SHORT.format(at(end))}`;

/** The page's address with a sheet open: `?open=` after its own query, if it has one. */
const withOpen = (base: string, open: string) =>
  `${base}${base.includes('?') ? '&' : '?'}open=${open}`;

/** + in the page bar or on a group's heading: opens a sheet by the address (D-170 (2)). */
function Plus({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="fw-pagebar__btn fw-pagebar__icon fw-press"
      aria-label={label}
      scroll={false}
    >
      <Icon name="plus" size={22} />
    </Link>
  );
}

/** A row that says how it is set and opens its sheet by the address: label, value, chevron. */
function LinkRow({
  href,
  label,
  value,
  end,
}: {
  href: string;
  label: string;
  value?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <li className="fw-cell fw-pickrow">
      <Link href={href} className="fw-fcell fw-press" scroll={false}>
        <span className="fw-fcell__label">{label}</span>
        {value !== undefined ? <span className="fw-fcell__value">{value}</span> : null}
        {end}
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </Link>
    </li>
  );
}

/** A plain row: an icon or face, a title and its line (Today, an empty list). */
function PlainRow({
  lead,
  title,
  sub,
  end,
}: {
  lead?: ReactNode;
  title?: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <li className={`fw-cell${lead ? ' fw-cell--icon' : ''}`}>
      <div className="fw-cell__hit">
        {lead}
        <span className="fw-cell__text">
          {title ? <span className="fw-cell__title">{title}</span> : null}
          {sub ? <span className="fw-cell__sub">{sub}</span> : null}
        </span>
        {end ? <span className="fw-cell__end">{end}</span> : null}
      </div>
    </li>
  );
}

const tile = (icon: IconName, tone: 'primary' | 'plain' = 'plain') => (
  <span className="fw-cell__icon" data-tone={tone}>
    <Icon name={icon} size={20} />
  </span>
);

/** A school year's row: it opens the year's page. */
function YearRow({ year, href }: { year: SchoolYearRow; href: string }) {
  return (
    <li className="fw-cell fw-cell--icon">
      <Link href={href} className="fw-cell__hit fw-press" aria-label={`Open ${year.name}`}>
        {tile('backpack', year.archivedAt ? 'plain' : 'primary')}
        <span className="fw-cell__text">
          <span className="fw-cell__title">
            {year.name}
            {year.isDefault && !year.archivedAt ? (
              <span className="fw-pill fw-pill--tag fw-school__tag">Default</span>
            ) : null}
          </span>
          <span className="fw-cell__sub">
            {span(year.startDate, year.endDate)}
            {year.schoolName ? ` · ${year.schoolName}` : ''}
          </span>
        </span>
        <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
      </Link>
    </li>
  );
}

export interface SchoolMember extends FollowerOption {
  /** Today's day type, and the school year it comes from. */
  today: { dayType: DayType; schoolYearId: string | null } | null;
}

/** [D-170 (7)] The sheet School opens by the address: Add a school year, Lunch changes, Archived. */
export type SchoolSection = 'lunch' | 'add' | 'archived';

/**
 * [SCH-01][SCH-02] The household's school years (this year, next year, or two schools at once) and
 * what kind of day today is for each member. Chores set to school days, weekends or breaks follow
 * these (SCH-03). [D-170 (7)] On the redesign (WP-137): Today for each child, School years as rows that
 * open the year (+ in the page bar and on the heading open Add a school year as a sheet; Archived a
 * row that opens a sheet), and Lunch changes a row with its time that opens its sheet; two columns on
 * a laptop.
 */
export function SchoolView({
  today,
  members,
  years,
  cutoff,
  saved,
  open = null,
  waiting,
  who,
  base = '/admin/school',
  yearHref = (id) => `/admin/school/${id}`,
}: {
  today: string;
  members: SchoolMember[];
  years: SchoolYearRow[];
  /** [MEAL-09] The morning cut-off for lunch changes on the board, "HH:MM". */
  cutoff: string;
  saved: string | null;
  open?: SchoolSection | null;
  /** For a dev page; the live page leaves them to the header. */
  waiting?: number;
  who?: NavWho | null;
  /** The page's own address (the dev page's for the UI suite). */
  base?: string;
  /** Where a school year's row goes. */
  yearHref?: (id: string) => string;
}) {
  const yearName = new Map(years.map((y) => [y.id, y.name]));
  const active = years.filter((y) => !y.archivedAt);
  const archived = years.filter((y) => y.archivedAt);
  return (
    <main className="fw-page fw-page--wide fw-plist fw-school">
      <AdminHeader current="/admin/school" waiting={waiting} who={who} crumb={false} />
      <nav className="fw-pagebar" aria-label="School year">
        <Link href={SETTINGS_HREF} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          Settings
        </Link>
        <span className="fw-pagebar__grow" />
        <Plus href={withOpen(base, 'add')} label="Add a school year" />
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">School year</h1>
        <p className="fw-type-subhead">So chores and lunch follow the school calendar.</p>
      </header>
      {saved ? <Banner kind="info">Saved {saved}.</Banner> : null}

      <div className="fw-sidecols">
        <div>
          <FormGroup title={`Today, ${calendarDay(today)}`} label="Today for each member">
            {members.map((m) => (
              <PlainRow
                key={m.id}
                lead={
                  <Avatar
                    name={m.displayName}
                    avatarKey={m.avatarKey}
                    color={m.color}
                    size={36}
                    decorative
                  />
                }
                title={m.displayName}
                sub={
                  m.today
                    ? `${DAY_TYPE_NAMES[m.today.dayType]}${
                        m.today.schoolYearId ? ` · ${yearName.get(m.today.schoolYearId)}` : ''
                      }`
                    : '—'
                }
              />
            ))}
          </FormGroup>

          <FormGroup
            title="School years"
            aside={<Plus href={withOpen(base, 'add')} label="Add a school year" />}
            label="School years"
          >
            {active.length === 0 ? (
              <PlainRow sub="None yet. Until you add one, every weekday counts as summer, so chores set to school days don’t appear. Add one with +." />
            ) : (
              active.map((y) => <YearRow key={y.id} year={y} href={yearHref(y.id)} />)
            )}
            {archived.length > 0 ? (
              <SheetRow
                icon="archive"
                title="Archived"
                sub={archived.map((y) => y.name).join(', ')}
                sheetTitle="Archived"
                open={open === 'archived'}
              >
                <FormGroup
                  label="Archived school years"
                  foot="An archived year no longer applies. Open one to restore it."
                >
                  {archived.map((y) => (
                    <YearRow key={y.id} year={y} href={yearHref(y.id)} />
                  ))}
                </FormGroup>
              </SheetRow>
            ) : null}
          </FormGroup>
        </div>

        <div>
          {/* [MEAL-09][US-707] Lunch changes on the board close at a time each morning (D-95). */}
          <FormGroup
            title="Lunch changes"
            foot="After this, a child’s lunch change from the board waits for tomorrow."
          >
            <LinkRow
              href={withOpen(base, 'lunch')}
              label="Today’s lunch can change until"
              value={cutoffWords(cutoff)}
            />
          </FormGroup>
        </div>
      </div>

      {open === 'add' ? (
        <RouteSheet
          title="Add a school year"
          closeHref={base}
          action={{ label: 'Add', form: YEAR_FORM, ariaLabel: 'Add school year' }}
        >
          <SchoolYearForm />
        </RouteSheet>
      ) : null}
      {open === 'lunch' ? (
        <RouteSheet
          title="Lunch changes"
          closeHref={base}
          action={{ label: 'Save', form: LUNCH_FORM, ariaLabel: 'Save the cut-off' }}
        >
          <LunchForm
            cutoff={cutoff}
            help={`Household time, on school days; now ${cutoffWords(cutoff)}. After it, a day is locked on the board, and a change still waiting for a parent is dropped: the day stays as it was. A parent can change any day on Meals.`}
          />
        </RouteSheet>
      ) : null}
    </main>
  );
}

/** [D-170 (7)] The sheet a school year's page opens by the address. */
export type YearSection = 'dayoff' | 'term' | 'edit' | 'archive';

/** A day off's or a term's ⋯: what it is, and Remove in red, which acts from inside the sheet. */
function DateMenu({
  yearId,
  kind,
  item,
  line,
  foot,
  open,
}: {
  yearId: string;
  kind: 'closure' | 'term';
  item: { id: string; name: string };
  line: string;
  foot: string;
  open: boolean;
}) {
  return (
    <ItemMenu title={item.name} label={`More for ${item.name}`} open={open}>
      <p className="fw-sheetline fw-menuline">{line}</p>
      <form action={removeSchoolDate} className="fw-group">
        <input type="hidden" name="schoolYearId" value={yearId} />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={item.id} />
        <ul className="fw-group__list" role="list">
          <ActRow
            icon={<Icon name="trash" size={20} />}
            title={`Remove ${item.name}`}
            label={`Remove ${item.name}`}
            danger
          />
        </ul>
        <p className="fw-group__foot">{foot}</p>
      </form>
    </ItemMenu>
  );
}

/**
 * [SCH-01][SCH-02] One school year: its dates, the timeline of school days, breaks and days off,
 * its terms, and who follows it instead of the default. [D-170 (7)] On the redesign (WP-137): the
 * timeline on top (the left column on a laptop) with Who follows it as faces that apply as tapped;
 * Breaks and days off and Terms as groups with + (a sheet each) and each row's ⋯ holding Remove;
 * Dates and name as rows that open the year's form in a sheet; Archive a red row that asks first in
 * a sheet, Restore a row that acts at once.
 */
export function SchoolYearView({
  year,
  terms,
  closures,
  followers,
  members,
  days,
  weekStart,
  today,
  saved,
  open = null,
  more = null,
  waiting,
  who,
  base = `/admin/school/${year.id}`,
  schoolHref = '/admin/school',
}: {
  year: SchoolYearRow;
  terms: TermRow[];
  closures: ClosureRow[];
  /** The members ticked to follow it. */
  followers: string[];
  /** The household's members not archived. */
  members: FollowerOption[];
  days: Day[];
  weekStart: number;
  today: string;
  saved: string | null;
  open?: YearSection | null;
  /** The day off or term whose ⋯ is open (`?more=<its id>`). */
  more?: string | null;
  waiting?: number;
  who?: NavWho | null;
  /** The page's own address (the dev page's for the UI suite). */
  base?: string;
  /** School, where ‹ goes. */
  schoolHref?: string;
}) {
  const closureNames = new Map<string, string>();
  for (const c of closures) {
    for (const d of days) {
      if (d.day >= c.startDate && d.day <= c.endDate) closureNames.set(d.day, c.name);
    }
  }
  const archivedNow = year.archivedAt !== null;
  return (
    <main className="fw-page fw-page--wide fw-plist fw-school">
      <AdminHeader current="/admin/school" waiting={waiting} who={who} crumb={false} />
      <nav className="fw-pagebar" aria-label={year.name}>
        <Link href={schoolHref} className="fw-pagebar__btn fw-press fw-pagebar__back">
          <Icon name="chevron-left" size={22} />
          School years
        </Link>
        <span className="fw-pagebar__grow" />
      </nav>
      <header className="fw-groc__head">
        <h1 className="fw-type-large">{year.name}</h1>
        <p className="fw-type-subhead">
          {span(year.startDate, year.endDate)}
          {year.schoolName ? ` · ${year.schoolName}` : ''}
          {year.isDefault ? ' · Default' : ''}
          {archivedNow ? ' · Archived' : ''}
        </p>
      </header>
      {saved ? <Banner kind="info">Saved {saved}.</Banner> : null}

      <div className="fw-sidecols">
        <div>
          <section className="fw-group fw-groupbox" aria-label="Timeline">
            <div className="fw-group__list">
              <Timeline
                days={days}
                weekStart={weekStart}
                today={today}
                closureNames={closureNames}
              />
            </div>
          </section>

          <section className="fw-group" aria-labelledby="followers-heading">
            <h2 className="fw-group__title" id="followers-heading">
              <span>Who follows it</span>
            </h2>
            <FollowersForm schoolYearId={year.id} members={members} following={followers} />
            <p className="fw-group__foot">
              {year.isDefault
                ? 'Everyone not given another year follows the default.'
                : 'Tap who goes to this school; everyone else follows the default school year.'}
            </p>
          </section>
        </div>

        <div>
          <FormGroup
            title="Breaks and days off"
            aside={<Plus href={withOpen(base, 'dayoff')} label="Add a day off" />}
            label="Breaks and days off"
            foot={<Line line={closuresLine(days, closures, today)} />}
          >
            {closures.length === 0 ? (
              <PlainRow sub="None yet. Add one with +." />
            ) : (
              closures.map((c) => (
                <PlainRow
                  key={c.id}
                  lead={tile('calendar')}
                  title={c.name}
                  sub={`${CLOSURE_LABELS[c.closureType]} · ${span(c.startDate, c.endDate)}`}
                  end={
                    <DateMenu
                      yearId={year.id}
                      kind="closure"
                      item={c}
                      line={`${CLOSURE_LABELS[c.closureType]} · ${span(c.startDate, c.endDate)}`}
                      foot="Those days count as school days again."
                      open={more === c.id}
                    />
                  }
                />
              ))
            )}
          </FormGroup>

          <FormGroup
            title="Terms"
            aside={<Plus href={withOpen(base, 'term')} label="Add a term" />}
            label="Terms"
            foot={
              terms.length === 0 ? 'Terms are for reference, and later for goal dates.' : undefined
            }
          >
            {terms.length === 0 ? (
              <PlainRow sub="None yet. Add one with +." />
            ) : (
              terms.map((t) => (
                <PlainRow
                  key={t.id}
                  lead={tile('calendar')}
                  title={t.name}
                  sub={termSpan(t.startDate, t.endDate)}
                  end={
                    <DateMenu
                      yearId={year.id}
                      kind="term"
                      item={t}
                      line={span(t.startDate, t.endDate)}
                      foot="Only the term goes; the year’s days stay as they are."
                      open={more === t.id}
                    />
                  }
                />
              ))
            )}
          </FormGroup>

          <FormGroup title="Dates and name" label="Dates and name">
            <LinkRow href={withOpen(base, 'edit')} label="Name" value={year.name} />
            <LinkRow
              href={withOpen(base, 'edit')}
              label="School"
              value={year.schoolName ?? 'None'}
            />
            <LinkRow
              href={withOpen(base, 'edit')}
              label="First day"
              value={WITH_YEAR.format(at(year.startDate))}
            />
            <LinkRow
              href={withOpen(base, 'edit')}
              label="Last day"
              value={WITH_YEAR.format(at(year.endDate))}
            />
            <LinkRow
              href={withOpen(base, 'edit')}
              label="Default"
              value={<span className="fw-visually-hidden">{year.isDefault ? 'On' : 'Off'}</span>}
              end={
                <span
                  className="fw-switch fw-school__switch"
                  data-on={year.isDefault ? 'true' : undefined}
                  aria-hidden="true"
                >
                  <span className="fw-switch__knob" />
                </span>
              }
            />
          </FormGroup>

          {/* Set apart at the end, and rare (D-120); archiving asks first, restoring acts at once. */}
          {archivedNow ? (
            <form action={setSchoolYearArchived} className="fw-group">
              <input type="hidden" name="id" value={year.id} />
              <input type="hidden" name="archive" value="false" />
              <ul className="fw-group__list" role="list">
                <ActRow
                  icon={<Icon name="undo" size={20} />}
                  title={`Restore ${year.name}`}
                  label={`Restore ${year.name}`}
                />
              </ul>
              <p className="fw-group__foot">{archiveLine(true)}.</p>
            </form>
          ) : (
            <FormGroup foot={`${archiveLine(false)}.`}>
              <SheetRow
                icon="archive"
                danger
                title={`Archive ${year.name}`}
                label={`Archive ${year.name}…`}
                sheetTitle={`Archive ${year.name}?`}
                cancelLabel="Cancel"
                open={open === 'archive'}
              >
                <p className="fw-sheetline fw-menuline">
                  <strong>It stops applying.</strong> Anyone following it goes back to the default
                  school year. Its days off stay as a record, and it can be restored from Archived.
                </p>
                <form action={setSchoolYearArchived} className="fw-group">
                  <input type="hidden" name="id" value={year.id} />
                  <input type="hidden" name="archive" value="true" />
                  <ul className="fw-group__list" role="list">
                    <ActRow
                      icon={<Icon name="archive" size={20} />}
                      title={`Archive ${year.name}`}
                      label={`Archive ${year.name}`}
                      danger
                    />
                  </ul>
                </form>
              </SheetRow>
            </FormGroup>
          )}
        </div>
      </div>

      {open === 'dayoff' ? (
        <RouteSheet
          title="Add a day off"
          closeHref={base}
          action={{ label: 'Add', form: DAY_OFF_FORM, ariaLabel: 'Add day off' }}
        >
          <DayOffForm schoolYearId={year.id} />
        </RouteSheet>
      ) : null}
      {open === 'term' ? (
        <RouteSheet
          title="Add a term"
          closeHref={base}
          action={{ label: 'Add', form: TERM_FORM, ariaLabel: 'Add term' }}
        >
          <TermForm schoolYearId={year.id} />
        </RouteSheet>
      ) : null}
      {open === 'edit' ? (
        <RouteSheet
          title="Dates and name"
          closeHref={base}
          action={{ label: 'Save', form: YEAR_FORM, ariaLabel: 'Save changes' }}
        >
          <SchoolYearForm
            id={year.id}
            initial={{
              name: year.name,
              schoolName: year.schoolName,
              startDate: year.startDate,
              endDate: year.endDate,
              isDefault: year.isDefault,
            }}
          />
        </RouteSheet>
      ) : null}
    </main>
  );
}
