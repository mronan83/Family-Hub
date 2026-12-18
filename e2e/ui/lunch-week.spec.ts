import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';

// [MEAL-13][US-710][D-98] The lunch week as a list of days (WP-74) on /dev/meals, with a made-up
// family and menu, no database. Today there is Wednesday 14 October; Thursday is a day off. Leo's
// week: Monday Bring, Tuesday Buy (a menu without "Choice of"), Wednesday Buy with nothing picked,
// Friday Bring. With ?lunches=1, Leo picked Wednesday on the board and Maya's change of Tuesday to
// Buy waits for a parent. The same against the database runs nightly in e2e/tests/lunches.spec.ts.

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** Opens a page and waits for React to take it over (D-110): before then nothing saves. */
async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

const section = (page: Page) => page.getByRole('region', { name: 'School lunch' });
const week = (page: Page, name: string) => page.getByRole('list', { name: `${name}’s lunch week` });
const day = (page: Page, name: string, date: string) =>
  week(page, name).locator(`.fw-lunchday[data-date="${date}"]`);
const WED = '2026-10-14';
const usualRow = (page: Page, name: string) =>
  week(page, name).getByRole('button', { name: /^Usual week/ });
const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title });

/** Waits for a sheet that is opening to settle before anything is measured (WP-134). */
async function settled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          // A sheet just shown is drawn closed for one frame before it opens (WP-134).
          [...document.querySelectorAll('dialog[open]')].every(
            (d) => d.getAttribute('data-state') !== 'closed',
          ) && document.getAnimations().every((a) => a.playState !== 'running'),
      ),
    )
    .toBe(true);
}

for (const width of [390, 768, 1280]) {
  for (const theme of ['day', 'evening'] as const) {
    test(`[MEAL-13][NFR-11][NFR-16-y] the lunch week at ${width} px, ${theme}: closed, then today opened, then Usual week's sheet; today tagged, nothing sideways, 44 px targets, AA contrast`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, `/dev/meals?theme=${theme}`);
      const leo = week(page, 'Leo');
      // Five days, then Usual week as the list's last row.
      await expect(leo.locator('li.fw-lunchday')).toHaveCount(5);
      await expect(leo.getByRole('listitem').last()).toContainText('Usual week');
      // Every day starts closed.
      await expect(leo.locator('details[open]')).toHaveCount(0);
      const today = day(page, 'Leo', WED);
      // Today is marked by its tag on its row, closed and open (the approved mockup, D-166 (9)).
      const tag = today.locator('.fw-lunchday__today');
      const marked = () =>
        tag.evaluate((el) => {
          const s = getComputedStyle(el);
          return `${s.backgroundColor} ${s.color}`;
        });
      await expect(today).toHaveAttribute('data-today', 'true');
      await expect(tag).toHaveText('Today');
      await expect(tag).toBeVisible();
      await expect(leo.locator('.fw-lunchday__today')).toHaveCount(1);
      const closed = await marked();
      expect(closed, 'today’s tag filled, closed').not.toMatch(/^rgba\(0, 0, 0, 0\)/);
      const check = async () => {
        await settled(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        // The section's controls, its sheet's included; a radio's target is its label.
        const small = await section(page).evaluate((s) =>
          [
            ...s.querySelectorAll(
              'button, a.fw-btn, a.fw-pagebar__btn, summary, select, label.fw-segmented__opt',
            ),
          ]
            .filter((b) => {
              const r = b.getBoundingClientRect();
              return b.checkVisibility() && r.height > 0 && r.height < 44;
            })
            .map((b) => b.getAttribute('aria-label') ?? b.textContent),
        );
        expect(small).toEqual([]);
        await contrastOk(page);
      };
      await check();
      await today.locator('summary').click();
      await expect(
        today.getByRole('group', { name: 'Leo, Wednesday: buy or bring' }),
      ).toBeVisible();
      await expect(tag).toBeVisible();
      expect(await marked(), 'today’s tag the same, open').toBe(closed);
      await check();
      // Usual week's sheet: it fits too.
      await usualRow(page, 'Leo').click();
      await expect(sheet(page, 'Leo’s usual week')).toBeVisible();
      await check();
    });
  }
}

test('[MEAL-13][US-710][NFR-13-w] one child’s Monday to Friday: Buy or Bring, a check when complete, a day off greyed', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/dev/meals');
  // School menus a link at the section's heading's end.
  await expect(
    section(page)
      .getByRole('heading', { name: /School lunch/ })
      .getByRole('link', {
        name: 'School menus',
      }),
  ).toHaveAttribute('href', '/admin/meals/menus');
  const kids = section(page).getByRole('group', { name: 'Whose lunches' });
  // Whose lunches: a segmented control, names only, no faces.
  await expect(kids).toHaveClass(/fw-segmented/);
  await expect(kids.locator('img, svg, .fw-avatar')).toHaveCount(0);
  // Leo still has today to pick: a dot on him, none on Maya.
  await expect(kids.locator('.fw-lunchkids__dot')).toHaveCount(1);
  await expect(
    kids.getByRole('button', { name: 'Leo, has days to pick' }).locator('.fw-lunchkids__dot'),
  ).toBeVisible();
  await expect(kids.getByRole('button', { name: 'Leo, has days to pick' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(kids.getByRole('button', { name: 'Maya', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  const leo = week(page, 'Leo');
  await expect(leo.locator('.fw-lunchday__name')).toHaveText([
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
  ]);
  await expect(leo.locator('.fw-lunchday__date')).toHaveText([
    'Oct 12',
    'Oct 13',
    'Oct 14',
    'Oct 15',
    'Oct 16',
  ]);
  await expect(leo.locator('.fw-lunchday__end')).toHaveText([
    'Bring',
    'Buy',
    'Buy',
    'No school',
    'Bring',
  ]);
  for (const [date, done] of [
    ['2026-10-12', 'Complete'],
    // A Buy day whose menu has no "Choice of" section asks for no pick.
    ['2026-10-13', 'Complete'],
    [WED, 'Not picked yet'],
    ['2026-10-16', 'Complete'],
  ] as const)
    await expect(day(page, 'Leo', date).getByRole('img', { name: done })).toBeVisible();
  // The day off: greyed, "No school", nothing to open.
  const off = day(page, 'Leo', '2026-10-15');
  await expect(off).toHaveClass(/fw-lunchday--off/);
  await expect(off.locator('summary, details')).toHaveCount(0);

  // Wednesday opened in place: Buy at the top, the day's menu a section each.
  const wed = day(page, 'Leo', WED);
  await wed.locator('summary').click();
  await expect(wed.locator('details')).toHaveAttribute('open', '');
  const mode = wed.getByRole('group', { name: 'Leo, Wednesday: buy or bring' });
  await expect(mode.getByRole('button', { name: 'Buy' })).toHaveAttribute('aria-pressed', 'true');
  await expect(mode.getByRole('button', { name: 'Bring' })).toHaveAttribute(
    'value',
    `f2000000-0000-4000-8000-000000000002:${WED}:bring`,
  );
  await expect(wed.locator('legend')).toHaveText([
    'Entree · pick one',
    'Fruits & Vegetables · any',
    'Milk · pick one',
  ]);
  // [MEAL-11][WP-78] An entree, a milk, then fruits: each stays picked, highlighted.
  const box = (s: string, name: string) =>
    wed.getByRole('group', { name: new RegExp(`^${s}`) }).getByLabel(name, { exact: true });
  await box('Entree', 'Turkey sandwich with Pretzels').check();
  await box('Milk', 'Chocolate milk').check();
  await box('Fruits', 'Orange').check();
  await box('Fruits', 'Green Beans').check();
  for (const [s, name] of [
    ['Entree', 'Turkey sandwich with Pretzels'],
    ['Milk', 'Chocolate milk'],
    ['Fruits', 'Orange'],
    ['Fruits', 'Green Beans'],
  ] as const) {
    await expect(box(s, name), `${name} still picked`).toBeChecked();
    await expect(wed.locator('.fw-lunchday__opt').filter({ hasText: name })).toHaveCSS(
      'font-weight',
      '700',
    );
  }
  await expect(wed.getByRole('button', { name: 'Save Leo’s picks' })).toBeEnabled();

  // Maya chosen: her week shows, and this device opens on her next time.
  await kids.getByRole('button', { name: 'Maya', exact: true }).click();
  await expect(week(page, 'Maya')).toBeVisible();
  await expect(week(page, 'Leo')).toBeHidden();
  await open(page, '/dev/meals');
  await expect(kids.getByRole('button', { name: 'Maya', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(week(page, 'Maya')).toBeVisible();
});

test('[MEAL-04][NFR-13-w] Usual week is the list’s last row: a sheet with Buy or Bring for each weekday and the school menu, one Save', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/dev/meals');
  const row = usualRow(page, 'Leo');
  await expect(row).toContainText('Usual week');
  await expect(row).toContainText('Leo: Mon Bring · Tue Bring · Wed Buy · Thu Bring · Fri Bring');
  await expect(row).toHaveAttribute('aria-expanded', 'false');
  // Only the shown child's sheet exists.
  await expect(page.getByRole('form', { name: 'Maya’s usual lunches' })).toHaveCount(0);
  await row.click();
  const usual = sheet(page, 'Leo’s usual week');
  await expect(usual).toBeVisible();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  const form = usual.getByRole('form', { name: 'Leo’s usual lunches' });
  for (const [weekday, mode] of [
    ['Monday', 'Bring'],
    ['Tuesday', 'Bring'],
    ['Wednesday', 'Buy'],
    ['Thursday', 'Bring'],
    ['Friday', 'Bring'],
  ] as const) {
    const pair = form.getByRole('group', { name: `Leo, ${weekday}: buy or bring` });
    await expect(pair.getByRole('radio')).toHaveCount(2);
    await expect(pair.getByRole('radio', { name: mode, exact: true })).toBeChecked();
  }
  await expect(form.locator('input[type=radio][name="usual-mon"]')).toHaveCount(2);
  await expect(form.getByRole('combobox', { name: 'School menu' })).toHaveValue(
    'f2f00000-0000-4000-8000-000000000001',
  );
  // A tap on a label picks it.
  await form
    .getByRole('group', { name: 'Leo, Monday: buy or bring' })
    .getByText('Buy', { exact: true })
    .click();
  await expect(
    form
      .getByRole('group', { name: 'Leo, Monday: buy or bring' })
      .getByRole('radio', { name: 'Buy', exact: true }),
  ).toBeChecked();
  // One Save, on the sheet's bar, sends the form.
  const save = usual.getByRole('button', { name: 'Save Leo’s usual lunches' });
  await expect(save).toHaveText('Save');
  await expect(save).toHaveAttribute('form', (await form.getAttribute('id'))!);
  await expect(usual.getByRole('button', { name: /^Save/ })).toHaveCount(1);
  // Cancel closes it with nothing sent.
  await usual.getByRole('button', { name: 'Cancel' }).click();
  await expect(usual).toBeHidden();
  await expect(row).toHaveAttribute('aria-expanded', 'false');
});

test('[MEAL-13][MEAL-09] picks made, a change on the board, and a child’s change waiting', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/dev/meals?lunches=1');
  // Leo's Wednesday, picked on the board: complete, with his picks checked.
  const wed = day(page, 'Leo', WED);
  await expect(wed.getByRole('img', { name: 'Complete' })).toBeVisible();
  await wed.locator('summary').click();
  await expect(wed).toContainText('Changed on the board');
  for (const name of ['Turkey sandwich with Pretzels', '1% milk', 'Orange'])
    await expect(wed.getByLabel(name, { exact: true })).toBeChecked();
  await expect(wed.getByLabel('Cheese Pizza', { exact: true })).not.toBeChecked();
  // Maya's Tuesday: her change to Buy waits for a parent, shown closed and open.
  await section(page)
    .getByRole('group', { name: 'Whose lunches' })
    .getByRole('button', { name: /^Maya/ })
    .click();
  const tue = day(page, 'Maya', '2026-10-13');
  await expect(tue.locator('.fw-lunchday__end')).toHaveText('WaitingBring');
  await tue.locator('summary').click();
  await expect(tue.getByRole('link', { name: 'Buy? waiting' })).toHaveAttribute(
    'href',
    '/admin/today',
  );
  await contrastOk(page);
});

test('[MEAL-13][D-110] nothing on the list saves before the page has hydrated', async ({
  page,
}) => {
  // No scripts: the page stays as the server drew it, never hydrated.
  await page.route(/\.js(\?|$)/, (route) => route.abort());
  await page.goto('/dev/meals');
  await expect(page.locator('html')).not.toHaveAttribute('data-hydrated', 'true');
  const wed = day(page, 'Leo', WED);
  await wed.locator('summary').click();
  await expect(wed.getByRole('button', { name: 'Bring' })).toBeDisabled();
  await expect(wed.getByRole('button', { name: 'Save Leo’s picks' })).toBeDisabled();
});
