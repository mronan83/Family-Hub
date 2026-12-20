import { expect, test, type Locator, type Page } from '../support/test';
import { sql as query } from '../support/db';
import { addDays, householdToday } from '../support/day';
import { pickIcon, saveOf, sheetOf, sheetRow } from '../support/forms';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [CHR-21][CHR-22][CHR-23][NFR-18] WP-96's done-when on the preview, as Alex of the spec's own
// made-up household (D-137): Maya's chip filters every section; Completed opens and Show older
// brings the rest; an item is duplicated and the copy saved; Do again on a completed one-time item
// adds a new one under its date in Scheduled, and its icon is changed and saved; on the Meal library
// a meal is edited, duplicated and archived from ⋯; on Tags a tag is edited and archived from ⋯.
//
// Its own one-time items ("Sort the shelf e2e …", Maya's, 0 points, each done today by a tick as a
// board records it), 21 of them so Completed has more than its newest 20. Everything the spec makes
// is archived or removed afterwards, and what it changes is put back.
const family = ownHousehold('chore-sections');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const RUN = Math.random().toString(36).slice(2, 6);
const DONE = Array.from(
  { length: 21 },
  (_, i) => `Sort the shelf e2e ${RUN} ${String(i + 1).padStart(2, '0')}`,
);
const AGAIN = DONE[0]!;
const COPY = 'Feed the dog (copy)';
const MEAL = family.own('0de00000-0000-4000-8000-000000071002'); // Spaghetti
const KITCHEN = family.own('0de00000-0000-4000-8000-0000000a0002');
const sql = (q: string) => query(db!, q);
const quoted = (s: string) => `'${s.replace(/'/g, "''")}'`;

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let today = '';
let mealWas = '';
const memberId = (name: string) =>
  sql(
    `select id from public.member where household_id = '${HOUSEHOLD}' and display_name = '${name}'`,
  );

// [CHR-21] Chores' rows (WP-135): each in a group, its two lines and ⋯. `rowsOf` holds every copy,
// those in a closed sheet (Completed, Archived) and the laptop's and phone's too.
const rowsOf = (page: Page) => page.locator('li.fw-chorerow');
const row = (page: Page, title: string) =>
  rowsOf(page).filter({ hasText: title }).filter({ visible: true });
/** A row's ⋯, opened: its sheet, titled with the item's name. */
async function menuOf(page: Page, title: string): Promise<Locator> {
  await page.getByRole('button', { name: `More for ${title}`, exact: true }).click();
  const menu = sheetOf(page, title);
  await expect(menu).toBeVisible();
  return menu;
}
/** [CHR-10-a] A tag's ⋯ on Tags, opened: its sheet, titled with the tag's name (WP-137). */
const tagMenuOf = menuOf;

test.beforeAll(() => {
  today = householdToday(db!);
  mealWas = sql(`select coalesce(description, '') from public.meal where id = '${MEAL}'`);
  const maya = memberId('Maya');
  // Each a one-time chore today, ticked done a minute apart, as a board records a check-off.
  for (const [i, title] of DONE.entries()) {
    const id = sql(`select public.save_chore('${HOUSEHOLD}', null,
      jsonb_build_object('title', ${quoted(title)}, 'kind', 'chore', 'points', 0, 'approval', 'none',
                         'schedule', jsonb_build_object('freq', 'once', 'on_date', '${today}')),
      array['${maya}'::uuid])`);
    sql(`insert into public.chore_completion_event (id, occurrence_id, event_type, done_by, occurred_at)
         select gen_random_uuid(), o.id, 'complete', array['${maya}'::uuid], now() - interval '${30 - i} minutes'
           from public.chore_occurrence o where o.chore_id = '${id}'`);
  }
});

test.afterAll(() => {
  // Items with history are archived, never deleted (D-46); the copy and Do again's item have none.
  sql(`delete from public.chore c where c.household_id = '${HOUSEHOLD}'
          and c.title in (${[COPY, ...DONE].map(quoted).join(', ')})
          and not exists (select from public.chore_occurrence o
                            join public.chore_completion_event e on e.occurrence_id = o.id
                           where o.chore_id = c.id);
       update public.chore set archived_at = now()
        where household_id = '${HOUSEHOLD}' and title in (${DONE.map(quoted).join(', ')});
       update public.meal set description = nullif(${quoted(mealWas)}, ''), archived_at = null
        where id = '${MEAL}';
       delete from public.meal where household_id = '${HOUSEHOLD}' and name = 'Spaghetti (copy)';
       update public.tag set name = 'Kitchen', archived_at = null where id = '${KITCHEN}';`);
});

test('[CHR-21-i][US-323] Maya’s chip filters every section; Completed opens and Show older brings the rest', async ({
  page,
}) => {
  await signIn(page, 'Alex');
  await page.goto('/admin/chores');
  const chips = page.getByRole('group', { name: 'Whose' });
  await chips.getByRole('button', { name: 'Maya' }).click();
  await expect(chips.getByRole('button', { name: 'Maya' })).toHaveAttribute('aria-pressed', 'true');
  await expect(chips.getByRole('link', { name: 'Clear' })).toBeVisible();
  // Every section, those in a closed sheet too, holds only Maya's.
  // Each row's own line, not the lines of its ⋯ sheet, which is drawn inside the row (WP-135;
  // WP-142: Duplicate's "A copy to change…" was read as a row's line).
  const lines = rowsOf(page).locator(
    "xpath=.//*[contains(concat(' ', @class, ' '), ' fw-cell__sub ')][not(ancestor::dialog[ancestor::li[contains(concat(' ', @class, ' '), ' fw-chorerow ')]])]",
  );
  await expect(lines.filter({ visible: true }).first()).toBeVisible();
  await expect(lines.first()).toBeVisible();
  for (const line of await lines.all()) await expect(line).toContainText('Maya');
  await expect(row(page, 'Take out the bins')).toHaveCount(0);

  // [CHR-23-d] Completed is a row that opens a sheet (WP-135).
  await sheetRow(page, 'Completed').click();
  const done = sheetOf(page, 'Completed');
  await expect(done).toBeVisible();
  const completed = done
    .getByRole('list', { name: 'Completed', exact: true })
    .getByRole('listitem');
  await expect(completed).toHaveCount(20);
  await expect(done.getByText(/^Showing the newest 20 of \d+\.$/)).toBeVisible();
  const total = Number(
    (await done.getByText(/^Showing the newest 20 of/).textContent())!.match(/of (\d+)/)![1],
  );
  expect(total).toBeGreaterThanOrEqual(21);
  await done.getByRole('link', { name: 'Show older' }).click();
  // Show older keeps the sheet open, with the next 20.
  await expect(completed).toHaveCount(Math.min(total, 40));
  await expect(
    page.getByRole('group', { name: 'Whose' }).getByRole('button', { name: 'Maya' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('[CHR-22-b][US-324] an item duplicated from its ⋯ and the copy saved; the original unchanged', async ({
  page,
}) => {
  await signIn(page, 'Alex');
  await page.goto('/admin/chores');
  await (
    await menuOf(page, 'Feed the dog')
  )
    .getByRole('link', { name: 'Duplicate Feed the dog' })
    .click();
  await expect(page.getByRole('heading', { name: 'New chore', level: 1 })).toBeAttached();
  await expect(page.getByRole('status')).toContainText('A copy of Feed the dog.');
  const form = page.getByRole('form', { name: 'Add an item' });
  await expect(form.getByRole('textbox', { name: 'Name' })).toHaveValue(COPY);
  await saveOf(page, 'chore-form').click();
  await expect(page.getByRole('status')).toHaveText(`Saved ${COPY}.`);
  await expect(page.getByRole('list', { name: 'Recurring', exact: true })).toContainText(COPY);
  const shape = (title: string) =>
    sql(`select c.kind || ':' || c.points || ':' || c.icon || ':' || coalesce(left(c.due_time::text, 5), '-') || ':'
                || (c.schedule ->> 'freq') || ':'
                || (select string_agg(m.display_name, '+' order by m.display_name)
                      from public.chore_assignee a join public.member m on m.id = a.member_id
                     where a.chore_id = c.id)
           from public.chore c where c.household_id = '${HOUSEHOLD}' and c.title = ${quoted(title)}
            and c.archived_at is null`);
  expect(shape(COPY)).toBe(shape('Feed the dog'));
  expect(
    sql(
      `select count(*) from public.chore where household_id = '${HOUSEHOLD}' and title = 'Feed the dog'`,
    ),
  ).toBe('1');
});

test('[CHR-23-c][US-325] Do again on a completed one-time item: a new one under its date in Scheduled, the first stays done; then its icon changed', async ({
  page,
}) => {
  await signIn(page, 'Alex');
  const inAWeek = addDays(today, 7);
  const firstWas = () =>
    sql(`select string_agg(o.status || ':' || o.done_by::text, ',') from public.chore_occurrence o
           join public.chore c on c.id = o.chore_id
          where c.household_id = '${HOUSEHOLD}' and c.title = ${quoted(AGAIN)} and c.schedule ->> 'on_date' = '${today}'`);
  const before = firstWas();
  expect(before).toMatch(/^completed:/);

  await test.step('Do again… opens the date step', async () => {
    await page.goto('/admin/chores?open=completed');
    // Completed's sheet opens from the address: its rows are tapped once it is up.
    await expect(sheetOf(page, 'Completed')).toBeVisible();
    await (await menuOf(page, AGAIN)).getByRole('link', { name: `Do again: ${AGAIN}` }).click();
  });
  const sheet = page.getByRole('dialog', { name: `Do again: ${AGAIN}` });
  await expect(sheet).toContainText('The first one stays done on');
  await sheet.getByRole('group', { name: 'When' }).getByText('In a week').click();
  await expect(sheet.getByLabel('Or a date')).toHaveValue(inAWeek);

  await test.step('Add it: the new one is in Scheduled, under its date', async () => {
    await sheet.getByRole('button', { name: 'Add it' }).click();
    await expect(page.getByRole('status')).toContainText(`Added ${AGAIN} for`);
    await expect(page.getByRole('status')).toContainText('It’s in Scheduled, under');
    const heading = (await page.getByRole('status').textContent())!.match(/under (.+)\.$/)![1]!;
    await expect(
      page
        .getByRole('list', { name: heading, exact: true })
        .getByRole('listitem')
        .filter({ hasText: AGAIN }),
    ).toHaveCount(1);
    expect(
      sql(`select count(*) from public.chore where household_id = '${HOUSEHOLD}' and title = ${quoted(AGAIN)}
            and schedule ->> 'on_date' = '${inAWeek}' and archived_at is null`),
    ).toBe('1');
    expect(firstWas()).toBe(before);
  });

  await test.step('its icon changed and saved', async () => {
    const again =
      sql(`select id from public.chore where household_id = '${HOUSEHOLD}' and title = ${quoted(AGAIN)}
                        and schedule ->> 'on_date' = '${inAWeek}'`);
    await page.goto(`/admin/chores/${again}`);
    const form = page.getByRole('form', { name: 'Edit item' });
    // [CHR-01-c] The icon is a row that opens a sheet (WP-135).
    await pickIcon(page, form, 'book');
    await saveOf(page, 'chore-form').click();
    await expect(page.getByRole('status')).toHaveText(`Saved ${AGAIN}.`);
    expect(sql(`select icon from public.chore where id = '${again}'`)).toBe('book');
  });
});

/** [NFR-13-x] A meal's ⋯ in the Meal library: its sheet, titled with its name (WP-134). */
async function mealMenu(page: Page, name: string): Promise<Locator> {
  await page.getByRole('button', { name: `More for ${name}`, exact: true }).click();
  const sheet = page.getByRole('dialog', { name, exact: true });
  await expect(sheet).toBeVisible();
  return sheet;
}
/** A meal's row in Our meals, by its name's link. */
const mealRow = (page: Page, name: string) =>
  page
    .getByRole('list', { name: 'Meals', exact: true })
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name, exact: true }) });

test('[NFR-18-z][MEAL-25-h][NFR-13-x] the Meal library from ⋯: a meal edited, duplicated and archived', async ({
  page,
}) => {
  await signIn(page, 'Alex');
  await page.goto('/admin/meals/library');
  await test.step('Edit opens its form in a sheet', async () => {
    await (await mealMenu(page, 'Spaghetti')).getByRole('link', { name: 'Edit Spaghetti' }).click();
    const edit = page.getByRole('dialog', { name: 'Edit Spaghetti', exact: true });
    const form = edit.getByRole('form', { name: 'Edit Spaghetti' });
    await form.getByLabel('Description (optional)').fill(`Edited e2e ${RUN}`);
    // [MEAL-02-a] Save on the sheet's bar sends the form (WP-135).
    await edit.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Saved Spaghetti.');
    // Saved, the page is the library again, without the edit sheet.
    await expect(page.getByRole('dialog', { name: 'Edit Spaghetti', exact: true })).toHaveCount(0);
    await expect(mealRow(page, 'Spaghetti')).toContainText(`Edited e2e ${RUN}`);
  });
  const addSheet = page.getByRole('dialog', { name: 'Add a meal', exact: true });
  await test.step('Duplicate opens Add a meal filled in, "(copy)"', async () => {
    await (
      await mealMenu(page, 'Spaghetti')
    )
      .getByRole('link', { name: 'Duplicate Spaghetti' })
      .click();
    await expect(addSheet).toBeVisible();
    const add = addSheet.getByRole('form', { name: 'Add a meal' });
    await expect(add.getByRole('textbox', { name: 'Name' })).toHaveValue('Spaghetti (copy)');
    await addSheet.getByRole('button', { name: 'Add meal' }).click();
    await expect(page.getByRole('status')).toHaveText('Saved Spaghetti (copy).');
    // Add a meal stays open over the page after its save: closed before the page is tapped.
    await addSheet.getByRole('button', { name: 'Cancel' }).click();
    await expect(addSheet).toBeHidden();
    expect(
      sql(`select array_to_string(meal_types, ',') from public.meal where household_id = '${HOUSEHOLD}'
            and name = 'Spaghetti (copy)'`),
    ).toBe(sql(`select array_to_string(meal_types, ',') from public.meal where id = '${MEAL}'`));
    // [MEAL-25-h] Copy all (the owner's answer): the same ingredients and recipe.
    expect(
      sql(`select (c.ingredients = o.ingredients and c.recipe_steps = o.recipe_steps
                   and c.recipe_url is not distinct from o.recipe_url)::text
             from public.meal c, public.meal o
            where c.household_id = '${HOUSEHOLD}' and c.name = 'Spaghetti (copy)' and o.id = '${MEAL}'`),
    ).toBe('true');
  });
  await test.step('Archive takes it to Archived', async () => {
    await (
      await mealMenu(page, 'Spaghetti (copy)')
    )
      .getByRole('button', { name: 'Archive Spaghetti (copy)' })
      .click();
    await expect(page.getByRole('status')).toHaveText('Archived. Plans that used it keep it.');
    // [NFR-13-x] Archived comes back open, a sheet, after an archive.
    await expect(
      page.getByRole('dialog', { name: 'Archived', exact: true }).getByRole('list', {
        name: 'Archived meals',
      }),
    ).toContainText('Spaghetti (copy)');
  });
});

test('[NFR-18-z] Tags from ⋯: a tag edited and archived', async ({ page }) => {
  await signIn(page, 'Alex');
  await page.goto('/admin/tags');
  // [CHR-10-a] ⋯'s Edit opens Edit as a sheet, Save on its bar; the tag comes back with it open
  // (WP-137), so it is closed before the tag's ⋯ is tapped again.
  await (await tagMenuOf(page, 'Kitchen')).getByRole('button', { name: 'Edit Kitchen' }).click();
  const edit = sheetOf(page, 'Edit Kitchen');
  await expect(edit).toBeVisible();
  const form = edit.getByRole('form', { name: 'Edit Kitchen' });
  await form.getByRole('textbox', { name: 'Name', exact: true }).fill(`Kitchen ${RUN}`);
  await edit.getByRole('button', { name: 'Save Kitchen', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText(`Saved Kitchen ${RUN}.`);
  const saved = sheetOf(page, `Edit Kitchen ${RUN}`);
  await expect(saved).toBeVisible();
  await saved.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(saved).toBeHidden();
  // Archive is a red row in ⋯ that asks first; Archived comes back open as a sheet.
  await (
    await tagMenuOf(page, `Kitchen ${RUN}`)
  )
    .locator('li.fw-cell--danger')
    .getByRole('button', { name: `Archive Kitchen ${RUN}`, exact: true })
    .click();
  const ask = sheetOf(page, `Archive Kitchen ${RUN}?`);
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: `Archive Kitchen ${RUN}`, exact: true }).click();
  await expect(
    sheetOf(page, 'Archived').getByRole('list', { name: 'Archived tags' }),
  ).toContainText(`Kitchen ${RUN}`);
  expect(sql(`select archived_at is not null from public.tag where id = '${KITCHEN}'`)).toBe('t');
});
