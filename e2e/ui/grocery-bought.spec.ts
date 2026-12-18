import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, test, type Page, sheetsSettled } from './test';

// [MEAL-32][US-725][MEAL-33][US-726] Bought before, and staples by rhythm (WP-131, D-163), on the
// made-up demo family on Sun, Oct 18, no database: Bought before a row under Got recently that opens
// its sheet (WP-134, D-166 (5)),
// most bought first with On the list, Add and Add back; searched; after its Add, the notice with Undo;
// the add field's recall on Groceries and on Home's card; and Staples' words by rhythm. On a phone and
// a laptop, Day and Evening; in Chrome, as an iPhone in WebKit and as Safari on a Mac
// (e2e/ui.config.ts). Reading and adding for real runs against the database in
// supabase/tests/720_grocery_bought.test.sql.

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

/** Nothing wider than the screen, and the part's buttons and inputs 44 px tall at least. */
async function fits(page: Page, part: string | Locator) {
  // A sheet that is still opening is measured once it has settled.
  await sheetsSettled(page);
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await (typeof part === 'string' ? page.locator(part) : part)
    .first()
    .evaluate((c) =>
      [...c.querySelectorAll('button, summary, input:not([type=hidden])')]
        .filter(
          (b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44,
        )
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    );
  expect(small).toEqual([]);
}

/** [NFR-13-t] The sheets behind Not on the list's rows (D-166 (5)). */
const sheet = (page: Page, name: string) => page.getByRole('dialog', { name });
const bought = (page: Page) => sheet(page, 'Bought before');
const rows = (page: Page) =>
  bought(page).getByRole('list', { name: 'Bought before' }).getByRole('listitem');

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`bought before on ${device}`, () => {
    test.use({ viewport: { width, height } });

    for (const theme of ['day', 'evening'] as const) {
      test(`[MEAL-32-f][US-725][NFR-13-t] Bought before a row under Got recently, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}`);
        const notList = page.getByRole('region', { name: 'Not on the list' });
        const row = notList.getByRole('button', { name: 'Bought before' });
        await expect(row).toContainText('Bought before · 16');
        await expect(row).toContainText(
          'Milk, Sourdough, Bananas and 13 more · anything you’ve ever got',
        );
        await expect(notList.getByRole('button')).toHaveText([
          /^For later/,
          /^Got recently/,
          /^Bought before/,
          /^Staples/,
        ]);
        await fits(page, notList);
        await row.click();
        await expect(bought(page)).toBeVisible();
      });

      test(`[MEAL-32-f][US-725] Bought before open: most bought first, Add, On the list and Add back, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&open=bought`);
        await expect(rows(page)).toHaveCount(10);
        await expect(rows(page).first()).toContainText('Milk · Kirkland');
        await expect(rows(page).first()).toContainText('Last got Wed, Oct 14 · 14 times · Costco');
        await expect(rows(page).first()).toContainText('On the list');
        // [NFR-13-t] Milk ×2 with a space, and On the list at the row's end, beside the words.
        await expect(rows(page).first()).toContainText('Milk · Kirkland ×2');
        // Read at rest and in one frame, so a sheet still springing open can't skew it.
        await sheetsSettled(page);
        const beside = await rows(page)
          .first()
          .evaluate((li) => {
            const words = li.querySelector('.fw-cell__text')!.getBoundingClientRect();
            const onList = li.querySelector('.fw-groc__onlist')!.getBoundingClientRect();
            return onList.top < words.bottom;
          });
        expect(beside).toBe(true);
        const butter = rows(page).filter({ hasText: 'Butter' });
        await expect(butter).toContainText('Last got a week ago · 5 times · Costco');
        await expect(butter.getByRole('button', { name: 'Add Butter to the list' })).toBeVisible();
        await bought(page).getByRole('button', { name: 'Show all 16' }).click();
        await expect(rows(page)).toHaveCount(16);
        const coconut = rows(page).filter({ hasText: 'Coconut water' });
        await expect(coconut).toContainText('For later · 3 times · Costco');
        await expect(coconut.getByRole('button', { name: 'Add back Coconut water' })).toBeVisible();
        await fits(page, bought(page));
        await contrastOk(page);
      });

      test(`[MEAL-32-f][US-725] Bought before searched, in ${theme}`, async ({ page }) => {
        await open(page, `/dev/groceries?theme=${theme}&open=bought`);
        await bought(page)
          .getByRole('searchbox', { name: 'Find something bought before' })
          .fill('pa');
        await expect(rows(page)).toHaveText([/Pasta/, /Paper towels/, /Paprika/]);
        await bought(page).getByRole('searchbox').fill('kale');
        await expect(bought(page).getByRole('status')).toHaveText(
          'Nothing bought before matches “kale”.',
        );
        await contrastOk(page);
      });

      test(`[MEAL-32-f][US-725] after Add, the notice with Undo, in ${theme}`, async ({ page }) => {
        await open(page, `/dev/groceries?theme=${theme}&bought=added`);
        const banner = page.getByRole('status').filter({ hasText: 'Added Paprika' });
        await expect(banner).toContainText('Added Paprika to Pantry, at Kroger, as last time.');
        await expect(
          banner.getByRole('button', { name: 'Undo: take Paprika off the list' }),
        ).toBeVisible();
        // The notice and its Undo are in view; the sheet opens again from its row.
        await expect(bought(page)).toBeHidden();
        await page
          .getByRole('region', { name: 'Not on the list' })
          .getByRole('button', { name: 'Bought before' })
          .click();
        await bought(page).getByRole('searchbox').fill('paprika');
        await expect(rows(page)).toHaveCount(1);
        await expect(rows(page)).toContainText('On the list');
        await contrastOk(page);
      });

      test(`[MEAL-32-f][US-725] the add field recalls past things as it is typed, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&typed=pap`);
        const recall = page.locator('#add').getByRole('group', { name: 'Bought before' });
        await expect(recall.getByRole('listitem')).toHaveText([
          /Paper towels · Kirkland Signature\s*On the list/,
          /Paprika\s*Last got 6 weeks ago · Kroger/,
        ]);
        await expect(
          recall.getByRole('button', { name: 'Add Paprika as last time' }),
        ).toBeVisible();
        await expect(recall.getByRole('button', { name: /Paper towels/ })).toHaveCount(0);
        await expect(recall).toContainText('Or press Add for “pap” as you typed it');
        await fits(page, '#add .fw-groc__recall');
        await contrastOk(page);
      });

      test(`[MEAL-32-f][US-725] Home's add field recalls them too, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/home?theme=${theme}&typed=pap`);
        const recall = page.locator('.fw-quick__add').getByRole('group', { name: 'Bought before' });
        await expect(
          recall.getByRole('button', { name: 'Add Paprika as last time' }),
        ).toBeVisible();
        await fits(page, '.fw-quick__add .fw-groc__recall');
        await contrastOk(page);
      });

      test(`[MEAL-33-i][US-726] Got recently: Add again for what was got before today, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&open=got`);
        const got = sheet(page, 'Got recently');
        await expect(got.getByRole('button', { name: 'Add Foil again' })).toBeVisible();
        await expect(got.getByRole('button', { name: /^Untick / })).toHaveCount(0);
        await open(page, `/dev/groceries?theme=${theme}&did=added-again`);
        await expect(page.getByText('Back on the list. It still counts as bought.')).toBeVisible();
        await open(page, `/dev/groceries?theme=${theme}&open=got`);
        await fits(page, sheet(page, 'Got recently'));
        await contrastOk(page);
      });

      test(`[MEAL-33-g][US-726] Staples by rhythm: 3 buys in 90 days, up to 2 skips, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&open=staples`);
        const staples = sheet(page, 'Staples');
        await expect(staples).toContainText(
          'A staple has 3 buys in 90 days at a steady rhythm, seen at least twice, with up to 2 skipped rhythms.',
        );
        await expect(
          staples.getByRole('list', { name: 'Learned' }).getByRole('listitem').filter({
            hasText: 'Butter',
          }),
        ).toContainText('Every 9 days · Running low');
        await expect(staples).toContainText('Strawberries (no steady rhythm yet)');
        await fits(page, staples);
        await contrastOk(page);
      });
    }
  });
}
