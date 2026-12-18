'use client';

import { Banner, IconPicker, type IconName } from '@familywise/ui';
import type { FormState } from '@/lib/auth/messages';
import { useFormAction } from '@/lib/forms';
import { useState } from 'react';
import { type Ingredient, type MealFormValue, SLOT_WORDS, SLOTS } from '@/lib/meals';
import { FieldRow, FormGroup, TickChips } from '../form-parts';
import { saveMeal } from './actions';
import { IngredientsField } from './ingredients-field';
import { RecipeField } from './recipe-field';

/**
 * [MEAL-02][MEAL-07] Add a meal to the library, or change one: its name, a description, what it's good
 * for (offered first for those meals of the day), a recipe link, its ingredients (WP-105) and an icon.
 * [MEAL-02-a][D-167] As groups in its sheet (WP-135); Add meal or Save changes on the sheet's bar.
 */
export function MealForm({
  id,
  initial: editing,
  copy,
  copyFrom,
  householdId,
  formId,
}: {
  /** [MEAL-02-a] Its id, for the sheet's bar to submit it (WP-135). */
  formId?: string;
  id?: string;
  initial?: MealFormValue;
  /** [D-132] Duplicate: a new meal, filled in from another (WP-96). */
  copy?: MealFormValue;
  /** [MEAL-25] Duplicate's original: its photos and PDFs are copied once the copy is saved. */
  copyFrom?: string;
  /** [MEAL-25] Where its photos and PDFs go in storage (WP-105). */
  householdId: string;
}) {
  const [state, onSubmit] = useFormAction(saveMeal, {} as FormState);
  const initial = editing ?? copy;
  const [filled, setFilled] = useState<{ seq: number; rows: Ingredient[] } | null>(null);
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      className="fw-form fw-groupform"
      aria-label={editing ? `Edit ${editing.name}` : 'Add a meal'}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      {copy && copyFrom ? <input type="hidden" name="copyFrom" value={copyFrom} /> : null}
      <FormGroup title="Name">
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="name"
            aria-label="Name"
            maxLength={80}
            required
            defaultValue={initial?.name ?? ''}
            autoComplete="off"
            placeholder="Tacos"
          />
        </FieldRow>
        <FieldRow>
          <input
            className="fw-input fw-input--plain"
            name="description"
            aria-label="Description (optional)"
            maxLength={300}
            defaultValue={initial?.description ?? ''}
            autoComplete="off"
            placeholder="Description (optional)"
          />
        </FieldRow>
      </FormGroup>
      <FormGroup
        title="Good for"
        foot="Offered first for these. None ticked: offered first for any."
      >
        <TickChips
          legend="Good for"
          name="mealTypes"
          choices={SLOTS.map((sl) => ({ value: sl, label: SLOT_WORDS[sl] }))}
          defaultValue={initial?.mealTypes ?? []}
        />
      </FormGroup>
      <section className="fw-group fw-groupbox">
        <h2 className="fw-group__title">
          <span>Recipe</span>
        </h2>
        <div className="fw-group__list">
          <RecipeField
            mealId={id}
            householdId={householdId}
            url={initial?.recipeUrl ?? null}
            files={editing?.recipeFiles ?? []}
            onRows={(rows) => setFilled((was) => ({ seq: (was?.seq ?? 0) + 1, rows }))}
          />
        </div>
      </section>
      {/* [MEAL-25] A copy's steps and files come from its original (D-132). */}
      {copy?.recipeSteps?.length ? (
        <input type="hidden" name="recipeSteps" value={JSON.stringify(copy.recipeSteps)} />
      ) : null}
      {copy?.recipeFiles?.length ? (
        <p className="fw-formfoot">
          {copy.recipeFiles.map((f) => f.name).join(', ')}{' '}
          {copy.recipeFiles.length === 1 ? 'is' : 'are'} copied with it when you tap <b>Add meal</b>
          .
        </p>
      ) : null}
      <section className="fw-group fw-groupbox">
        <h2 className="fw-group__title">
          <span>Ingredients</span>
        </h2>
        <div className="fw-group__list">
          <IngredientsField initial={initial?.ingredients ?? []} rows={filled} />
        </div>
      </section>
      <FormGroup label="Icon">
        <IconPicker
          variant="row"
          legend="Icon"
          selected={(initial?.icon ?? 'utensils') as IconName}
          start="kitchen"
        />
      </FormGroup>
      {state.message ? <Banner kind="notice">{state.message}</Banner> : null}
    </form>
  );
}
