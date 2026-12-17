import type { PenaltyReason } from '@/lib/penalties';
import type { PenaltyPerson } from './penalties/give-form';
import { Banner, Button, Cell, Fold, Group, type IconName } from '@familywise/ui';
import Link from 'next/link';
import type { HomeAlert } from '@/lib/home-alerts';
import { GroceriesQuick, type GroceriesQuickData } from './groceries-quick';
import type { QuickAddState } from './groceries/actions';
import { AdminHeader } from './header';
import { noSchoolToday, undoNoSchool } from './home-actions';
import { PenaltyTile, QuickSheet, TileFace } from './quick-sheet';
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

/** [NFR-17][NFR-13] A tile that opens a page (WP-129, D-162; WP-133, D-165 (9)). */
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
      <Link href={href} className="fw-qtile fw-press">
        <TileFace icon={icon} label={label} line={line} />
      </Link>
    </li>
  );
}

/** [NFR-13][D-165 (9)] A Needs you or Heads-up row: the whole row a link, its place at the end. */
function AlertRow({ a }: { a: HomeAlert }) {
  return (
    <Cell
      icon={a.icon}
      tone={a.level === 'act' ? 'reward' : 'plain'}
      title={a.text}
      trailing={<span className="fw-cell__go">{a.cta}</span>}
      href={a.href}
    />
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
    <main className="fw-page fw-page--wide fw-home">
      <AdminHeader current="/admin" waiting={waiting} who={who} />
      {n ? <Banner kind={n.kind}>{n.text}</Banner> : null}
      <header className="fw-homehead">
        <p className="fw-type-eyebrow">{dateLine}</p>
        <h1 className="fw-type-large">{name}</h1>
      </header>

      <div className="fw-homecols">
        <div className="fw-homecols__main">
          <Group
            title="Needs you"
            headingId="needs-heading"
            aside={act.length || undefined}
            listLabel="Needs you"
          >
            {act.length ? (
              act.map((a) => <AlertRow key={a.key} a={a} />)
            ) : (
              <Cell icon="check" tone="plain" title="Nothing needs you right now." />
            )}
          </Group>
          {note.length ? (
            <Group title="Heads-up" headingId="heads-up-heading" listLabel="Heads-up">
              {note.map((a) => (
                <AlertRow key={a.key} a={a} />
              ))}
            </Group>
          ) : null}
        </div>

        <div className="fw-homecols__side">
          {/* [MEAL-27] Groceries, above the quick actions (WP-112; WP-129, D-162). */}
          <GroceriesQuick data={groceries} dev={groceriesDev} />

          <section aria-labelledby="quick-heading" className="fw-group fw-qtiles-wrap">
            <h2 className="fw-group__title" id="quick-heading">
              <span>Quick actions</span>
            </h2>
            {/* [NFR-17][US-109] Tiles only, by use (WP-129, D-162), three across (D-165 (9)); a
                sheet's tile is remade on each render of the page, so a saved form's redirect back
                here shows it closed. */}
            <ul className="fw-qtiles" aria-label="Quick actions" key={renderKey}>
              <Tile icon="clipboard-check" href="/admin/chores/new" label="Add a chore" />
              <Tile icon="list-check" href="/admin/chores/new?kind=task" label="Add a task" />
              {penalty ? (
                // [PTS-09][US-1111] Give a penalty, its form as it was (WP-120), in a sheet.
                <PenaltyTile
                  people={penalty.people}
                  reasons={penalty.reasons}
                  requestId={penalty.requestId}
                  open={open === 'penalty'}
                />
              ) : null}
              <QuickSheet icon="utensils" label="Add a meal" open={open === 'meal'}>
                <section className="fw-group">
                  <ul className="fw-group__list" role="list" aria-label="Add a meal">
                    <Cell
                      icon="calendar"
                      title="Plan this week"
                      subtitle="Put a meal on a day of the week"
                      href="/admin/meals?add=1#add"
                    />
                    <Cell
                      icon="plus"
                      title="New meal"
                      subtitle="Add one to the meal library"
                      href="/admin/meals/library?add=1#add-meal"
                    />
                  </ul>
                </section>
              </QuickSheet>
              {school.yearId ? (
                <>
                  <QuickSheet
                    icon="snowflake"
                    label="School today"
                    line={schoolTodayLine(school)}
                    open={open === 'school'}
                  >
                    <div className="fw-sheet-pad">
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
                    <Tile
                      icon="lunch"
                      href={lunch.href}
                      label="School lunches"
                      line={lunch.words}
                    />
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
        </div>
      </div>
    </main>
  );
}
