import { Banner, Button, Icon, type IconName } from '@familywise/ui';
import { mealCopy } from '@/lib/meal-copy';
import type { MealFormValue } from '@/lib/meals';
import Link from 'next/link';
import { type MealRow, SLOT_WORDS } from '@/lib/meals';
import { AdminHeader } from '../../header';
import { ItemMenu, NamedSheet, OpenSheet, RouteSheet, SheetRow } from '../../groceries/sheets';
import { setMealArchived } from '../actions';
import { MealForm } from '../meal-form';

/** "Breakfast or lunch", or "Any meal" when none is ticked. */
const goodFor = (m: MealRow) =>
  m.mealTypes.length === 0
    ? 'Any meal'
    : m.mealTypes
        .map((t, i) => (i === 0 ? SLOT_WORDS[t] : SLOT_WORDS[t].toLowerCase()))
        .join(m.mealTypes.length === 2 ? ' or ' : ', ')
        .replace(/, ([^,]*)$/, ' or $1');

/** A meal as its form takes it. */
const formValue = (m: MealRow): MealFormValue => ({
  name: m.name,
  description: m.description,
  icon: m.icon,
  mealTypes: m.mealTypes,
  recipeUrl: m.recipeUrl,
  ingredients: m.ingredients ?? [],
  recipeSteps: m.recipeSteps ?? [],
  recipeFiles: m.recipeFiles ?? [],
});

/**
 * [MEAL-02][NFR-18] The meal library: Add a meal folded to its button (WP-93); Our meals open, each
 * one with what it's good for and its recipe, to change or archive (plans that use it keep its
 * name); Archived folded to its count, to restore, and open again after a meal is archived (D-120).
 * [D-132] Each meal is one two-line row with ⋯ (Edit, Duplicate, Archive), as Chores' rows (WP-96,
 * Q10): Edit opens its form in place under the row; Duplicate opens Add a meal filled in, "(copy)".
 */
export function MealLibraryView({
  meals,
  notice,
  error,
  openArchived = false,
  householdId,
  editing = null,
  copy = null,
  addOpen = false,
  menu = null,
}: {
  meals: MealRow[];
  notice: string | null;
  error: string | null;
  /** Archived shown open: just after a meal was archived. */
  openArchived?: boolean;
  /** [MEAL-25] Where the meals' photos and PDFs go in storage (WP-105). */
  householdId: string;
  /** A meal's form shown open under its row (?edit=). */
  editing?: string | null;
  /** Duplicate: Add a meal opened, filled in from this meal (?copy=). */
  copy?: string | null;
  /** [NFR-17] Add a meal opened from Home's New meal (?add=1, WP-129). */
  addOpen?: boolean;
  /** The dev page's picture of a meal's ⋯ open: its id. */
  menu?: string | null;
}) {
  const original = copy ? meals.find((m) => m.id === copy) : undefined;
  const active = meals.filter((m) => !m.archivedAt);
  const archived = meals.filter((m) => m.archivedAt);
  const editingMeal = editing ? active.find((m) => m.id === editing) : undefined;
  return (
    <main className="fw-page fw-mealpage">
      <AdminHeader current="/admin/meals" />
      {error ? (
        <Banner kind="notice">{error}</Banner>
      ) : notice ? (
        <Banner kind="info">{notice}</Banner>
      ) : null}

      <div className="fw-meals__narrow">
        <nav className="fw-pagebar" aria-label="Meal library">
          <Link href="/admin/meals" className="fw-pagebar__btn fw-press fw-pagebar__back">
            <Icon name="chevron-left" size={22} />
            Meals
          </Link>
          <span className="fw-pagebar__grow" />
          <OpenSheet name="add-meal" label="Add a meal" icon="plus" />
        </nav>
        <header className="fw-groc__head">
          <h1 id="library-heading" className="fw-type-large">
            Meal library
          </h1>
          <p className="fw-type-subhead">
            The meals your family makes again, to choose from when you plan
          </p>
        </header>

        {/* [NFR-13-x] Our meals: one grouped list, ⋯ on each (Edit, Duplicate, Archive). */}
        <section className="fw-group" aria-labelledby="our-meals-heading">
          <h2 className="fw-group__title" id="our-meals-heading">
            <span>Our meals</span>
            <span className="fw-group__aside">{active.length}</span>
          </h2>
          {active.length === 0 ? (
            <p className="fw-groc__none">No meals yet. Add the ones you make most.</p>
          ) : (
            <ul className="fw-group__list" role="list" aria-label="Meals">
              {active.map((m) => (
                <li key={m.id} id={`meal-${m.id}`} className="fw-cell fw-cell--icon fw-meal-libro">
                  <div className="fw-cell__hit">
                    <span className="fw-cell__icon" data-tone="primary" aria-hidden>
                      <Icon name={m.icon as IconName} size={20} />
                    </span>
                    <span className="fw-cell__text">
                      <span className="fw-cell__title">
                        <Link
                          className="fw-meal-libro__name"
                          href={`/admin/meals/library?edit=${m.id}`}
                          scroll={false}
                        >
                          {m.name}
                        </Link>
                      </span>
                      <span className="fw-cell__sub">
                        {goodFor(m)}
                        {m.ingredients?.length
                          ? ` · ${m.ingredients.length} ingredient${m.ingredients.length === 1 ? '' : 's'}`
                          : ''}
                        {m.description ? ` · ${m.description}` : ''}
                        {m.recipeUrl ? (
                          <>
                            {' · '}
                            <a
                              href={m.recipeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Recipe for ${m.name}`}
                            >
                              Recipe
                            </a>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <ItemMenu title={m.name} label={`More for ${m.name}`} open={menu === m.id}>
                      <section className="fw-group" aria-label={`What to do with ${m.name}`}>
                        <ul className="fw-group__list" role="list">
                          <li className="fw-cell fw-cell--icon">
                            <Link
                              className="fw-cell__hit fw-press"
                              href={`/admin/meals/library?edit=${m.id}`}
                              scroll={false}
                              aria-label={`Edit ${m.name}`}
                            >
                              <span className="fw-cell__icon" data-tone="primary">
                                <Icon name="edit" size={20} />
                              </span>
                              <span className="fw-cell__text">
                                <span className="fw-cell__title">Edit</span>
                              </span>
                              <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                            </Link>
                          </li>
                          <li className="fw-cell fw-cell--icon">
                            <Link
                              className="fw-cell__hit fw-press"
                              href={`/admin/meals/library?copy=${m.id}`}
                              scroll={false}
                              aria-label={`Duplicate ${m.name}`}
                            >
                              <span className="fw-cell__icon" data-tone="primary">
                                <Icon name="copy" size={20} />
                              </span>
                              <span className="fw-cell__text">
                                <span className="fw-cell__title">Duplicate</span>
                                <span className="fw-cell__sub">
                                  A copy to change, like {m.name} for two
                                </span>
                              </span>
                              <Icon name="chevron-right" size={16} className="fw-cell__chevron" />
                            </Link>
                          </li>
                          <li className="fw-cell fw-cell--icon">
                            <form action={setMealArchived}>
                              <input type="hidden" name="id" value={m.id} />
                              <input type="hidden" name="archive" value="true" />
                              <button
                                type="submit"
                                className="fw-cell__hit fw-press"
                                aria-label={`Archive ${m.name}`}
                              >
                                <span className="fw-cell__icon" data-tone="plain">
                                  <Icon name="archive" size={20} />
                                </span>
                                <span className="fw-cell__text">
                                  <span className="fw-cell__title">Archive</span>
                                  <span className="fw-cell__sub">
                                    Not offered when you plan; plans that used it keep it
                                  </span>
                                </span>
                              </button>
                            </form>
                          </li>
                        </ul>
                      </section>
                    </ItemMenu>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {archived.length > 0 ? (
          <section className="fw-group">
            <ul className="fw-group__list" role="list">
              <SheetRow
                icon="archive"
                title={`Archived · ${archived.length}`}
                sub={archived.map((m) => m.name).join(', ')}
                sheetTitle="Archived"
                label="Archived"
                open={openArchived}
              >
                <section className="fw-group">
                  <ul className="fw-group__list" role="list" aria-label="Archived meals">
                    {archived.map((m) => (
                      <li key={m.id} className="fw-cell fw-groc__act">
                        <div className="fw-cell__hit">
                          <span className="fw-cell__text">
                            <span className="fw-cell__title">{m.name}</span>
                          </span>
                          <span className="fw-groc__acts">
                            <form action={setMealArchived}>
                              <input type="hidden" name="id" value={m.id} />
                              <input type="hidden" name="archive" value="false" />
                              <Button type="submit" variant="ghost" icon="undo">
                                Restore {m.name}
                              </Button>
                            </form>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="fw-group__foot">
                    Not offered when you plan; plans that used them keep them.
                  </p>
                </section>
              </SheetRow>
            </ul>
          </section>
        ) : null}
      </div>

      {/* [NFR-13-x] Add a meal: a sheet from + (and Home's New meal, Duplicate's copy). */}
      <NamedSheet
        name="add-meal"
        title="Add a meal"
        open={meals.length === 0 || Boolean(original) || addOpen}
        action={{ label: 'Add meal', form: 'meal-form-new' }}
      >
        {original ? (
          <Banner kind="info">
            A copy of <b>{original.name}</b>. Nothing is saved until you tap <b>Add meal</b>.
          </Banner>
        ) : null}
        <MealForm
          key={original?.id ?? 'new'}
          formId="meal-form-new"
          householdId={householdId}
          copy={original ? mealCopy(original) : undefined}
          copyFrom={original?.id}
        />
      </NamedSheet>
      {editingMeal ? (
        <RouteSheet
          title={`Edit ${editingMeal.name}`}
          closeHref="/admin/meals/library"
          action={{ label: 'Save changes', form: 'meal-form-edit' }}
        >
          <div className="fw-meal-sheet">
            <MealForm
              formId="meal-form-edit"
              householdId={householdId}
              id={editingMeal.id}
              initial={formValue(editingMeal)}
            />
          </div>
        </RouteSheet>
      ) : null}
    </main>
  );
}
