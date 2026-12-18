import type { GroceryItem } from '@/lib/groceries';
import type { WeekReview } from '@/lib/meal-groceries';
import { WeekGroceries } from './week-groceries';
import {
  type AvatarKey,
  Banner,
  Button,
  Icon,
  type IconName,
  type MemberColor,
} from '@familywise/ui';
import Link from 'next/link';
import { addDays, dayName } from '@/lib/board-calendar';
import {
  daySet,
  daySetWords,
  daySummary,
  entryName,
  type MealRow,
  type PlanEntry,
  planByDay,
  type Slot,
  SLOT_ICONS,
  SLOT_WORDS,
  SLOTS,
  weekLabel,
  weekSet,
} from '@/lib/meals';
import { AdminHeader } from '../header';
import { changeMealEntry, copyLastWeek } from './actions';
import { EntryForm } from './entry-form';
import { EntryMenu } from './entry-menu';
import { OpenSheet, SheetRow } from '../groceries/sheets';
import { LunchSection } from './lunch-section';
import type { LunchChild } from '@/lib/lunch';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const monthDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const noon = (date: string) => new Date(`${date}T12:00:00Z`);

/** [MEAL-14] A folded day's name for a screen reader: "Thursday, Oct 15, today, 2 of 4 set". */
function dayWords(d: string, set: { set: number; of: number; complete: boolean }, today: boolean) {
  return `${weekday.format(noon(d))}, ${monthDay.format(noon(d))}${today ? ', today' : ''}, ${
    set.complete ? 'all set' : daySetWords(set)
  }`;
}

export interface MealsViewProps {
  /** The first day of the week shown, and today, both household dates. */
  week: string;
  today: string;
  days: string[];
  entries: PlanEntry[];
  meals: MealRow[];
  /** The family; faces for the lunch list's children (WP-74). */
  members: {
    id: string;
    displayName: string;
    avatarKey?: AvatarKey | null;
    color?: MemberColor;
  }[];
  /** A day and slot to add to, from an "Add" link. */
  addAt: { day: string; slot: Slot } | null;
  /** [NFR-17] Open Add to the plan with no day chosen: Home's Plan this week (WP-129). */
  addOpen?: boolean;
  /** [MEAL-15] The entry opened for editing, from Change's "Edit" (WP-76). */
  editId?: string | null;
  /** [MEAL-14] A day to show opened, the one just added to or changed (WP-75). */
  openDay?: string | null;
  /** The new entry's id, made by the page. */
  newId: string;
  /** Each child's school lunch for the week (WP-26). */
  lunch: LunchChild[];
  /** The household's school menus, for each child's choice (WP-27). */
  menus?: { id: string; name: string }[];
  notice: string | null;
  error: string | null;
  /** [MEAL-19] The week's Add to groceries, opened (WP-105): its review and what is on the list. */
  groceries?: { review: WeekReview; open: GroceryItem[] } | null;
  /** [NFR-13-w] Usual week's sheet open at first: the dev page's picture (WP-134). */
  usualOpen?: boolean;
}

/**
 * [MEAL-01][MEAL-02][MEAL-03][MEAL-08] The week's meals for a parent: each day's breakfast, snack,
 * lunch and dinner, each slot's entries in order (a meal from the library or something written in,
 * for everyone or any set of people, with a note) with Change (earlier, later, edit, remove) and Add;
 * the week before and after; "Add to the plan"; and copying last week here. [MEAL-15] Edit opens the
 * entry's form in place, under it, filled with what was saved (WP-76).
 *
 * [MEAL-14][US-711][D-98] Every day is folded at first (WP-75): its weekday, date and "X of Y set",
 * or a check when every meal of the day has one; today stays outlined. Opened, it is the day as
 * before. A day opens by itself when one of its meals is being edited or was just added or changed.
 * "Add to the plan" and "Copy last week" follow the days, both folded at first; a day's Add opens
 * "Add to the plan" with that day and meal filled in. Folding is the browser's own (details), so it
 * works before the page hydrates.
 */
export function MealsView({
  week,
  today,
  days,
  entries,
  meals,
  members,
  addAt,
  addOpen = false,
  editId = null,
  openDay = null,
  newId,
  lunch,
  menus = [],
  notice,
  error,
  groceries = null,
  usualOpen = false,
}: MealsViewProps) {
  const plan = planByDay(entries, days);
  const mealsById = new Map(meals.map((m) => [m.id, m]));
  // [MEAL-10] An entry's people, in the family's order.
  const whose = (ids: string[]) =>
    members.filter((m) => ids.includes(m.id)).map((m) => ({ id: m.id, name: m.displayName }));
  const thisWeek = days.includes(today);
  // [MEAL-14] The day opened by itself: the edited entry's, else the one just added to or changed,
  // else the one whose + was tapped (its day stays open behind the Add sheet).
  const editing = editId ? entries.find((e) => e.id === editId) : undefined;
  const opened =
    editing?.planDate ??
    (openDay && days.includes(openDay) ? openDay : null) ??
    (addAt && days.includes(addAt.day) ? addAt.day : null);

  const { set: weekSetN, of: weekOf } = weekSet(plan);
  // [NFR-13-u] Today's day is open when the page loads (D-166 (7)); one being edited, added to or
  // changed opens instead.
  const shownOpen = opened ?? (thisWeek ? today : null);

  return (
    <main className="fw-page fw-page--wide fw-mealpage">
      <AdminHeader current="/admin/meals" />
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <div className="fw-meals__cols">
        <div className="fw-meals__main">
          <nav className="fw-pagebar" aria-label="Weeks">
            <Link
              className="fw-pagebar__btn fw-pagebar__icon fw-press"
              href={`/admin/meals?week=${addDays(week, -7)}`}
              aria-label="Last week"
            >
              <Icon name="chevron-left" size={22} />
            </Link>
            <Link
              className="fw-pagebar__btn fw-pagebar__icon fw-press"
              href={`/admin/meals?week=${addDays(week, 7)}`}
              aria-label="Next week"
            >
              <Icon name="chevron-right" size={22} />
            </Link>
            {thisWeek ? null : (
              <Link className="fw-pagebar__btn fw-press fw-pagebar__pill" href="/admin/meals">
                This week
              </Link>
            )}
            <span className="fw-pagebar__grow" />
            <Link href="/admin/meals/library" className="fw-pagebar__btn fw-press">
              Meal library
            </Link>
            <OpenSheet name="add-meal" label="Add a meal" icon="plus" />
          </nav>
          <header className="fw-groc__head">
            <h1 id="meals-heading" className="fw-type-large">
              Meals
            </h1>
            <p className="fw-type-subhead">
              {thisWeek ? 'This week' : weekLabel(week)} · {weekSetN} of {weekOf} set
            </p>
          </header>

          <section className="fw-group fw-week" aria-labelledby="week-heading">
            <h2 className="fw-group__title" id="week-heading">
              <span>{weekLabel(week)}</span>
              {/* [MEAL-19] What the week's meals need, onto the grocery list (WP-105). */}
              {entries.length > 0 ? (
                <span className="fw-group__aside">
                  <Link
                    className="fw-pagebar__btn fw-press fw-week__groc"
                    href={`/admin/meals?week=${week}&groceries=1`}
                  >
                    <Icon name="shopping-cart" size={20} />
                    Add to groceries
                  </Link>
                </span>
              ) : null}
            </h2>
            <ol className="fw-group__list fw-meal-week" aria-labelledby="week-heading">
              {days.map((d) => {
                const slots = plan.get(d)!;
                const set = daySet(slots);
                return (
                  <li
                    key={d}
                    className="fw-cell fw-meal-day"
                    data-date={d}
                    data-today={d === today ? true : undefined}
                  >
                    <details open={d === shownOpen || undefined}>
                      <summary
                        className="fw-cell__hit fw-press fw-meal-day__head"
                        aria-label={dayWords(d, set, d === today)}
                      >
                        <span className="fw-cell__text">
                          <span className="fw-cell__title">
                            <b>{weekday.format(noon(d))}</b>{' '}
                            <span className="fw-meal-day__date">{monthDay.format(noon(d))}</span>
                            {d === today ? <span className="fw-meal-day__today">Today</span> : null}
                          </span>
                          <span className="fw-cell__sub">{daySummary(slots, mealsById)}</span>
                        </span>
                        <span className="fw-cell__end">
                          {set.complete ? (
                            <span className="fw-meal-day__check" role="img" aria-label="All set">
                              <Icon name="check" size={16} />
                            </span>
                          ) : (
                            <span className="fw-meal-day__count">
                              {set.set} of {set.of}
                            </span>
                          )}
                        </span>
                        <Icon name="chevron-right" size={16} className="fw-meal-day__chev" />
                      </summary>
                      <div className="fw-meal-day__body">
                        {SLOTS.map((s) => {
                          const list = slots[s];
                          const label = `${dayName(d)} ${SLOT_WORDS[s].toLowerCase()}`;
                          return (
                            <div
                              key={s}
                              id={`${d}-${s}`}
                              className="fw-meal-slot"
                              role="group"
                              aria-label={label}
                            >
                              <div className="fw-meal-slot__head">
                                <span className="fw-meal-slot__name">
                                  <Icon name={SLOT_ICONS[s]} size={16} />
                                  {SLOT_WORDS[s]}
                                </span>
                                <Link
                                  className="fw-pagebar__btn fw-pagebar__icon fw-press"
                                  href={`/admin/meals?week=${week}&day=${d}&slot=${s}`}
                                  scroll={false}
                                  aria-label={`Add to ${label}`}
                                >
                                  <Icon name="plus" size={20} />
                                </Link>
                              </div>
                              {list.length ? (
                                <ul className="fw-meal-slot__list">
                                  {list.map((e, i) => {
                                    const name = entryName(e, mealsById);
                                    const meal = e.mealId ? mealsById.get(e.mealId) : undefined;
                                    const people = whose(e.memberIds);
                                    return (
                                      <li key={e.id} className="fw-meal-entry" id={`entry-${e.id}`}>
                                        <span className="fw-meal-entry__words">
                                          <span className="fw-meal-entry__name">
                                            {meal ? (
                                              <Icon name={meal.icon as IconName} size={18} />
                                            ) : null}
                                            {name}
                                            {people.map((p) => (
                                              <span key={p.id} className="fw-pill">
                                                {p.name}
                                              </span>
                                            ))}
                                          </span>
                                          {e.notes ? (
                                            <span className="fw-meal-entry__note">{e.notes}</span>
                                          ) : null}
                                        </span>
                                        <EntryMenu
                                          title={`${name} · ${dayName(d)}, ${SLOT_WORDS[s].toLowerCase()}`}
                                          label={`Change ${name}, ${label}`}
                                          formId={`entry-${e.id}-form`}
                                          open={e.id === editId}
                                          form={
                                            <EntryForm
                                              id={e.id}
                                              week={week}
                                              days={days}
                                              today={today}
                                              members={members}
                                              meals={meals}
                                              initialDay={e.planDate}
                                              initialSlot={e.slot}
                                              entry={e}
                                              name={name}
                                              formId={`entry-${e.id}-form`}
                                            />
                                          }
                                          more={
                                            <form action={changeMealEntry}>
                                              <input type="hidden" name="week" value={week} />
                                              <input type="hidden" name="at" value={`${d}-${s}`} />
                                              <section
                                                className="fw-group"
                                                aria-labelledby={`more-${e.id}`}
                                              >
                                                <h2 className="fw-group__title" id={`more-${e.id}`}>
                                                  <span>More</span>
                                                </h2>
                                                <ul className="fw-group__list" role="list">
                                                  {list.length > 1 && i > 0
                                                    ? moreRow(
                                                        `earlier:${e.id}`,
                                                        'chevron-up',
                                                        'Move earlier',
                                                        `Move ${name} earlier`,
                                                      )
                                                    : null}
                                                  {list.length > 1 && i < list.length - 1
                                                    ? moreRow(
                                                        `later:${e.id}`,
                                                        'chevron-down',
                                                        'Move later',
                                                        `Move ${name} later`,
                                                      )
                                                    : null}
                                                  {moreRow(
                                                    `remove:${e.id}`,
                                                    'trash',
                                                    `Remove from ${label}`,
                                                    `Remove ${name} from ${label}`,
                                                    true,
                                                  )}
                                                </ul>
                                              </section>
                                            </form>
                                          }
                                        />
                                      </li>
                                    );
                                  })}
                                </ul>
                              ) : (
                                // [NFR-13-u] An empty meal says so; lunch points at School lunch.
                                <p className="fw-meal-slot__none">
                                  Nothing planned.
                                  {s === 'lunch' && lunch.length > 0 ? (
                                    <>
                                      {' '}
                                      <span className="fw-groc__phone">School lunch is below.</span>
                                      <span className="fw-groc__laptop">
                                        School lunch is beside.
                                      </span>
                                    </>
                                  ) : null}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* [NFR-13-v] Plan: Add a meal and Copy last week, each a sheet (D-166). */}
          <section className="fw-group" id="add" aria-labelledby="plan-heading">
            <h2 className="fw-group__title" id="plan-heading">
              <span>Plan</span>
            </h2>
            <ul className="fw-group__list" role="list">
              <SheetRow
                name="add-meal"
                icon="plus"
                tone="primary"
                title="Add a meal"
                sub="From the library or anything you write in"
                sheetTitle="Add to the plan"
                open={addAt !== null || addOpen}
                action={{ label: 'Add', form: 'entry-new' }}
              >
                <div className="fw-meal-sheet">
                  <EntryForm
                    key={`${newId}-${addAt?.day ?? ''}-${addAt?.slot ?? ''}`}
                    id={newId}
                    week={week}
                    days={days}
                    today={today}
                    members={members}
                    meals={meals}
                    initialDay={addAt?.day ?? (days.includes(today) ? today : days[0]!)}
                    initialSlot={addAt?.slot ?? 'dinner'}
                    formId="entry-new"
                  />
                </div>
              </SheetRow>
              <SheetRow
                icon="copy"
                tone="primary"
                title="Copy last week"
                sub="Everything planned for last week, on the same days"
                sheetTitle="Copy last week"
                action={{ label: 'Copy', form: 'copy-week' }}
              >
                <form
                  id="copy-week"
                  action={copyLastWeek}
                  className="fw-form fw-meal-sheet"
                  aria-label="Copy last week"
                >
                  <input type="hidden" name="week" value={week} />
                  <p className="fw-muted">
                    Everything planned for last week, copied into this week on the same days. Each
                    copy can be changed on its own.
                  </p>
                  <fieldset className="fw-field fw-fieldset">
                    <legend className="fw-field__label">
                      Where this week already has a meal planned
                    </legend>
                    <div className="fw-actions">
                      <label className="fw-choice">
                        <input type="radio" name="mode" value="skip" defaultChecked />
                        Keep it
                      </label>
                      <label className="fw-choice">
                        <input type="radio" name="mode" value="overwrite" />
                        Replace it with last week’s
                      </label>
                    </div>
                  </fieldset>
                  <div className="fw-actions">
                    <Button type="submit" variant="secondary" icon="copy">
                      Copy last week here
                    </Button>
                  </div>
                </form>
              </SheetRow>
            </ul>
          </section>
        </div>

        <div className="fw-meals__side">
          <LunchSection
            week={week}
            today={today}
            lunch={lunch}
            menus={menus}
            members={members}
            usualOpen={usualOpen}
          />
        </div>
      </div>
      {groceries ? (
        <WeekGroceries
          review={groceries.review}
          open={groceries.open}
          week={week}
          cancelHref={`/admin/meals?week=${week}`}
        />
      ) : null}
    </main>
  );
}

/** [NFR-13-u] A row of an entry's More: a submit of the change form, as Earlier, Later and Remove were. */
function moreRow(value: string, icon: IconName, words: string, aria: string, rm = false) {
  return (
    <li className={`fw-cell fw-cell--icon${rm ? ' fw-groc__rm' : ''}`}>
      <button
        type="submit"
        name="act"
        value={value}
        className="fw-cell__hit fw-press"
        aria-label={aria}
      >
        <span className="fw-cell__icon" data-tone={rm ? 'missed' : 'primary'}>
          <Icon name={icon} size={20} />
        </span>
        <span className="fw-cell__text">
          <span className="fw-cell__title">{words}</span>
        </span>
      </button>
    </li>
  );
}
