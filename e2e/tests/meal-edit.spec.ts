import { expect, test, type Page } from '../support/test';
import { sql as query } from '../support/db';
import { addDays, householdToday, householdWeekStart, weekStartOf } from '../support/day';
import { mealDay, unfold } from '../support/fold';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [MEAL-15][US-701] Edit on a planned meal (WP-76, D-111), as Alex of the demo family, on the preview.
// The done-when: Alex taps ⋯ on a planned dinner, finds its form filled in on its sheet (WP-134,
// D-166), changes the meal, the people and the note, saves with the sheet's Save, sees the change on
// the plan, and opens ⋯ again to find the saved values. Its own week (five weeks ahead, clear of meals.spec.ts's two and three), its own
// meal and two dinners, made in SQL and removed afterwards.
const family = ownHousehold('meal-edit');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const MEAL = 'Tacos e2e-edit';
const SOUP = 'e2e7e000-0000-4000-8000-000000000001';
const PASTA = 'e2e7e000-0000-4000-8000-000000000002';
const sql = (q: string) => query(db!, q);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
/** The household week five weeks from this one, and its Wednesday, read once (D-110). */
let week: string;
let day: string;

const clear = () =>
  sql(`delete from public.meal_plan_entry where household_id = '${HOUSEHOLD}' and id in ('${SOUP}', '${PASTA}');
       delete from public.meal where household_id = '${HOUSEHOLD}' and name = '${MEAL}'`);

/** The dinner as it reads: "1 Soup e2e-edit; 2 Tacos e2e-edit (Alex, Sam) Edited", by order. */
const dinners = () =>
  sql(`select string_agg(e.sort_order || ' ' || coalesce(m.name, e.free_text)
                         || coalesce(' (' || (select string_agg(p.display_name, ', ' order by p.display_name)
                                                from public.meal_plan_entry_member x
                                                join public.member p on p.id = x.member_id
                                               where x.entry_id = e.id) || ')', '')
                         || coalesce(' ' || e.notes, ''), '; ' order by e.sort_order)
         from public.meal_plan_entry e left join public.meal m on m.id = e.meal_id
        where e.id in ('${SOUP}', '${PASTA}')`);

test.beforeAll(async ({ browser }) => {
  week = weekStartOf(addDays(householdToday(db!), 35), householdWeekStart(db!));
  day = addDays(week, 3);
  clear();
  sql(`insert into public.meal (household_id, name, meal_types) values ('${HOUSEHOLD}', '${MEAL}', '{dinner}');
       insert into public.meal_plan_entry (id, household_id, plan_date, slot, sort_order, free_text, notes) values
         ('${SOUP}', '${HOUSEHOLD}', '${day}', 'dinner', 1, 'Soup e2e-edit', null),
         ('${PASTA}', '${HOUSEHOLD}', '${day}', 'dinner', 2, 'Pasta e2e-edit', 'Mild');
       insert into public.meal_plan_entry_member (household_id, entry_id, member_id)
       select '${HOUSEHOLD}', '${PASTA}', id from public.member where household_id = '${HOUSEHOLD}' and display_name = 'Maya'`);
  admin = await browser.newPage();
  await signIn(admin);
});

test.afterAll(async () => {
  if (week) clear();
  await admin?.close();
});

test('[MEAL-15][US-701][NFR-14-f][NFR-13-u] done-when: Alex edits a planned dinner in its ⋯ sheet, and ⋯ again shows what was saved', async () => {
  // [D-110] Three page loads and one save (a save is 3 to 8 s on a preview, as meals.spec.ts
  // measures), about 20 s at worst: three times that.
  test.setTimeout(60_000);
  const slot = admin.locator(`[id="${day}-dinner"]`);
  // [NFR-13-u] The second dinner's ⋯ opens its sheet, titled with its name, holding its form. The
  // sheet stays open across the save (the save's redirect is a client-side navigation, and the entry
  // stays), so it is closed with Cancel before the plan is read.
  const sheet = (name: string) => admin.getByRole('dialog', { name: new RegExp(`^${name} · `) });
  const form = sheet('Pasta e2e-edit').getByRole('form', { name: 'Edit Pasta e2e-edit' });

  await test.step('⋯ on the second dinner opens its sheet with the form filled in', async () => {
    await admin.goto(`/admin/meals?week=${week}`);
    // [MEAL-14] A day of another week is closed at first; after the save it comes back open.
    await unfold(mealDay(admin, day));
    await slot.getByRole('button', { name: /^Change Pasta e2e-edit, / }).click();
    await expect(form.getByRole('textbox', { name: 'Something else' })).toHaveValue(
      'Pasta e2e-edit',
    );
    await expect(form.getByRole('combobox', { name: 'Day' })).toHaveValue(day);
    await expect(form.getByRole('combobox', { name: 'Meal' })).toHaveValue('dinner');
    await expect(form.getByRole('checkbox', { name: 'Maya', exact: true })).toBeChecked();
    await expect(form.getByRole('checkbox', { name: 'Everyone', exact: true })).not.toBeChecked();
    await expect(form.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('Mild');
  });

  await test.step('the meal, the people and the note changed, and saved in place', async () => {
    await form.getByRole('radio', { name: 'From the library' }).check();
    await form.getByRole('combobox', { name: 'From the library' }).selectOption({ label: MEAL });
    const who = form.getByRole('group', { name: 'For' });
    await who.getByRole('checkbox', { name: 'Maya', exact: true }).uncheck();
    await who.getByRole('checkbox', { name: 'Alex', exact: true }).check();
    await who.getByRole('checkbox', { name: 'Sam', exact: true }).check();
    await form.getByRole('textbox', { name: 'Note (optional)' }).fill('Edited');
    // The sheet's bar's Save sends the form.
    await sheet('Pasta e2e-edit').getByRole('button', { name: 'Save', exact: true }).click();
    await expect(admin.getByRole('status')).toHaveText('Saved.');
    // The sheet now carries the saved name; the old one's form is gone.
    await expect(form).toHaveCount(0);
    await sheet(MEAL).getByRole('button', { name: 'Cancel' }).click();
    await expect(sheet(MEAL)).toBeHidden();
    await expect(slot.getByRole('listitem').nth(1)).toContainText(`${MEAL}AlexSam`);
    await expect(slot.getByRole('listitem').nth(1)).toContainText('Edited');
    // The same entry (its id), in its place after the soup.
    expect(dinners()).toBe(`1 Soup e2e-edit; 2 ${MEAL} (Alex, Sam) Edited`);
  });

  await test.step('⋯ again shows the saved values', async () => {
    await expect(mealDay(admin, day)).toHaveAttribute('open', '');
    await slot.getByRole('button', { name: new RegExp(`^Change ${MEAL}, `) }).click();
    const again = sheet(MEAL).getByRole('form', { name: `Edit ${MEAL}` });
    await expect(again.getByRole('radio', { name: 'From the library' })).toBeChecked();
    await expect(
      again.getByRole('combobox', { name: 'From the library' }).locator('option:checked'),
    ).toHaveText(MEAL);
    await expect(again.getByRole('checkbox', { name: 'Alex', exact: true })).toBeChecked();
    await expect(again.getByRole('checkbox', { name: 'Sam', exact: true })).toBeChecked();
    await expect(again.getByRole('checkbox', { name: 'Maya', exact: true })).not.toBeChecked();
    await expect(again.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('Edited');
  });
});
