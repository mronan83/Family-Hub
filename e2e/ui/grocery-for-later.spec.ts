import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';

// [MEAL-31][US-724] Not this week, and For later (WP-127, D-160), on the made-up demo family on Sun,
// Oct 18, no database: an item's ⋯ with Not this week above Remove; For later folded under the list
// and open, each thing with Add back and its ⋯'s Clear; after Not this week, the notice with Undo;
// Select's Not this week; and typing a parked thing. On a phone and a laptop, Day and Evening; in
// Chrome, as an iPhone in WebKit and as Safari on a Mac (e2e/ui.config.ts). Parking for real runs
// against the database in supabase/tests/690_grocery_for_later.test.sql.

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

/** Nothing wider than the screen, and the fold's buttons 44 px tall at least. */
async function fits(page: Page, fold: string) {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page
    .locator(fold)
    .evaluate((c) =>
      [...c.querySelectorAll('button, summary')]
        .filter(
          (b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44,
        )
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    );
  expect(small).toEqual([]);
}

const later = (page: Page) => page.locator('#later');

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`for later on ${device}`, () => {
    test.use({ viewport: { width, height } });

    for (const theme of ['day', 'evening'] as const) {
      test(`[MEAL-31-g][US-724] an item's ⋯ has Not this week above Remove, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&menu=Peanut%20butter`);
        const menu = page.locator('details.fw-groc__more[open] .fw-groc__menu');
        const choices = menu.locator('.fw-groc__mi');
        const words = await choices.allInnerTexts();
        const park = words.findIndex((w) => w.includes('Not this week'));
        expect(park).toBeGreaterThan(-1);
        expect(words[park + 1]).toContain('Remove Peanut butter');
        await contrastOk(page);
      });

      test(`[MEAL-31-g][US-724] For later folded between the list and Got recently, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}`);
        await expect(later(page).getByRole('heading', { name: /For later/ })).toBeVisible();
        await expect(later(page)).toContainText(
          'Coconut water, Taco shells, and 1 more · not on this week’s list',
        );
        const order = await page.evaluate(() =>
          [...document.querySelectorAll('main > section')].map((s) => s.id).filter(Boolean),
        );
        expect(order.indexOf('later')).toBe(order.indexOf('got') - 1);
        // Nothing parked is on the list.
        await expect(page.getByRole('button', { name: 'Got Coconut water' })).toHaveCount(0);
        await fits(page, '#later');
        await contrastOk(page);
      });

      test(`[MEAL-31-g][US-724] For later open: Add back, and Clear in its ⋯, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&open=later`);
        const rows = later(page).getByRole('list', { name: 'For later' }).getByRole('listitem');
        await expect(rows).toHaveCount(3);
        await expect(rows.nth(0)).toContainText('Coconut water');
        await expect(rows.nth(0)).toContainText('×2');
        await expect(rows.nth(0)).toContainText('Costco');
        await expect(rows.nth(0)).toContainText('Since Oct 11 · Alex');
        await expect(rows.nth(1)).toContainText('Tacos, Oct 6 · off the plan');
        await expect(rows.nth(1)).toContainText('Since Oct 4 · Sam');
        await expect(rows.nth(2)).toContainText('Leo asked');
        await expect(
          rows.nth(0).getByRole('button', { name: 'Add back Coconut water' }),
        ).toBeVisible();
        await rows.nth(0).getByLabel('More for Coconut water').click();
        await expect(
          rows.nth(0).getByRole('button', { name: 'Clear Coconut water' }),
        ).toBeVisible();
        await expect(rows.nth(0)).toContainText('Why it was on the list');
        await fits(page, '#later');
        await contrastOk(page);
      });

      test(`[MEAL-31-g][US-724] after Not this week: the notice with Undo, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&park=Peanut%20butter`);
        await expect(page.getByRole('status').first()).toContainText(
          'Peanut butter · Jif is under For later. It won’t count as bought.',
        );
        await expect(page.getByRole('button', { name: /^Undo: Peanut butter/ })).toBeVisible();
        await expect(page.locator('.fw-groc__head')).toContainText('18 to get');
        const rows = later(page).getByRole('list', { name: 'For later' }).getByRole('listitem');
        await expect(rows.nth(0)).toContainText('For later today · Alex');
        await contrastOk(page);
      });

      test(`[MEAL-31-g][US-724] Select has Not this week, in ${theme}`, async ({ page }) => {
        await open(page, `/dev/groceries?theme=${theme}&select=1&sel=Apples,Avocados,Bananas`);
        const bar = page.getByRole('region', { name: 'Selected' });
        await expect(bar.getByRole('button', { name: 'Not this week' })).toBeEnabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });

      test(`[MEAL-31-g][US-724] typing a parked thing says adding brings it back, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&typed=coconut%20water`);
        await expect(page.locator('.fw-groc__also')).toContainText(
          'Under For later: Coconut water ×2, at Costco. Adding it brings that one back, as it was.',
        );
        await expect(page.getByRole('button', { name: 'Add it back' })).toBeVisible();
        await contrastOk(page);
      });
    }
  });
}
