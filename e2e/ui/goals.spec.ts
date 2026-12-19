import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, pick, pickRow, sheetsSettled, test, type Page } from './test';

// [RWD-01][RWD-04][RWD-09][RWD-10][RWD-13] Goals for a parent (WP-19, WP-39) on /dev/goals: a made-up
// family, no database. The list (goals in play with their rules' meters and what they pay, then
// history), the goal form (rules added and removed, what a started goal keeps, what reaching it
// pays), the preview of a change, and the layout on a phone and a laptop in Day and Evening. The
// same pages run signed in against the database in e2e/tests/goals.spec.ts.

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}
async function fits(page: Page, width: number) {
  // [D-110] A sheet still opening is measured once it has settled, as the other fit checks do: on
  // CI's phone run Each week's Close read under 44 px about 0.2 s after the tap, the sheet still
  // sliding in (WP-142's trace; how it read short there is not proven).
  await sheetsSettled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-btn, main a.fw-pagebar__btn, main select, main input:not([type=hidden]):not(.fw-visually-hidden)',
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
      .map((b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent),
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
      test(`[RWD-01][RWD-09-d][NFR-11] the list and the form fit a ${device} in ${theme}: no sideways scroll, 44 px targets, AA contrast`, async ({
        page,
      }) => {
        await page.goto(`/dev/goals?theme=${theme}`);
        await fits(page, viewport.width);
        await contrastOk(page);
        // [RWD-15-l] A repeating goal's page: its form and its weeks.
        await page.goto(`/dev/goals?form=repeating&theme=${theme}`);
        await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
        if (viewport.width < 900) {
          // [RWD-01-c] On a phone, Each week is a row that opens its sheet.
          await page.locator('button.fw-cell__hit', { hasText: 'Each week' }).click();
          await expect(page.getByRole('dialog', { name: 'Each week' })).toBeVisible();
        } else {
          await expect(page.locator('.fw-formcols__side')).toContainText('Each week');
        }
        await fits(page, viewport.width);
        await contrastOk(page);
        await page.goto(`/dev/goals?form=new&theme=${theme}`);
        await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
        await page.getByRole('button', { name: 'Add a rule' }).click();
        // [D-128] Adding a rule opens it; the first stays open too.
        await pick(
          page,
          page.getByRole('region', { name: 'Rule 2' }),
          'Counts',
          'Good days in a row',
        );
        await page.locator('label.fw-checkrow', { hasText: 'A reward from the shop' }).click();
        await fits(page, viewport.width);
        await contrastOk(page);
        // [RWD-14] The dates with an end date and without one, and the box ticked with no date yet.
        await page.goto(`/dev/goals?form=started&theme=${theme}`);
        await expect(page.getByLabel('End date')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Clear' })).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
        await page.goto(`/dev/goals?form=no-end&theme=${theme}`);
        await expect(page.getByLabel('End date')).toHaveCount(0);
        await fits(page, viewport.width);
        await contrastOk(page);
        await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
        await page.locator('label.fw-toggle', { hasText: 'Ends on a date' }).click();
        await expect(page.getByLabel('End date')).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
        // [RWD-10] The preview of a change: its table scrolls inside itself, never the page.
        await page.goto(`/dev/goals?form=preview&theme=${theme}`);
        await expect(page.getByRole('region', { name: 'Preview' })).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
      });
    }
  });
}

test('[RWD-04][RWD-07] goals in play: achieved first, each rule’s meter and where it stands', async ({
  page,
}) => {
  await page.goto('/dev/goals');
  const inPlay = page.getByRole('list', { name: 'Goals in play' });
  // Each goal is a list item of its own (a repeating goal's days and weeks are lists inside it).
  await expect(inPlay.locator(':scope > li')).toHaveCount(6);
  await expect(inPlay.getByRole('listitem').first()).toContainText('Trip to the park');
  await expect(inPlay.getByRole('listitem').first()).toContainText('Achieved again');
  const movie = inPlay.getByRole('listitem').filter({ hasText: 'Movie night' });
  await expect(movie).toContainText('Leo · Started Sat, Oct 3, 2026 · ends Sat, Oct 17, 2026');
  await expect(movie.getByRole('progressbar', { name: '19 things done' })).toHaveAttribute(
    'aria-valuenow',
    '95',
  );
  await expect(movie).toContainText('18 of 19 · 95%');
  const park = inPlay.getByRole('listitem').filter({ hasText: 'Trip to the park' });
  await expect(park).toContainText('5 good days in a row (1 miss a week forgiven)');
  await expect(park).toContainText('20 things done, tagged Morning or Kitchen');
  await expect(park).toContainText('Reached when every rule is met.');
  await expect(park).toContainText('Reached. 5 in a row now.');
  await expect(inPlay.getByRole('listitem').filter({ hasText: 'Pizza night' })).toContainText(
    'The whole family · Started Sat, Oct 3, 2026, no end date',
  );
  const bike = inPlay.getByRole('listitem').filter({ hasText: 'Bike ride' });
  await expect(bike).toContainText('Starts later');
  await expect(bike).toContainText('Working out its progress');
});

test('[RWD-09][RWD-09-c][US-405] an achieved goal is marked redeemed; History, a row at the end, keeps the rest', async ({
  page,
}) => {
  await page.goto('/dev/goals');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await expect(page.getByRole('button', { name: 'Mark Trip to the park redeemed' })).toBeVisible();
  await expect(page.getByRole('button', { name: /redeemed$/ })).toHaveCount(1);
  // [D-168 (8)] History is a row with its counts and the goal that needs a look on it.
  const row = page.getByRole('button', { name: /^History/ });
  await expect(row).toContainText('1 redeemed · 1 ended · 1 cancelled');
  await expect(row).toContainText('1 needs a look');
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'History' });
  const history = sheet.getByRole('list', { name: 'History' });
  await expect(history.getByRole('listitem')).toHaveCount(3);
  const zoo = history.getByRole('listitem').filter({ hasText: 'Zoo trip' });
  await expect(zoo).toContainText('Redeemed Thu, Oct 1 by Alex');
  await expect(zoo).toContainText('Needs a look');
  await expect(zoo.getByRole('link', { name: 'Details of Zoo trip' })).toHaveAttribute(
    'href',
    /^\/admin\/goals\/.+/,
  );
  await expect(history.getByRole('listitem').filter({ hasText: 'New book' })).toContainText(
    'Ended Sep 30',
  );
});

test('[RWD-09-b] goal cards: the head opens the goal, its status under the title, Mark redeemed the one filled button; + sets a goal', async ({
  page,
}) => {
  await page.goto('/dev/goals');
  await expect(page.getByRole('link', { name: 'Set a goal' })).toHaveAttribute(
    'href',
    '/admin/goals/new',
  );
  const inPlay = page.getByRole('list', { name: 'Goals in play' });
  const park = inPlay.locator(':scope > li').first();
  const head = park.getByRole('link', { name: 'Change Trip to the park' });
  await expect(head).toHaveAttribute('href', /^\/admin\/goals\/.+/);
  await expect(head.locator('.fw-goal__status')).toContainText('Achieved again');
  // Change goes: the head is the way in (D-168 (8)).
  await expect(inPlay.getByRole('link', { name: 'Change', exact: true })).toHaveCount(0);
  await expect(page.locator('main .fw-btn--primary:visible')).toHaveCount(1);
  await expect(park.getByRole('button', { name: 'Mark Trip to the park redeemed' })).toHaveClass(
    /fw-btn--primary/,
  );
});

test('[RWD-09-b] on a laptop the cards sit two across, each wider than a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dev/goals');
  const cards = page.getByRole('list', { name: 'Goals in play' }).locator(':scope > li');
  const a = (await cards.nth(0).boundingBox())!;
  const b = (await cards.nth(1).boundingBox())!;
  expect(Math.abs(a.y - b.y), 'the first two cards share a row').toBeLessThan(2);
  expect(a.width).toBeGreaterThan(390);
});

test('[RWD-02][RWD-03][RWD-01-a] the form: rules added up to five and removed; tags or items to count; all or any', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Set a goal' });
  await expect(form.getByRole('region', { name: 'Rule', exact: true })).toBeVisible();
  await expect(groupOf(form, 'It’s reached when')).toHaveCount(0);
  for (let i = 0; i < 4; i++) await form.getByRole('button', { name: 'Add a rule' }).click();
  await expect(form.getByRole('region', { name: /^Rule \d$/ })).toHaveCount(5);
  await expect(form.getByRole('button', { name: 'Add a rule' })).toHaveCount(0);
  await expect(groupOf(form, 'It’s reached when')).toBeVisible();
  // [D-128] A new goal's rule and each one added are open, any number at once.
  await form.getByRole('button', { name: 'Remove rule 2' }).click();
  await expect(form.getByRole('region', { name: /^Rule \d$/ })).toHaveCount(4);
  const rule1 = form.getByRole('region', { name: 'Rule 1' });
  // [RWD-01-b] What counts opens its sheet: Some tags lists the tags to tick.
  await pickRow(rule1, 'What counts').click();
  const what = page.getByRole('dialog', { name: 'What counts' });
  await what.locator('label', { hasText: 'Some tags' }).click();
  await expect(
    what.getByRole('list', { name: 'Tags for rule 1' }).getByRole('checkbox'),
  ).toHaveCount(2);
  await what.getByRole('button', { name: 'Done' }).click();
  await pick(page, rule1, 'Counts', 'Good days in a row');
  await expect(pickRow(rule1, 'Misses forgiven a week')).toContainText('1');
  // Who it's for: the children who earn rewards, or the whole family.
  await expect(form.getByRole('group', { name: 'Who it’s for' }).getByRole('radio')).toHaveCount(3);
});

test('[RWD-06][RWD-01-a] a started goal keeps who it’s for and its start date, locked; its rules can change', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=started');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Edit Trip to the park' });
  await expect(form.getByRole('group', { name: 'Who it’s for' })).toHaveCount(0);
  await expect(form.locator('.fw-fcell--read', { hasText: 'Who it’s for' })).toBeVisible();
  await expect(form.locator('.fw-fcell--read', { hasText: 'Starts' })).toBeVisible();
  await expect(form.getByLabel('End date')).toHaveValue('2026-10-24');
  await expect(form.getByRole('region', { name: /^Rule \d$/ })).toHaveCount(0);
  await expect(form.locator('section.fw-goal-rule')).toHaveCount(2);
  await expect(form.getByRole('radio', { name: 'Any one rule is met' })).toBeChecked();
  // [D-128] A saved goal's rules are folded to their lines; a tap opens one.
  const rule2 = groupOf(form, 'Rule 2');
  await expect(rule2.getByRole('button', { name: /^Counts/ })).toContainText(
    'Things done: 20 · Morning items',
  );
  await rule2.getByRole('button', { name: /^Counts/ }).click();
  const open2 = form.getByRole('region', { name: 'Rule 2' });
  await pickRow(open2, 'What counts').click();
  await expect(
    page.getByRole('dialog', { name: 'What counts' }).getByRole('checkbox', { name: 'Morning' }),
  ).toBeChecked();
});

test('[RWD-14][RWD-01-a] the end date: switched on shows the date and Clear; Clear and switching off take it off; the date is the field’s value, not its default', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=started');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Edit Trip to the park' });
  const ends = groupOf(form, 'Who and how often');
  const box = ends.getByRole('switch', { name: 'Ends on a date' });
  const flip = () => ends.locator('label.fw-toggle', { hasText: 'Ends on a date' }).click();
  const date = ends.getByLabel('End date');
  await expect(box).toBeChecked();
  await expect(date).toHaveValue('2026-10-24');
  // Clear sits beside the date, never over it (an iPhone's tap there would open the picker).
  const [field, clear] = await Promise.all([
    date.boundingBox(),
    ends.getByRole('button', { name: 'Clear' }).boundingBox(),
  ]);
  expect(
    field!.x + field!.width,
    `date ${JSON.stringify(field)}, Clear ${JSON.stringify(clear)}`,
  ).toBeLessThanOrEqual(clear!.x);
  // A started goal's end date is today or later (D-115).
  await expect(date).toHaveAttribute('min', '2026-10-10');
  // An iPhone's picker puts a date field back to its default: none, so its clear empties it.
  await expect
    .poll(() =>
      date.evaluate((el: HTMLInputElement) => [el.defaultValue, el.getAttribute('value')]),
    )
    .toEqual(['', null]);

  await test.step('Clear empties the date and leaves the focus off it', async () => {
    await ends.getByRole('button', { name: 'Clear' }).click();
    await expect(date).toHaveValue('');
    await expect(ends.getByRole('button', { name: 'Clear' })).toHaveCount(0);
    await expect(ends).toContainText('Left empty, it saves with no end date.');
    await expect(date).not.toBeFocused();
  });
  await test.step('a date chosen again brings Clear back', async () => {
    await date.fill('2026-11-05');
    await expect(ends.getByRole('button', { name: 'Clear' })).toBeVisible();
  });
  await test.step('switching off hides the date and clears it; on again starts empty', async () => {
    await flip();
    await expect(box).not.toBeChecked();
    await expect(date).toHaveCount(0);
    await expect(ends).toContainText('No end date.');
    await flip();
    await expect(date).toHaveValue('');
  });
});

test('[RWD-14] a started goal with no end date: off at first, switching it on shows an empty date', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=no-end');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const ends = groupOf(page.getByRole('form'), 'Who and how often');
  await expect(ends.getByRole('switch', { name: 'Ends on a date' })).not.toBeChecked();
  await expect(ends.getByLabel('End date')).toHaveCount(0);
  await ends.locator('label.fw-toggle', { hasText: 'Ends on a date' }).click();
  await expect(ends.getByLabel('End date')).toHaveValue('');
  await ends.getByLabel('End date').fill('2026-10-31');
  await expect(ends.getByRole('button', { name: 'Clear' })).toBeVisible();
});

test('[RWD-14] a reached goal keeps its rules and dates (D-115)', async ({ page }) => {
  await page.goto('/dev/goals?form=reached');
  const form = page.getByRole('form', { name: 'Edit Trip to the park' });
  await expect(form.getByRole('switch', { name: 'Ends on a date' })).toHaveCount(0);
  await expect(form.getByRole('button', { name: 'Add a rule' })).toHaveCount(0);
  await expect(form.getByLabel('Name')).toBeEditable();
});

test('[RWD-13][US-409] what each goal pays, and a goal whose reward was given then undone needs a look', async ({
  page,
}) => {
  await page.goto('/dev/goals');
  const inPlay = page.getByRole('list', { name: 'Goals in play' });
  await expect(inPlay.getByRole('listitem').filter({ hasText: 'Movie night' })).toContainText(
    'Pays 50 points',
  );
  const park = inPlay.getByRole('listitem').filter({ hasText: 'Trip to the park' });
  await expect(park).toContainText('Pays Ice cream from the shop');
  await expect(park).toContainText('Needs a look');
  await expect(inPlay.getByRole('listitem').filter({ hasText: 'Pizza night' })).not.toContainText(
    'Pays',
  );
});

test('[RWD-13][RWD-01-a] the form: points, a reward from the shop (a child’s goal only), or something else', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Set a goal' });
  const pays = groupOf(form, 'What reaching it pays');
  const choose = (words: string) => pays.locator('label.fw-checkrow', { hasText: words }).click();
  await expect(pays.getByRole('radio', { name: 'Something else' })).toBeChecked();
  await choose('Points');
  await expect(pays.getByRole('spinbutton', { name: 'Points paid' })).toHaveValue('10');
  await choose('A reward from the shop');
  await expect(pickRow(pays, 'Reward')).toContainText('Ice cream');
  await pickRow(pays, 'Reward').click();
  await expect(page.getByRole('dialog', { name: 'Reward' })).toContainText(
    'Ice cream30 points in the shop',
  );
  await page.getByRole('dialog', { name: 'Reward' }).getByRole('button', { name: 'Done' }).click();
  await expect(form.locator('input[name="payoutItem"]:checked')).toHaveValue(
    'f2f00000-0000-4000-8000-000000000001',
  );
  // The whole family: points to each child, or something else; not a reward from the shop.
  await form
    .getByRole('group', { name: 'Who it’s for' })
    .locator('label', { hasText: 'The whole family' })
    .click();
  await expect(pays.getByRole('radio', { name: /^A reward from the shop/ })).toBeDisabled();
  await expect(pays.getByRole('radio', { name: 'Something else' })).toBeChecked();
  await choose('Points');
  await expect(pays).toContainText('Each child who earns rewards gets them');
  await expect(form.getByRole('button', { name: 'Preview' })).toBeVisible();
});

test('[RWD-10][US-406] the preview: what saving would do, and each rule now and after', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=preview');
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview).toContainText('Its progress goes from 96% to 88%.');
  await expect(preview.getByRole('columnheader')).toHaveText(['Rule', 'Now', 'After saving']);
  await expect(preview.getByRole('row', { name: /25 things done, tagged Morning/ })).toContainText(
    'New or changed22 of 25',
  );
  await expect(preview.getByRole('row', { name: /The goal/ })).toContainText('96% there88% there');
  await expect(preview).toContainText('Nothing is saved until you save.');
  // The started goal's payout stays its own: a reward from the shop.
  await expect(
    groupOf(page.getByRole('form'), 'What reaching it pays').getByRole('radio', {
      name: 'A reward from the shop',
    }),
  ).toBeChecked();
});

test('[RWD-15-l][RWD-16][US-410] a repeating goal on Goals: this week’s days, a lost week, and the weeks', async ({
  page,
}) => {
  await page.goto('/dev/goals');
  const inPlay = page.getByRole('list', { name: 'Goals in play' });
  const maya = inPlay.getByRole('listitem').filter({ hasText: 'Homework home every school day' });
  await expect(maya).toContainText('Maya · each week · Pays 10 points');
  await expect(maya).toContainText('This week: 3 of 4 days · Friday no school');
  await expect(maya.locator('.fw-goal__status')).toHaveText('Going');
  const days = maya.getByRole('list', { name: 'This week’s days' }).getByRole('listitem');
  await expect(days).toHaveCount(5);
  await expect(days.nth(4)).toHaveAttribute('aria-label', 'Fri: no school');
  await expect(maya).toContainText('Won 3 of the last 4 weeks');
  await expect(
    maya.getByRole('list', { name: 'The last 5 weeks' }).getByRole('listitem').nth(2),
  ).toHaveAttribute('aria-label', 'Week of Sep 28: missed');
  // Leo's, one miss allowed, lost on its second miss: no part count, starts again next week.
  const leo = inPlay.getByRole('listitem').filter({ hasText: 'Reading every day it’s due' });
  await expect(leo).toContainText('Leo · each week · 1 miss allowed · Pays 10 points');
  await expect(leo.locator('.fw-goal__status')).toHaveText('Missed this week');
  await expect(leo.locator('.fw-goal-line')).toHaveText(
    'Missed Tuesday and Wednesday. Starts again Monday, Oct 19.',
  );
  // A break week neither won nor missed is left out of the count.
  await expect(leo).toContainText('Won 2 of the last 4 weeks');
});

test('[RWD-15-l][RWD-15-e][RWD-01-c] a repeating goal’s page: how it repeats stays, its rule and its weeks', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=repeating');
  const form = page.getByRole('form', { name: 'Edit Homework home every school day' });
  // Started: how it repeats is fixed (D-123), sent back as it is.
  await expect(groupOf(form, 'Repeats')).toHaveCount(0);
  await expect(form.locator('input[name="repeat"]')).toHaveValue('week');
  await expect(pickRow(form, 'Counts')).toContainText('Every day it’s due');
  await expect(form.locator('input[name$="-type"]:checked')).toHaveValue('DAYS_DUE');
  await expect(pickRow(form, 'Misses allowed each week')).toContainText('0');
  await expect(form.getByRole('spinbutton', { name: 'Target' })).toHaveCount(0);
  await expect(groupOf(form, 'What each week pays')).toBeVisible();
  await expect(form).toContainText('This week Homework home is due 4 days, so this week needs 4.');
  // [RWD-01-c] A laptop shows the weeks beside the form; a phone's row says them in a line.
  if (page.viewportSize()!.width < 900) {
    const row = page.locator('button.fw-cell__hit', { hasText: 'Each week' });
    await expect(row).toContainText('Won 3 of the last 4 weeks');
    await expect(row).toContainText('30 points paid · this week 3 of 4 days');
    await row.click();
  }
  const rows = page
    .getByRole('list', { name: 'Each week' })
    .filter({ visible: true })
    .locator(':scope > li');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0)).toContainText('This week, Oct 12 to 18');
  await expect(rows.nth(0)).toContainText('Going · 3 of 4 days · Friday no school');
  await expect(rows.nth(2)).toContainText('Sep 28 to Oct 4');
  await expect(rows.nth(2)).toContainText('Missed Tuesday. · 4 of 5 days');
  await expect(rows.nth(1)).toContainText('+10');
});

test('[RWD-15-l][RWD-16-i] a new goal: choosing how it repeats offers "every day it’s due" and its misses', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Set a goal' });
  const repeats = groupOf(form, 'Repeats');
  const repeat = (words: string) =>
    repeats.locator('label.fw-checkrow', { hasText: words }).click();
  await expect(repeats.getByRole('radio', { name: 'Doesn’t repeat' })).toBeChecked();
  await pickRow(form, 'Counts').click();
  const counts = page.getByRole('dialog', { name: 'Counts' });
  await expect(counts.getByText('Every day it’s due')).toHaveCount(0);
  await counts.getByRole('button', { name: 'Done' }).click();
  await repeat('Each week');
  await expect(groupOf(form, 'What each week pays')).toBeVisible();
  await pick(page, form, 'Counts', 'Every day it’s due');
  await expect(form.getByRole('spinbutton', { name: 'Target' })).toHaveCount(0);
  await pick(page, form, 'Misses allowed each week', '1');
  await repeat('Each school term');
  await expect(pickRow(form, 'Misses allowed each term')).toContainText('1');
  // Back to a goal reached once: the rule can't be "every day it's due".
  await repeat('Doesn’t repeat');
  await expect(pickRow(form, 'Counts')).toContainText('Things done');
  await expect(groupOf(form, 'What reaching it pays')).toBeVisible();
});
