import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, sheetsSettled } from './test';

// [MEAL-01][MEAL-02][MEAL-03][MEAL-08] Meals for a parent (WP-25) on /dev/meals: a made-up family, no
// database. The week (each day's four meals, entries in order, for everyone or one person), an
// entry's ⋯, "Add to the plan" (the library's meals for the chosen meal first, or something
// written in), copying last week, the library, and the layout on a phone and a laptop in Day and
// Evening. The same pages run signed in against the database in e2e/tests/meals.spec.ts.
// [MEAL-14][NFR-13-u][D-166] The week is one grouped list (WP-134): each day a row with its meals on
// one line and "N of 4" or a check; today's day open when the page loads, marked Today; a day's
// + opens Add to the plan with the day filled in. [NFR-13-v] Plan's Add a meal and Copy last week
// are rows that open their sheets. Taps wait for React to take the page over (D-110).

// Entries of /dev/meals's week, by their ids there.
const TACOS = 'f2e10000-0000-4000-8000-000000000003';
const CHICKEN_SOUP = 'f2e10000-0000-4000-8000-000000000009';
const FISH_FINGERS = 'f2e10000-0000-4000-8000-000000000010';
const WED = '2026-10-14';

/** Opens a page and waits for React to take it over (D-110). */
async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}
const week = (page: Page) => page.getByRole('list', { name: 'Week of Sun, Oct 11' });
const day = (page: Page, date: string) => page.locator(`.fw-meal-day[data-date="${date}"]`);
const summary = (page: Page, date: string) => day(page, date).locator(':scope > details > summary');
const sheet = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });

/** Waits until nothing is moving: a sheet that is opening or closing has settled (WP-134). */
async function settled(page: Page) {
  await sheetsSettled(page);
}
async function contrastOk(page: Page) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}
async function fits(page: Page, width: number) {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-btn, main a.fw-pagebar__btn, main summary, main select, main input:not([type=hidden]):not(.fw-visually-hidden)',
      ),
    ]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return (
          r.height > 0 &&
          r.height < 44 &&
          (b as HTMLInputElement).type !== 'radio' &&
          (b as HTMLInputElement).type !== 'checkbox'
        );
      })
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

for (const [device, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['laptop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`on a ${device}`, () => {
    test.use({ viewport });
    for (const theme of ['day', 'evening'] as const) {
      test(`[MEAL-01][NFR-11][NFR-16-y] the week, an entry’s ⋯ and the library fit a ${device} in ${theme}: no sideways scroll, 44 px targets, AA contrast`, async ({
        page,
      }) => {
        await open(page, `/dev/meals?theme=${theme}`);
        await fits(page, viewport.width);
        await contrastOk(page);
        // [NFR-13-u] An entry's ⋯ opens its sheet.
        await page.getByRole('button', { name: 'Change Apple slices, Wed, Oct 14 snack' }).click();
        await expect(sheet(page, 'Apple slices · Wed, Oct 14, snack')).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
        // [MEAL-15] An entry opened for editing, in its sheet (WP-76, WP-134).
        await open(page, `/dev/meals?theme=${theme}&edit=${FISH_FINGERS}`);
        const edit = page.getByRole('form', { name: 'Edit Fish fingers' });
        await expect(edit).toBeVisible();
        await settled(page);
        // The form isn't squeezed: the sheet gives it its width.
        expect((await edit.boundingBox())!.width).toBeGreaterThan(
          Math.min(400, viewport.width * 0.7),
        );
        // [NFR-13-u] A long title wraps between Cancel and Save, each kept on one line.
        for (const side of ['.fw-bsheet__cancel', '.fw-bsheet__action']) {
          const box = (await page.locator(`dialog[open] ${side}`).boundingBox())!;
          expect(box.height, side).toBeLessThan(64);
        }
        await fits(page, viewport.width);
        await contrastOk(page);
        await open(page, `/dev/meals?page=library&theme=${theme}`);
        await fits(page, viewport.width);
        await contrastOk(page);
      });
    }
  });
}

test('[MEAL-01][MEAL-08][US-701][NFR-13-u] the week: seven days of four meals, each in order, for everyone or one person', async ({
  page,
}) => {
  await open(page, '/dev/meals');
  await expect(page.getByRole('heading', { level: 1, name: 'Meals' })).toBeVisible();
  await expect(page.getByText('This week · 14 of 28 set')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Week of Sun, Oct 11' })).toBeVisible();
  const days = week(page).locator(':scope > li');
  await expect(days).toHaveCount(7);
  // [NFR-13-u] Each day a row: its weekday, date (and Today), its meals on one line, then N of 4.
  expect(
    await days
      .locator(':scope > details > summary')
      .evaluateAll((s) => s.map((x) => x.getAttribute('aria-label'))),
  ).toEqual([
    'Sunday, Oct 11, 1 of 4 set',
    'Monday, Oct 12, 2 of 4 set',
    'Tuesday, Oct 13, 2 of 4 set',
    'Wednesday, Oct 14, today, 3 of 4 set',
    'Thursday, Oct 15, 1 of 4 set',
    'Friday, Oct 16, 1 of 4 set',
    'Saturday, Oct 17, all set',
  ]);
  await expect(days.locator(':scope > details > summary .fw-cell__title')).toHaveText([
    'Sunday Oct 11',
    'Monday Oct 12',
    'Tuesday Oct 13',
    'Wednesday Oct 14Today',
    'Thursday Oct 15',
    'Friday Oct 16',
    'Saturday Oct 17',
  ]);
  await expect(days.locator(':scope > details > summary .fw-cell__sub')).toHaveText([
    'Fish pie',
    'Porridge · Tacos',
    'Leftover tacos · Spaghetti',
    'Porridge · Apple slices, Crackers · Chicken soup, Fish fingers',
    'Out for Grandma’s birthday',
    'Pizza and a movie',
    'Pancakes · Apple slices · Picnic in the park · Fish pie',
  ]);
  await expect(days.locator(':scope > details > summary .fw-cell__end')).toHaveText([
    '1 of 4',
    '2 of 4',
    '2 of 4',
    '3 of 4',
    '1 of 4',
    '1 of 4',
    '',
  ]);
  // [MEAL-14] Every meal of Saturday set: a check instead of the count.
  await expect(day(page, '2026-10-17').getByRole('img', { name: 'All set' })).toBeVisible();
  // [NFR-13-u][D-166 (7)] Today's day is open when the page loads, and only it.
  await expect(week(page).locator(':scope > li > details[open]')).toHaveCount(1);
  await expect(day(page, WED).locator(':scope > details')).toHaveAttribute('open', '');
  // [NFR-13-u] An empty meal says so, and lunch points at School lunch beside it on a laptop.
  const emptyLunch = page.getByRole('group', { name: 'Wed, Oct 14 lunch' });
  await expect(emptyLunch).toContainText('Nothing planned.');
  await expect(emptyLunch.getByText('School lunch is beside.')).toBeVisible();
  await expect(emptyLunch.getByText('School lunch is below.')).toBeHidden();
  for (const d of ['2026-10-12', '2026-10-13']) await summary(page, d).click();
  const snack = page.getByRole('group', { name: 'Wed, Oct 14 snack' });
  await expect(snack.getByRole('listitem')).toHaveCount(2);
  await expect(snack.getByRole('listitem').first()).toContainText('Apple slicesMaya');
  await expect(snack.getByRole('listitem').nth(1)).toContainText('Crackers');
  await expect(page.getByRole('group', { name: 'Mon, Oct 12 dinner' })).toContainText(
    'TacosMake extra for lunch',
  );
  await expect(page.getByRole('group', { name: 'Tue, Oct 13 lunch' })).toContainText(
    'Leftover tacosLeo',
  );
  // [MEAL-10] A meal for two of the family names both.
  await expect(
    page.getByRole('group', { name: 'Wed, Oct 14 dinner' }).getByRole('listitem').last(),
  ).toContainText('Fish fingersMayaLeo');
  // [NFR-13-u] Each meal of each day can be added to, by its +.
  await expect(page.locator('.fw-meal-slot a[aria-label^="Add to "]')).toHaveCount(28);
  await summary(page, '2026-10-15').click();
  await expect(page.getByRole('link', { name: 'Add to Thu, Oct 15 breakfast' })).toHaveAttribute(
    'href',
    '/admin/meals?week=2026-10-11&day=2026-10-15&slot=breakfast',
  );
  // [NFR-13-u] ‹ and › for the weeks; This week only away from this week.
  await expect(page.getByRole('link', { name: 'Last week' })).toHaveAttribute(
    'href',
    '/admin/meals?week=2026-10-04',
  );
  await expect(page.getByRole('link', { name: 'Next week' })).toHaveAttribute(
    'href',
    '/admin/meals?week=2026-10-18',
  );
  await expect(page.getByRole('link', { name: 'This week' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Meal library' })).toHaveAttribute(
    'href',
    '/admin/meals/library',
  );
});

test('[MEAL-08][MEAL-15][NFR-13-u] an entry’s ⋯: a sheet with its form, Save on the bar, then earlier and later as its place allows, and Remove', async ({
  page,
}) => {
  await open(page, '/dev/meals');
  const snack = page.getByRole('group', { name: 'Wed, Oct 14 snack' });
  await snack.getByRole('button', { name: 'Change Apple slices, Wed, Oct 14 snack' }).click();
  let s = sheet(page, 'Apple slices · Wed, Oct 14, snack');
  await expect(s.getByRole('form', { name: 'Edit Apple slices' })).toBeVisible();
  await expect(s.getByRole('button', { name: 'Move Apple slices later' })).toBeVisible();
  await expect(s.getByRole('button', { name: 'Move Apple slices earlier' })).toHaveCount(0);
  await expect(
    s.getByRole('button', { name: 'Remove Apple slices from Wed, Oct 14 snack' }),
  ).toBeVisible();
  await s.getByRole('button', { name: 'Cancel' }).click();
  await expect(s).toBeHidden();
  await snack.getByRole('button', { name: 'Change Crackers, Wed, Oct 14 snack' }).click();
  s = sheet(page, 'Crackers · Wed, Oct 14, snack');
  await expect(s.getByRole('button', { name: 'Move Crackers earlier' })).toBeVisible();
  await expect(s.getByRole('button', { name: 'Move Crackers later' })).toHaveCount(0);
  await s.getByRole('button', { name: 'Cancel' }).click();
  await expect(s).toBeHidden();
  // [MEAL-15] Each entry's sheet holds its form, sent by the bar's Save, then More (WP-76, WP-134).
  const dinner = page.getByRole('group', { name: 'Wed, Oct 14 dinner' });
  await dinner.getByRole('button', { name: 'Change Chicken soup, Wed, Oct 14 dinner' }).click();
  s = sheet(page, 'Chicken soup · Wed, Oct 14, dinner');
  const form = s.getByRole('form', { name: 'Edit Chicken soup' });
  await expect(form).toBeVisible();
  await expect(form.locator('input[name=id]')).toHaveValue(CHICKEN_SOUP);
  await expect(form).toHaveAttribute('id', `entry-${CHICKEN_SOUP}-form`);
  // Its own Save changes gives way to the bar's Save.
  await expect(form.getByRole('button', { name: 'Save changes' })).toBeHidden();
  await expect(s.getByRole('button', { name: 'Save', exact: true })).toHaveAttribute(
    'form',
    `entry-${CHICKEN_SOUP}-form`,
  );
  await expect(s.getByRole('region', { name: 'More' }).getByRole('button')).toHaveText([
    'Move later',
    'Remove from Wed, Oct 14 dinner',
  ]);
  await s.getByRole('button', { name: 'Cancel' }).click();
  await expect(s).toBeHidden();
  // A meal alone in its slot has only Remove.
  await summary(page, '2026-10-11').click();
  const sunday = page.getByRole('group', { name: 'Sun, Oct 11 dinner' });
  await sunday.getByRole('button', { name: 'Change Fish pie, Sun, Oct 11 dinner' }).click();
  s = sheet(page, 'Fish pie · Sun, Oct 11, dinner');
  await expect(s.getByRole('region', { name: 'More' }).getByRole('button')).toHaveText([
    'Remove from Sun, Oct 11 dinner',
  ]);
  await s.getByRole('button', { name: 'Cancel' }).click();
  await expect(s).toBeHidden();
  // Closed, no entry's form is drawn.
  await expect(page.getByRole('form', { name: /^Edit / })).toHaveCount(0);
});

test('[MEAL-15][US-701][NFR-13-u] Edit opens the entry’s form filled with what was saved: written in, for two', async ({
  page,
}) => {
  await open(page, `/dev/meals?edit=${FISH_FINGERS}`);
  const s = sheet(page, 'Fish fingers · Wed, Oct 14, dinner');
  await expect(s).toBeVisible();
  const form = s.getByRole('form', { name: 'Edit Fish fingers' });
  await expect(form.getByRole('combobox', { name: 'Day' })).toHaveValue('2026-10-14');
  await expect(form.getByRole('combobox', { name: 'Meal' })).toHaveValue('dinner');
  await expect(form.getByRole('radio', { name: 'Something else' })).toBeChecked();
  await expect(form.getByRole('textbox', { name: 'Something else' })).toHaveValue('Fish fingers');
  const who = form.getByRole('group', { name: 'For' });
  await expect(who.getByRole('checkbox', { checked: true })).toHaveCount(2);
  await expect(who.getByRole('checkbox', { name: 'Maya' })).toBeChecked();
  await expect(who.getByRole('checkbox', { name: 'Leo' })).toBeChecked();
  await expect(who).toContainText('For Maya and Leo.');
  await expect(form.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('');
  await expect(form.locator('input[name=id]')).toHaveValue(FISH_FINGERS);
  // Save on the bar sends the form; the form's own Save changes, hidden under it, is ready once
  // the page is hydrated; Cancel closes the sheet.
  const save = s.getByRole('button', { name: 'Save', exact: true });
  await expect(save).toBeEnabled();
  await expect(save).toHaveAttribute('form', `entry-${FISH_FINGERS}-form`);
  const own = form.locator('button[type=submit]', { hasText: 'Save changes' });
  await expect(own).toBeHidden();
  await expect(own).toBeEnabled();
  await expect(s.getByRole('button', { name: 'Cancel' })).toBeVisible();
  // [MEAL-14] The entry's day opened by itself; Plan's Add to the plan is still there, closed and
  // empty.
  await expect(day(page, WED).locator(':scope > details')).toHaveAttribute('open', '');
  await expect(sheet(page, 'Add to the plan')).toBeHidden();
  await expect(page.locator('#add input[name=member][value=everyone]')).toBeChecked();
});

test('[MEAL-15][US-701] Edit opens the entry’s form filled with what was saved: a library meal for everyone, with a note', async ({
  page,
}) => {
  await open(page, `/dev/meals?edit=${TACOS}`);
  const form = sheet(page, 'Tacos · Mon, Oct 12, dinner').getByRole('form', { name: 'Edit Tacos' });
  await expect(form.getByRole('combobox', { name: 'Day' })).toHaveValue('2026-10-12');
  await expect(form.getByRole('combobox', { name: 'Meal' })).toHaveValue('dinner');
  await expect(form.getByRole('radio', { name: 'From the library' })).toBeChecked();
  await expect(form.getByRole('combobox', { name: 'From the library' })).toHaveValue(
    'f2d00000-0000-4000-8000-000000000001',
  );
  await expect(form.getByRole('checkbox', { name: 'Everyone' })).toBeChecked();
  await expect(form.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue(
    'Make extra for lunch',
  );
});

test('[MEAL-01][MEAL-02][NFR-13-v] Add to the plan: the library’s meals for the meal chosen first, or something written in', async ({
  page,
}) => {
  await open(page, '/dev/meals?add=1');
  const s = sheet(page, 'Add to the plan');
  const form = s.getByRole('form', { name: 'Add to the plan' });
  await expect(form.getByRole('combobox', { name: 'Day' })).toHaveValue('2026-10-14');
  await expect(form.getByRole('combobox', { name: 'Meal' })).toHaveValue('snack');
  // [NFR-13-v] The bar's Add sends the form.
  await expect(s.getByRole('button', { name: 'Add', exact: true })).toHaveAttribute(
    'form',
    'entry-new',
  );
  await expect(form).toHaveAttribute('id', 'entry-new');
  const library = form.getByRole('combobox', { name: 'From the library' });
  await expect(library.locator('option').first()).toHaveText('Apple slices');
  await form.getByRole('combobox', { name: 'Meal' }).selectOption('dinner');
  await expect(library.locator('option')).toHaveText([
    'Chicken soup',
    'Fish pie',
    'Spaghetti',
    'Tacos',
    'Apple slices',
    'Pancakes',
    'Porridge',
  ]);
  await form.getByRole('radio', { name: 'Something else' }).check();
  await expect(form.getByRole('textbox', { name: 'Something else' })).toBeVisible();
  await expect(form.getByRole('combobox', { name: 'From the library' })).toHaveCount(0);
  await expect(form.getByRole('group', { name: 'For' }).getByRole('checkbox')).toHaveCount(4);
  await expect(form.getByRole('checkbox', { name: 'Everyone' })).toBeChecked();
});

test('[MEAL-10][US-708] Add to the plan: Everyone, or a tick per person; every one ticked is Everyone', async ({
  page,
}) => {
  await open(page, '/dev/meals?add=1');
  const who = sheet(page, 'Add to the plan')
    .getByRole('form', { name: 'Add to the plan' })
    .getByRole('group', { name: 'For' });
  const everyone = who.getByRole('checkbox', { name: 'Everyone' });
  await expect(everyone).toBeVisible();
  const names = await who.locator('label').allInnerTexts();
  expect(names[0]).toBe('Everyone');
  const [first, second] = names.slice(1);
  await expect(who).toContainText('For everyone.');
  await who.getByRole('checkbox', { name: first! }).check();
  await expect(everyone).not.toBeChecked();
  await who.getByRole('checkbox', { name: second! }).check();
  await expect(who).toContainText(`For ${first} and ${second}.`);
  // Ticking Everyone clears the people.
  await everyone.check();
  await expect(who.getByRole('checkbox', { checked: true })).toHaveCount(1);
  await expect(everyone).toBeChecked();
  // Ticking every person is Everyone.
  // (The last tick turns the people back into Everyone, so it is a click, not a check.)
  for (const name of names.slice(1)) await who.getByRole('checkbox', { name }).click();
  await expect(everyone).toBeChecked();
  await expect(who.getByRole('checkbox', { checked: true })).toHaveCount(1);
  // Unticking the last person ticked is Everyone again.
  await who.getByRole('checkbox', { name: first! }).check();
  await who.getByRole('checkbox', { name: first! }).click();
  await expect(everyone).toBeChecked();
});

test('[MEAL-03][US-702][NFR-13-v] copy last week: a row that opens its sheet; keep or replace what this week already has', async ({
  page,
}) => {
  await open(page, '/dev/meals');
  await page
    .getByRole('region', { name: 'Plan' })
    .getByRole('button', { name: /^Copy last week/ })
    .click();
  const s = sheet(page, 'Copy last week');
  const copy = s.getByRole('form', { name: 'Copy last week' });
  await expect(copy.getByRole('radio', { name: 'Keep it' })).toBeChecked();
  await expect(copy.getByRole('radio', { name: 'Replace it with last week’s' })).not.toBeChecked();
  // The bar's Copy sends the form.
  await expect(s.getByRole('button', { name: 'Copy', exact: true })).toHaveAttribute(
    'form',
    'copy-week',
  );
  await expect(copy).toHaveAttribute('id', 'copy-week');
});

for (const width of [390, 1280]) {
  for (const theme of ['day', 'evening'] as const) {
    test(`[MEAL-14][NFR-11][NFR-13-u][NFR-16-y] the days at ${width} px, ${theme}: today open at first, the others a line of their meals; marked Today either way, nothing sideways, 44 px targets, AA contrast`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, `/dev/meals?theme=${theme}`);
      await expect(week(page).locator(':scope > li > details')).toHaveCount(7);
      await expect(week(page).locator(':scope > li > details[open]')).toHaveCount(1);
      // Closed, a day shows its weekday, date, its meals' line and X of 4; nothing of its meals.
      await expect(summary(page, '2026-10-12')).toHaveText(/^Monday Oct 12Porridge · Tacos2 of 4$/);
      await expect(page.getByRole('group', { name: 'Mon, Oct 12 dinner' })).toBeHidden();
      const today = day(page, WED);
      await expect(today).toHaveAttribute('data-today', 'true');
      await expect(today.locator(':scope > details')).toHaveAttribute('open', '');
      // [D-166 (7)] Today is marked by its Today tag, open or closed.
      const tag = summary(page, WED).locator('.fw-meal-day__today');
      // Open at first: its meals, each with + and ⋯ on each entry.
      const dinner = page.getByRole('group', { name: 'Wed, Oct 14 dinner' });
      await expect(dinner).toContainText('Chicken soup');
      await expect(dinner.getByRole('link', { name: 'Add to Wed, Oct 14 dinner' })).toBeVisible();
      await expect(
        dinner.getByRole('button', { name: 'Change Chicken soup, Wed, Oct 14 dinner' }),
      ).toBeVisible();
      await expect(tag).toHaveText('Today');
      await expect(tag).toBeVisible();
      await fits(page, width);
      await contrastOk(page);
      await summary(page, WED).click();
      await expect(today.locator(':scope > details')).not.toHaveAttribute('open');
      await expect(dinner).toBeHidden();
      await expect(tag).toBeVisible();
      await fits(page, width);
      await contrastOk(page);
    });

    test(`[MEAL-14][MEAL-04][NFR-13-v][NFR-16-y] Plan’s Add a meal and Copy last week, and the usual week, at ${width} px, ${theme}: rows that open their sheets`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, `/dev/meals?theme=${theme}`);
      const plan = page.getByRole('region', { name: 'Plan' });
      // In order: the title, the week, Plan, then School lunch.
      const order = await page
        .locator('main h1, main section > h2')
        .evaluateAll((s) =>
          s
            .filter((x) => !x.closest('dialog'))
            .map((x) => x.querySelector('span')?.textContent ?? x.textContent),
        );
      expect(order).toEqual(['Meals', 'Week of Sun, Oct 11', 'Plan', 'School lunch']);
      // Rows: Add a meal and Copy last week, each its title and line; no sheet open.
      await expect(plan.getByRole('button')).toHaveText([
        'Add a mealFrom the library or anything you write in',
        'Copy last weekEverything planned for last week, on the same days',
      ]);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('form', { name: 'Add to the plan' })).toBeHidden();
      await expect(page.getByRole('form', { name: 'Copy last week' })).toBeHidden();
      // The usual week: a row with the child's line.
      const usual = page.getByRole('region', { name: 'School lunch' }).getByRole('button', {
        name: /^Usual week/,
      });
      await expect(usual).toHaveText(/^Usual week\w+: Mon (Buy|Bring) · Tue/);
      await expect(page.getByRole('form', { name: /’s usual lunches$/ })).toBeHidden();
      await fits(page, width);
      await contrastOk(page);
      // Each opens its sheet on a tap; Cancel or Close shuts it.
      await plan.getByRole('button', { name: /^Add a meal/ }).click();
      const add = sheet(page, 'Add to the plan');
      await expect(add.getByRole('form', { name: 'Add to the plan' })).toBeVisible();
      await fits(page, width);
      await contrastOk(page);
      await add.getByRole('button', { name: 'Close' }).click();
      await expect(add).toBeHidden();
      await plan.getByRole('button', { name: /^Copy last week/ }).click();
      const copy = sheet(page, 'Copy last week');
      await expect(copy.getByRole('form', { name: 'Copy last week' })).toBeVisible();
      await fits(page, width);
      await contrastOk(page);
      await copy.getByRole('button', { name: 'Close' }).click();
      await expect(copy).toBeHidden();
      await usual.click();
      await expect(page.getByRole('form', { name: /’s usual lunches$/ })).toBeVisible();
      await fits(page, width);
      await contrastOk(page);
      // [NFR-13-v] The + above the title opens Add to the plan too.
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page
        .getByRole('navigation', { name: 'Weeks' })
        .getByRole('button', { name: 'Add a meal' })
        .click();
      await expect(add.getByRole('form', { name: 'Add to the plan' })).toBeVisible();
    });
  }
}

test('[MEAL-14][US-711][NFR-13-u] + on a day’s meal opens Add to the plan with that day and meal filled in', async ({
  page,
}) => {
  await open(page, '/dev/meals');
  await summary(page, '2026-10-15').click();
  const link = page.getByRole('link', { name: 'Add to Thu, Oct 15 lunch' });
  await expect(link).toHaveAttribute(
    'href',
    '/admin/meals?week=2026-10-11&day=2026-10-15&slot=lunch',
  );
  // /dev/meals stands in for /admin/meals with the same day and meal (?add=1 is Wednesday's snack).
  await open(page, '/dev/meals?add=1');
  const form = sheet(page, 'Add to the plan').getByRole('form', { name: 'Add to the plan' });
  await expect(form.getByRole('combobox', { name: 'Day' })).toHaveValue(WED);
  await expect(form.getByRole('combobox', { name: 'Meal' })).toHaveValue('snack');
  // The days stay as they were: today's open, the others closed.
  await expect(week(page).locator(':scope > li > details[open]')).toHaveCount(1);
  await expect(day(page, WED).locator(':scope > details')).toHaveAttribute('open', '');
});

test('[MEAL-14][NFR-13-u] a day opened by the page: the one just added to or changed, instead of today', async ({
  page,
}) => {
  await open(page, `/dev/meals?open=2026-10-13`);
  await expect(week(page).locator(':scope > li > details[open]')).toHaveCount(1);
  await expect(day(page, '2026-10-13').locator(':scope > details')).toHaveAttribute('open', '');
  await expect(page.getByRole('group', { name: 'Tue, Oct 13 lunch' })).toContainText(
    'Leftover tacos',
  );
  // A day that isn't this week's opens nothing of its own: today stays open.
  await open(page, `/dev/meals?open=2026-11-13`);
  await expect(week(page).locator(':scope > li > details[open]')).toHaveCount(1);
  await expect(day(page, WED).locator(':scope > details')).toHaveAttribute('open', '');
});

test('[MEAL-02][NFR-13-x] the library: each meal, what it’s good for and its recipe, ⋯ with Edit, Duplicate and Archive; archived ones aside', async ({
  page,
}) => {
  await open(page, '/dev/meals?page=library');
  await expect(page.getByRole('heading', { level: 1, name: 'Meal library' })).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Meal library' })
      .getByRole('link', { name: 'Meals', exact: true }),
  ).toHaveAttribute('href', '/admin/meals');
  // [NFR-13-x] ‹ and Meals on one line.
  expect(
    (await page
      .getByRole('navigation', { name: 'Meal library' })
      .getByRole('link', { name: 'Meals', exact: true })
      .boundingBox())!.height,
  ).toBeLessThan(56);
  const meals = page.getByRole('list', { name: 'Meals', exact: true });
  await expect(meals.getByRole('listitem')).toHaveCount(7);
  await expect(meals.getByRole('listitem').filter({ hasText: 'Chicken soup' })).toContainText(
    'Lunch or dinner',
  );
  await expect(meals.getByRole('listitem').filter({ hasText: 'Tacos' })).toContainText(
    'Dinner · 7 ingredients · Recipe',
  );
  await expect(meals.getByRole('link', { name: 'Recipe for Tacos' })).toHaveAttribute(
    'href',
    'https://example.com/tacos',
  );
  // [NFR-13-x] A meal's ⋯: a sheet named for it with Edit, Duplicate and Archive.
  await page.getByRole('button', { name: 'More for Tacos', exact: true }).click();
  const more = sheet(page, 'Tacos');
  await expect(more.getByRole('link', { name: 'Edit Tacos' })).toHaveAttribute(
    'href',
    `/admin/meals/library?edit=f2d00000-0000-4000-8000-000000000001`,
  );
  await expect(more.getByRole('link', { name: 'Duplicate Tacos' })).toHaveAttribute(
    'href',
    `/admin/meals/library?copy=f2d00000-0000-4000-8000-000000000001`,
  );
  await expect(more.getByRole('button', { name: 'Archive Tacos' })).toBeVisible();
  await more.getByRole('button', { name: 'Close' }).click();
  await expect(more).toBeHidden();
  // [NFR-13-x] Archived: a row with its count and names, opening its sheet.
  const archivedRow = page.getByRole('button', { name: 'Archived', exact: true });
  await expect(archivedRow).toHaveText('Archived · 1Old casserole');
  await archivedRow.click();
  await expect(sheet(page, 'Archived').getByRole('list', { name: 'Archived meals' })).toContainText(
    'Old casserole',
  );
  await sheet(page, 'Archived').getByRole('button', { name: 'Close' }).click();
  await expect(sheet(page, 'Archived')).toBeHidden();
  // [NFR-13-x] + opens Add a meal.
  await page.getByRole('button', { name: 'Add a meal', exact: true }).click();
  const add = sheet(page, 'Add a meal').getByRole('form', { name: 'Add a meal' });
  await expect(add.getByRole('group', { name: 'Good for' }).getByRole('checkbox')).toHaveCount(4);
  // [D-132] Edit opens the meal's form in its sheet (WP-96).
  await open(page, '/dev/meals?page=library&edit=Tacos');
  await expect(
    sheet(page, 'Edit Tacos')
      .getByRole('form', { name: 'Edit Tacos' })
      .getByRole('checkbox', { name: 'Dinner' }),
  ).toBeChecked();
});

// [NFR-18][D-120][NFR-13-x] The meal library (WP-93, WP-134): Our meals a grouped list; Add a meal
// a sheet from + and Archived a row that opens its sheet, each opened by a tap after React has taken
// the page over (D-110).
for (const [device, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['laptop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`The meal library on a ${device}`, () => {
    test.use({ viewport });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-18-h][US-111][MEAL-02][D-120][NFR-13-x][NFR-16-y] Our meals shown, + for Add a meal and Archived a row, each opening its sheet, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/meals?page=library&theme=${theme}`);
        const plus = page
          .getByRole('navigation', { name: 'Meal library' })
          .getByRole('button', { name: 'Add a meal', exact: true });
        const archived = page.getByRole('button', { name: 'Archived', exact: true });
        await test.step('at first: + for Add a meal, Our meals, Archived’s count; no sheet open', async () => {
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await expect(plus).toBeVisible();
          await expect(archived).toHaveText('Archived · 1Old casserole');
          await expect(page.getByRole('list', { name: 'Meals', exact: true })).toBeVisible();
          await expect(page.getByRole('form', { name: 'Add a meal' })).toBeHidden();
          await fits(page, viewport.width);
          await contrastOk(page);
        });
        await test.step('each opened by a tap', async () => {
          await plus.click();
          await expect(page.getByRole('form', { name: 'Add a meal' })).toBeVisible();
          await fits(page, viewport.width);
          await contrastOk(page);
          await sheet(page, 'Add a meal').getByRole('button', { name: 'Cancel' }).click();
          await expect(sheet(page, 'Add a meal')).toBeHidden();
          await archived.click();
          await expect(page.getByRole('button', { name: 'Restore Old casserole' })).toBeVisible();
          await fits(page, viewport.width);
          await contrastOk(page);
          await sheet(page, 'Archived').getByRole('button', { name: 'Close' }).click();
          await expect(sheet(page, 'Archived')).toBeHidden();
          await page.getByRole('button', { name: 'More for Tacos', exact: true }).click();
          await expect(
            sheet(page, 'Tacos').getByRole('link', { name: 'Edit Tacos' }),
          ).toBeVisible();
          await fits(page, viewport.width);
          await contrastOk(page);
        });
      });
    }
  });
}

test('[NFR-18-i][D-120][NFR-13-x] Archived comes back open after an archive; with no meal yet, Add a meal is open', async ({
  page,
}) => {
  await open(page, '/dev/meals?page=library&open=archived');
  await expect(sheet(page, 'Archived')).toBeVisible();
  await expect(sheet(page, 'Add a meal')).toBeHidden();
  await open(page, '/dev/meals?page=library&state=empty');
  await expect(sheet(page, 'Add a meal')).toBeVisible();
});
