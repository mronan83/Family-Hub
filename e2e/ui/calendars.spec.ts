import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, sheetsSettled, test, type Page } from './test';

// [CAL-01][CAL-03][CAL-06][CAL-09][CAL-09-h] The household's calendars (WP-22) on /dev/calendars:
// made-up calendars and events, no database, Tue, Oct 20, 2026 at 12:15 pm. On the redesign (WP-137,
// D-170 (6)): each calendar a row (its color, name, who it's for, its sync and what's coming up, or
// Can't sync in amber with why) that opens a sheet with its sync line, Coming up and its fields
// grouped (Who it's for as faces with Everyone), Save on its bar and Remove a red row that asks
// first; + opens Add a calendar. No way to add or change an event, and the link never shown; the
// layout on a phone and a laptop, in Day and Evening. Taps wait for React to take the page over
// (D-110). The same page runs signed in on the preview, with a real sync, in
// e2e/tests/calendar.spec.ts.

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** No sideways scroll, and every control on screen at least 44 px tall (the admin's touch size). */
async function fits(page: Page) {
  await sheetsSettled(page);
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-pagebar__btn, main a.fw-cell__hit, main input, main select',
      ),
    ]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return (
          r.height > 0 &&
          r.height < 44 &&
          !['checkbox', 'radio', 'hidden'].includes(type) &&
          !b.classList.contains('fw-visually-hidden')
        );
      })
      .map((b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

const list = (page: Page) => page.getByRole('list', { name: 'Calendars', exact: true });
/** A calendar's row: the button that opens its sheet, by its name. */
const row = (page: Page, name: string) =>
  list(page)
    .locator(':scope > li > button.fw-cell__hit')
    .filter({ hasText: new RegExp(`^${name}`) });
const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true });

/** Opens a calendar's sheet by a tap on its row, and waits until it is up. */
async function openCalendar(page: Page, name: string) {
  await row(page, name).click();
  await expect(sheet(page, name)).toBeVisible();
  await sheetsSettled(page);
  return sheet(page, name);
}

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[CAL-06][NFR-11] fits ${name} in ${theme}: no sideways scroll, 44 px controls, AA contrast`, async ({
        page,
      }) => {
        await open(page, `/dev/calendars?theme=${theme}`);
        await fits(page);
        await contrastOk(page);
        // A calendar's sheet and Add a calendar's are measured too.
        await openCalendar(page, 'School');
        await fits(page);
        await contrastOk(page);
        await page.keyboard.press('Escape');
        await expect(sheet(page, 'School')).toBeHidden();
        await page.getByRole('button', { name: 'Add a calendar' }).first().click();
        await expect(sheet(page, 'Add a calendar')).toBeVisible();
        await fits(page);
        await contrastOk(page);
      });
    }
  });
}

test('[CAL-09-h][D-170] each calendar a row that opens a sheet: its sync, Coming up, its fields grouped, Save on its bar, Remove a red row that asks first; + adds', async ({
  page,
}) => {
  await open(page, '/dev/calendars');
  await test.step('the page: ‹ Settings and + in its bar, the rows in a group', async () => {
    const bar = page.getByRole('navigation', { name: 'Calendars' });
    await expect(bar.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/admin/settings',
    );
    await expect(bar.getByRole('button', { name: 'Add a calendar' })).toBeVisible();
    await expect(
      groupOf(page, 'Calendars').getByRole('button', { name: 'Add a calendar' }),
    ).toBeVisible();
    await expect(
      list(page).locator(':scope > li > button.fw-cell__hit .fw-cell__title'),
    ).toHaveText(['Family', 'School', 'Work']);
    await expect(row(page, 'Family')).toHaveText(
      'FamilyThe whole family · synced 12 min ago · 23 coming up',
    );
    await expect(row(page, 'School')).toHaveText(
      'SchoolAva, BenCan’t sync: the link answers “not found”',
    );
    await expect(row(page, 'Work')).toHaveText('WorkAlex · not synced yet · not on the boards');
    // Can't sync in amber, on School's row only; each row's color as a dot before its name.
    await expect(page.locator('.fw-calrow__warn')).toHaveCount(1);
    await expect(row(page, 'School').locator('.fw-calrow__warn')).toBeVisible();
    await expect(row(page, 'Family').locator('.fw-calrow__dot')).toHaveAttribute(
      'style',
      /--member-6-line/,
    );
    await expect(page.getByText('Tap one to see what’s coming up and to change it.')).toBeVisible();
  });

  await test.step('Family’s sheet: the sync line, Coming up and how many more', async () => {
    const family = await openCalendar(page, 'Family');
    await expect(family.getByText('Synced 12 min ago · 23 events coming up')).toBeVisible();
    const coming = family.getByRole('list', { name: 'Coming up on Family' });
    await expect(coming.getByRole('listitem')).toHaveText([
      'SwimTue, Oct 20, 5:00 pm',
      'Field tripFri, Oct 23, all day',
      'Swim (Wednesday this week)Wed, Oct 28, 6:00 pm · moved',
      'Grandparents visitWed, Nov 25 to Sat, Nov 28',
    ]);
    await expect(family.getByText('And 19 more in the next four months.')).toBeVisible();
  });

  await test.step('its fields grouped: Name, Replace the link, Who it’s for as faces, Color and Show on the boards', async () => {
    const family = sheet(page, 'Family');
    const form = family.getByRole('form', { name: 'Edit Family' });
    await expect(groupOf(form, 'Name').getByRole('textbox', { name: 'Name' })).toHaveValue(
      'Family',
    );
    const link = groupOf(form, 'Replace the link');
    await expect(link.getByRole('textbox', { name: 'Replace the link' })).toHaveValue('');
    await expect(link.getByText('Optional. Leave it empty to keep the link it has.')).toBeVisible();
    const who = form.getByRole('group', { name: 'Who it’s for' });
    await expect(who.getByRole('checkbox')).toHaveCount(4);
    await expect(who.getByRole('checkbox', { name: 'Everyone' })).toBeChecked();
    await expect(who.locator('.fw-faces__one').first()).toHaveText('Everyone');
    await expect(form.getByRole('button', { name: /^Color/ })).toHaveText('ColorTeal');
    await expect(form.getByRole('switch', { name: 'Show on the boards' })).toBeChecked();
    // Save is on the sheet's bar and sends this form.
    const save = family.getByRole('button', { name: 'Save Family' });
    await expect(save).toHaveText('Save');
    await expect(save).toHaveAttribute('form', (await form.getAttribute('id'))!);
    await expect(family.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  });

  await test.step('a color is a row that opens the colors; Done keeps the one tapped', async () => {
    const form = sheet(page, 'Family').getByRole('form', { name: 'Edit Family' });
    await form.getByRole('button', { name: /^Color/ }).click();
    const colors = sheet(page, 'Color');
    await expect(colors).toBeVisible();
    await expect(colors.getByRole('radio', { name: 'Teal' })).toBeChecked();
    await colors.locator('label.fw-checkrow', { hasText: 'Green' }).click();
    await colors.getByRole('button', { name: 'Done' }).click();
    await expect(colors).toBeHidden();
    await expect(form.getByRole('button', { name: /^Color/ })).toHaveText('ColorGreen');
    await expect(form.locator('input[name="color"]:checked')).toHaveValue(/member-/);
  });

  await test.step('Remove Family, a red row at the end, asks first', async () => {
    const family = sheet(page, 'Family');
    const remove = family.locator('li.fw-cell--danger').getByRole('button', {
      name: 'Remove Family',
    });
    await expect(remove).toBeVisible();
    await expect(family.getByText('It stays in Apple Calendar.')).toBeVisible();
    await remove.click();
    const ask = sheet(page, 'Remove Family?');
    await expect(ask).toBeVisible();
    await expect(ask).toContainText('Its events leave FamilyWise and the boards.');
    await expect(ask).toContainText('stays in Apple Calendar');
    await expect(ask.getByRole('button', { name: 'Remove Family' })).toBeVisible();
    await ask.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(ask).toBeHidden();
    await family.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(family).toBeHidden();
  });

  await test.step('+ opens Add a calendar: the same fields with the public link; Add on its bar', async () => {
    await page
      .getByRole('navigation', { name: 'Calendars' })
      .getByRole('button', { name: 'Add a calendar' })
      .click();
    const add = sheet(page, 'Add a calendar');
    await expect(add).toBeVisible();
    const form = add.getByRole('form', { name: 'Add a calendar' });
    await expect(form.getByRole('textbox', { name: 'Public link' })).toHaveAttribute(
      'required',
      '',
    );
    await expect(
      form.getByText('In Apple Calendar: the calendar’s Share, Public Calendar, Copy Link.'),
    ).toBeVisible();
    await expect(form.getByRole('group', { name: 'Who it’s for' })).toBeVisible();
    await expect(form.getByRole('button', { name: /^Color/ })).toHaveText('ColorTeal');
    await expect(form.getByRole('switch', { name: 'Show on the boards' })).toBeChecked();
    const addBtn = add.getByRole('button', { name: 'Add', exact: true });
    await expect(addBtn).toHaveAttribute('form', (await form.getAttribute('id'))!);
    await expect(form.locator('li.fw-cell--danger')).toHaveCount(0);
  });
});

test('[CAL-06][US-505] each calendar says how its sync went; a failing one keeps its last good events', async ({
  page,
}) => {
  await open(page, '/dev/calendars');
  const school = await openCalendar(page, 'School');
  await expect(school.locator('.fw-calendar__sync')).toContainText('Can’t sync');
  await expect(school).toContainText(
    'The link answered 404 (Not Found): the calendar may no longer be public.',
  );
  await expect(school).toContainText(
    'Last good sync Mon, Oct 19 at 5:48 pm: the board keeps showing its events.',
  );
  await expect(school.getByRole('list', { name: 'Coming up on School' })).toContainText(
    'Picture day',
  );
  await page.keyboard.press('Escape');
  await expect(school).toBeHidden();

  const work = await openCalendar(page, 'Work');
  await expect(work.getByText('Not synced yet · it syncs within 15 minutes')).toBeVisible();
  await expect(work.getByRole('list', { name: /^Coming up/ })).toHaveCount(0);
  await expect(work.getByRole('switch', { name: 'Show on the boards' })).not.toBeChecked();
});

test('[CAL-03][CAL-01] events are only read: no way to add or change one, and no link shown', async ({
  page,
}) => {
  await open(page, '/dev/calendars');
  await expect(page.getByText('FamilyWise only reads them', { exact: false })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('icloud.com/published');
  const family = await openCalendar(page, 'Family');
  await expect(family.getByRole('button', { name: /event/i })).toHaveCount(0);
  await expect(family.getByRole('link', { name: /event/i })).toHaveCount(0);
  // Coming up's events are words, not controls.
  await expect(
    family.getByRole('list', { name: 'Coming up on Family' }).locator('button, a, input'),
  ).toHaveCount(0);
  await expect(family).not.toContainText('icloud.com/published');
});

test('[CAL-09-d][US-508] who a calendar is for: Everyone or a face a person', async ({ page }) => {
  // [D-110] React has hydrated the page: a tick now runs its handler.
  await open(page, '/dev/calendars');
  await expect(row(page, 'School')).toContainText('Ava, Ben');
  const school = await openCalendar(page, 'School');
  const who = school.getByRole('form', { name: 'Edit School' }).getByRole('group', {
    name: 'Who it’s for',
  });
  const tick = (name: string) => who.getByRole('checkbox', { name, exact: true });
  const face = (name: string) => who.locator('label.fw-faces__one', { hasText: name });
  await expect(who.getByRole('checkbox')).toHaveCount(4); // Everyone, Ava, Ben, Alex
  await expect(tick('Kit')).toHaveCount(0); // archived: no face
  await expect(tick('Ava')).toBeChecked();
  await expect(tick('Ben')).toBeChecked();
  await expect(tick('Everyone')).not.toBeChecked();

  await test.step('clearing every person ticks Everyone', async () => {
    await face('Ava').click();
    await expect(tick('Everyone')).not.toBeChecked();
    await face('Ben').click();
    await expect(tick('Everyone')).toBeChecked();
  });
  await test.step('ticking a person clears Everyone', async () => {
    await face('Alex').click();
    await expect(tick('Alex')).toBeChecked();
    await expect(tick('Everyone')).not.toBeChecked();
  });
  await test.step('ticking Everyone clears the people', async () => {
    await face('Ben').click();
    await face('Everyone').click();
    await expect(tick('Everyone')).toBeChecked();
    for (const name of ['Ava', 'Ben', 'Alex']) await expect(tick(name)).not.toBeChecked();
  });
  // Each face is a 44 px target, by touch and by mouse.
  for (const box of await who.locator('label').all()) {
    expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('[CAL-01] with none yet, the list says so and Add a calendar is open', async ({ page }) => {
  await open(page, '/dev/calendars?state=empty');
  await expect(list(page)).toContainText('No calendars yet. Add one with +.');
  await expect(sheet(page, 'Add a calendar')).toBeVisible();
  await expect(page.getByRole('form', { name: 'Add a calendar' })).toBeVisible();
  // [NFR-15] Calendars is one of Settings' pages (WP-51): Settings is marked, with the way back.
  // The menu's current page, read whether its sheet is open or not (on a phone it is closed).
  await expect(page.locator('#admin-menu a[aria-current="page"]')).toHaveAttribute(
    'href',
    '/admin/settings',
  );
  await expect(
    page.getByRole('navigation', { name: 'Calendars' }).getByRole('link', { name: 'Settings' }),
  ).toHaveAttribute('href', '/admin/settings');
});

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`Calendars as rows on ${device}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-18-f][US-111][CAL-06][CAL-09-h] each calendar a row with its facts, each opened by a tap to its sheet, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/calendars${theme === 'evening' ? '?theme=evening' : ''}`);

        await test.step('at first: every row with its facts, Can’t sync on School’s, no sheet open', async () => {
          await expect(page.locator('dialog[open]')).toHaveCount(0);
          await expect(row(page, 'Family')).toContainText(
            'The whole family · synced 12 min ago · 23 coming up',
          );
          await expect(row(page, 'School').locator('.fw-calrow__warn')).toHaveText(
            'Can’t sync: the link answers “not found”',
          );
          await expect(row(page, 'Work')).toContainText('not on the boards');
          for (const name of ['Family', 'School', 'Work']) {
            const box = (await row(page, name).boundingBox())!;
            expect(box.height).toBeGreaterThanOrEqual(44);
          }
          await fits(page);
          await contrastOk(page);
        });

        await test.step('each row opened by a tap, its sheet first its sync, then Coming up, then its fields', async () => {
          for (const name of ['Family', 'School', 'Work']) {
            const s = await openCalendar(page, name);
            await expect(s.getByRole('form', { name: `Edit ${name}` })).toBeVisible();
            const form = s.getByRole('form', { name: `Edit ${name}` });
            const first = s.locator('.fw-calsheet > p').first();
            expect((await first.boundingBox())!.y).toBeLessThan((await form.boundingBox())!.y);
            await s.getByRole('button', { name: 'Cancel', exact: true }).click();
            await expect(s).toBeHidden();
          }
          await groupOf(page, 'Calendars').getByRole('button', { name: 'Add a calendar' }).click();
          await expect(sheet(page, 'Add a calendar')).toBeVisible();
          await fits(page);
        });
      });
    }
  });
}

test('[NFR-18-i][D-120] a calendar just saved in comes back with its sheet open, the others closed; with none, Add a calendar is open', async ({
  page,
}) => {
  await open(page, '/dev/calendars?open=1');
  await expect(sheet(page, 'Family')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Coming up on Family' })).toBeVisible();
  for (const name of ['School', 'Work', 'Add a calendar']) {
    await expect(sheet(page, name)).toBeHidden();
  }
  await open(page, '/dev/calendars?state=empty');
  await expect(sheet(page, 'Add a calendar')).toBeVisible();
});
