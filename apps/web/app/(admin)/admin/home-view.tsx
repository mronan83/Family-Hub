import type { PenaltyReason } from '@/lib/penalties';
import { GivePenaltyForm, type PenaltyPerson } from './penalties/give-form';
import { Banner, Button, Fold, Icon, type IconName } from '@familywise/ui';
import Link from 'next/link';
import type { HomeAlert } from '@/lib/home-alerts';
import { GroceriesQuick, type GroceriesQuickData } from './groceries-quick';
import type { QuickAddState } from './groceries/actions';
import { AdminHeader } from './header';
import { noSchoolToday, undoNoSchool } from './home-actions';
import { QuickSheet } from './quick-sheet';
import { schoolTodayLine } from '@/lib/home-quick';
import type { NavWho } from './nav';
import { ClosureForm } from './school/forms';

/** [MEAL-12] Home's lunch card (WP-73): the lunch week it opens, and what it says of it. */
export interface LunchQuick {
  /** `/admin/meals?week=…#lunch`: this week Monday to Friday, the coming week at the weekend. */
  href: string;
  /** The tile's line: "Maya: 1 day to pick", or "All set" (WP-129). */
  words: string;
}

/** Today at school, for Home's school tile. */
export type SchoolToday =
  | { state: 'school'; yearId: string }
  /** Today is off: by a snow day made here (undoable), or by another day off or break. */
  | { state: 'off'; yearId: string; name: string; snowDayId: string | null }
  | { state: 'weekend'; yearId: string }
  /** Today is outside every school year; the next one (if any) takes a day off. */
  | { state: 'none'; yearId: string | null };

export const HOME_NOTICES: Record<string, { kind: 'info' | 'notice'; text: string }> = {
  welcome: {
    kind: 'info',
    text: 'Your household is ready. Invite another admin from Settings, Family options, when you like.',
  },
  joined: { kind: 'info', text: 'You’ve joined the household.' },
  password: { kind: 'info', text: 'Your password is changed.' },
  snow: { kind: 'info', text: 'No school today. Today’s chores follow a day off school.' },
  'school-back': { kind: 'info', text: 'Today is a school day again.' },
  dayoff: { kind: 'info', text: 'Day off saved.' },
  'no-year': { kind: 'notice', text: 'Today isn’t in a school year. Set one up in School.' },
  failed: { kind: 'notice', text: 'That didn’t save. Try again in a moment.' },
  // [PTS-09] Give a penalty (WP-120).
  'penalty-given': { kind: 'info', text: 'Penalty given. It shows on the board with its reason.' },
};

/** [PTS-09] What Give a penalty on Home needs, while penalties are on (WP-120). */
export interface PenaltyQuick {
  people: PenaltyPerson[];
  reasons: PenaltyReason[];
  requestId: string;
}

function Tile({
  icon,
  href,
  label,
  line,
}: {
  icon: IconName;
  href: string;
  label: string;
  /** A short line under the name ("Maya: 1 day to pick"). */
  line?: string;
}) {
  return (
    <li>
      <Link href={href} className="fw-quick__tile">
        <span className="fw-quick__icon">
          <Icon name={icon} size={24} />
        </span>
        <span className="fw-quick__name">{label}</span>
        {line ? <span className="fw-quick__line2">{line}</span> : null}
      </Link>
    </li>
  );
}

function AlertRow({ a }: { a: HomeAlert }) {
  return (
    <li className="fw-alert" data-level={a.level}>
      <Icon name={a.icon} size={22} className="fw-alert__icon" />
      <span className="fw-alert__text">{a.text}</span>
      <Link href={a.href} className="fw-btn fw-btn--secondary fw-alert__go">
        {a.cta}
      </Link>
    </li>
  );
}

/**
 * [NFR-17][US-109] Home at a glance (WP-57, D-84): what needs a parent now and what to know soon,
 * each with where to deal with it. [MEAL-27] Then Groceries, which adds to the list without leaving
 * Home (WP-112, D-142), shown when the list is empty too. Then the quick actions, tiles only (WP-129,
 * D-162): Add a chore, Add a task, Give a penalty (a sheet with its form, while penalties are on), Add
 * a meal (a sheet: Plan this week or New meal), School today (a sheet: No school today or Undo, and
 * Add a day off), School lunches (the lunch week, WP-73, while a child has school lunch), School menu
 * (School menus), Add a reward and Add a goal. With no school year, Set up school stands in for the
 * three school tiles. The household's options are in Settings, Family options.
 */
export function HomeView({
  name,
  dateLine,
  alerts,
  school,
  lunch,
  groceries,
  groceriesDev,
  notice,
  penalty = null,
  waiting,
  who,
  open = null,
  renderKey = 'home',
}: {
  name: string;
  /** Today, in words. */
  dateLine: string;
  alerts: HomeAlert[];
  school: SchoolToday;
  /** None when no child has school lunch. */
  lunch?: LunchQuick | null;
  groceries: GroceriesQuickData;
  /** For the dev page only: Groceries' field typed into, or its line after an Add. */
  groceriesDev?: { typed?: string; added?: QuickAddState['added']; brand?: string };
  notice?: string | null;
  /** [PTS-09] Give a penalty, while penalties are on (WP-120); none while off. */
  penalty?: PenaltyQuick | null;
  waiting?: number;
  who?: NavWho | null;
  /** [NFR-17] A tile's sheet open at first: the dev page's pictures only (WP-129). */
  open?: 'penalty' | 'meal' | 'school' | null;
  /** New on each render of the page, so a sheet is shown closed after its form saves. */
  renderKey?: string;
}) {
  const n = notice ? HOME_NOTICES[notice] : undefined;
  const act = alerts.filter((a) => a.level === 'act');
  const note = alerts.filter((a) => a.level === 'note');
  return (
    <main className="fw-page fw-page--wide">
      <AdminHeader current="/admin" waiting={waiting} who={who} />
      {n ? <Banner kind={n.kind}>{n.text}</Banner> : null}
      <header className="fw-settings__head">
        <h1>{name}</h1>
        <p className="fw-muted">{dateLine}</p>
      </header>

      <section className="fw-card" aria-labelledby="needs-heading">
        <h2 id="needs-heading">Needs you</h2>
        {act.length ? (
          <ul className="fw-alerts" aria-label="Needs you">
            {act.map((a) => (
              <AlertRow key={a.key} a={a} />
            ))}
          </ul>
        ) : (
          <p className="fw-alerts__clear">
            <Icon name="check" size={22} />
            Nothing needs you right now.
          </p>
        )}
        {note.length ? (
          <>
            <h3 id="heads-up-heading">Heads-up</h3>
            <ul className="fw-alerts" aria-label="Heads-up">
              {note.map((a) => (
                <AlertRow key={a.key} a={a} />
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {/* [MEAL-27] Groceries, above the quick actions (WP-112; WP-129, D-162). */}
      <ul className="fw-quick fw-quick--groceries" aria-label="Groceries">
        <GroceriesQuick data={groceries} dev={groceriesDev} />
      </ul>

      <section aria-labelledby="quick-heading" className="fw-quick-wrap">
        <h2 id="quick-heading">Quick actions</h2>
        {/* [NFR-17][US-109] Tiles only, by use (WP-129, D-162); a sheet's tile is remade on each
            render of the page, so a saved form's redirect back here shows it closed. */}
        <ul className="fw-quick" aria-label="Quick actions" key={renderKey}>
          <Tile icon="clipboard-check" href="/admin/chores/new" label="Add a chore" />
          <Tile icon="list-check" href="/admin/chores/new?kind=task" label="Add a task" />
          {penalty ? (
            // [PTS-09][US-1111] Give a penalty, its form as it was (WP-120), in a sheet.
            <QuickSheet
              id="penalties"
              icon="minus-circle"
              label="Give a penalty"
              tone="penalty"
              open={open === 'penalty'}
            >
              <GivePenaltyForm
                people={penalty.people}
                reasons={penalty.reasons}
                requestId={penalty.requestId}
                back="/admin"
              />
            </QuickSheet>
          ) : null}
          <QuickSheet icon="utensils" label="Add a meal" narrow open={open === 'meal'}>
            <ul className="fw-choice" aria-label="Add a meal">
              <li>
                <Link href="/admin/meals?add=1#add">
                  <span className="fw-quick__icon">
                    <Icon name="calendar" size={24} />
                  </span>
                  <span>
                    <b>Plan this week</b>
                    <span className="fw-choice__hint">Put a meal on a day of the week</span>
                  </span>
                  <Icon name="chevron-right" size={20} />
                </Link>
              </li>
              <li>
                <Link href="/admin/meals/library?add=1#add-meal">
                  <span className="fw-quick__icon">
                    <Icon name="plus" size={24} />
                  </span>
                  <span>
                    <b>New meal</b>
                    <span className="fw-choice__hint">Add one to the meal library</span>
                  </span>
                  <Icon name="chevron-right" size={20} />
                </Link>
              </li>
            </ul>
          </QuickSheet>
          {school.yearId ? (
            <>
              <QuickSheet
                icon="snowflake"
                label="School today"
                line={schoolTodayLine(school)}
                narrow
                open={open === 'school'}
              >
                <div className="fw-sheet__body">
                  {school.state === 'school' ? (
                    <>
                      <p className="fw-quick__status">Today is a school day.</p>
                      <form action={noSchoolToday}>
                        <Button type="submit" variant="secondary" icon="snowflake">
                          No school today
                        </Button>
                      </form>
                    </>
                  ) : school.state === 'off' ? (
                    <>
                      <p className="fw-quick__status">No school today: {school.name}</p>
                      {school.snowDayId ? (
                        <form action={undoNoSchool}>
                          <input type="hidden" name="id" value={school.snowDayId} />
                          <Button type="submit" variant="ghost" icon="undo">
                            Undo
                          </Button>
                        </form>
                      ) : null}
                    </>
                  ) : (
                    <p className="fw-quick__status">
                      {school.state === 'weekend'
                        ? 'No school today: the weekend'
                        : 'No school year today'}
                    </p>
                  )}
                  {/* [NFR-18] The fold's look, as a school year's Add a day off (WP-94). */}
                  <Fold variant="inner" id="home-day-off" title="Add a day off">
                    <ClosureForm schoolYearId={school.yearId} fromHome />
                  </Fold>
                </div>
              </QuickSheet>
              {lunch ? (
                // [MEAL-12][US-709] The lunch picks, this week or the coming one (WP-73).
                <Tile icon="lunch" href={lunch.href} label="School lunches" line={lunch.words} />
              ) : null}
              <Tile icon="sync" href="/admin/meals/menus" label="School menu" />
            </>
          ) : (
            <Tile icon="school" href="/admin/school" label="Set up school" />
          )}
          <Tile icon="gift" href="/admin/rewards/new" label="Add a reward" />
          <Tile icon="target" href="/admin/goals/new" label="Add a goal" />
        </ul>
      </section>
    </main>
  );
}
