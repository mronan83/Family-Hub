import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, test, type Page } from './test';

// [MEAL-21][US-716] Staples by how often they run out (WP-106, D-138 (7), D-150), on the made-up demo
// family on Sun, Oct 18, no database: Groceries' Running low? (Butter, Trash bags and Cereal due,
// with Add and Not now), after Add (Butter on the list as a staple, with Undo) and after Not now;
// Staples (learned, still learning, not suggested); nothing due; and Home's "3 running low ·
// Review". On a phone and a laptop, Day and Evening; in Chrome, as an iPhone in WebKit and as Safari
// on a Mac (e2e/ui.config.ts). Adding for real runs against the database in e2e/tests/staples.spec.ts.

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

/** Nothing wider than the screen, and a fold's buttons 44 px tall at least. */
async function fits(page: Page, fold: Locator) {
  // A sheet that is still opening is measured once it has settled (WP-134).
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
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await fold.evaluate((c) =>
    [...c.querySelectorAll('button, summary')]
      .filter((b) => b.getBoundingClientRect().height < 44)
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

/**
 * [NFR-13-p] Running low?: on a phone the sheet behind "3 running low?" (opened here), on a laptop
 * the group in the column beside the list (WP-134, D-166 (2)).
 */
async function openLow(page: Page) {
  if (page.viewportSize()!.width < 900) {
    await page
      .getByRole('region', { name: 'Waiting for you' })
      .getByRole('button', { name: /running low\?/ })
      .click();
    return page.getByRole('dialog', { name: 'Running low?' });
  }
  return page.getByRole('region', { name: /^Running low\?/ });
}
/** [NFR-13-t] Staples: a row at the list's end and the sheet behind it (D-166 (5)). */
const staplesRow = (page: Page) =>
  page.getByRole('region', { name: 'Not on the list' }).getByRole('button', { name: 'Staples' });
const staples = (page: Page) => page.getByRole('dialog', { name: 'Staples' });

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`staples on ${device}`, () => {
    test.use({ viewport: { width, height } });

    for (const theme of ['day', 'evening'] as const) {
      test(`[MEAL-21-g][US-716][NFR-13-p] Running low? with Add and Not now, after Asked for, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}`);
        const low = await openLow(page);
        const rows = low.getByRole('list', { name: 'Running low' }).getByRole('listitem');
        await expect(rows).toHaveCount(3);
        await expect(rows.nth(0)).toContainText('Butter · Kirkland');
        await expect(rows.nth(0)).toContainText(
          'Usually every 9 days · last got Fri, Oct 9 · Costco',
        );
        await expect(rows.nth(1)).toContainText('Trash bags · Kirkland Signature');
        await expect(rows.nth(2)).toContainText('Cereal');
        await expect(rows.nth(2)).toContainText(
          'Usually every week · last got Mon, Oct 12 · Kroger',
        );
        await expect(
          rows.nth(0).getByRole('button', { name: 'Add Butter to the list' }),
        ).toBeVisible();
        await expect(rows.nth(0).getByRole('button', { name: 'Not now: Butter' })).toBeVisible();
        await expect(low).toContainText('Nothing is added by itself.');
        await fits(page, low);
        await contrastOk(page);
      });

      test(`[MEAL-21-g] Staples: learned, still learning, not suggested, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}`);
        await expect(staplesRow(page)).toContainText(
          '8 learned · 7 still learning · 1 not suggested',
        );
        await open(page, `/dev/groceries?theme=${theme}&open=staples`);
        const learned = staples(page).getByRole('list', { name: 'Learned' }).getByRole('listitem');
        await expect(learned).toHaveCount(8);
        await expect(learned.filter({ hasText: 'Butter' })).toContainText(
          'Every 9 days · Running low',
        );
        await expect(learned.filter({ hasText: 'Coffee' })).toContainText(
          'Every 2 weeks · Due Oct 29',
        );
        await expect(learned.filter({ hasText: 'Milk' })).toContainText(
          'Every 5 days · On the list',
        );
        await expect(
          learned.filter({ hasText: 'Milk' }).getByRole('button', { name: 'Don’t suggest: Milk' }),
        ).toBeVisible();
        await expect(staples(page)).toContainText(
          'Coconut water (every 3 weeks, seen once: one more on time makes it a staple) · Pasta (every 9 days, seen once: one more on time makes it a staple) · Strawberries (no steady rhythm yet) · and 4 more',
        );
        const off = staples(page)
          .getByRole('list', { name: 'Not suggested' })
          .getByRole('listitem');
        await expect(off).toContainText('Birthday candles');
        await expect(off).toContainText('You chose Don’t suggest on Sep 12');
        await expect(
          off.getByRole('button', { name: 'Suggest again: Birthday candles' }),
        ).toBeVisible();
        await fits(page, staples(page));
        await contrastOk(page);
      });

      test(`[MEAL-21-g] after Add and after Not now, in ${theme}`, async ({ page }) => {
        await open(page, `/dev/groceries?theme=${theme}&staple=added`);
        const banner = page.getByRole('status').filter({ hasText: 'Added Butter' });
        await expect(banner).toContainText('Added Butter · Kirkland to Dairy & Eggs, at Costco.');
        await expect(
          banner.getByRole('button', { name: 'Undo: take Butter off the list' }),
        ).toBeVisible();
        const low = await openLow(page);
        await expect(
          low.getByRole('list', { name: 'Running low' }).getByRole('listitem'),
        ).toHaveCount(2);
        if (width < 900) await low.getByRole('button', { name: 'Close' }).click();
        await expect(page.locator('.fw-groc__list')).toContainText('Butter · Kirkland');
        await open(
          page,
          `/dev/groceries?theme=${theme}&did=staple-not-now&name=Butter&until=2026-10-27`,
        );
        await expect(page.getByText('Butter won’t be suggested until Oct 27.')).toBeVisible();
        await contrastOk(page);
      });

      test(`[MEAL-21-g][NFR-13-n] with nothing due, Running low? isn't counted, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}&state=empty`);
        await expect(page.getByRole('button', { name: /running low\?/ })).toHaveCount(0);
        if (width >= 900)
          await expect(page.getByRole('region', { name: /^Running low\?/ })).toContainText(
            'Nothing is due.',
          );
        await expect(staplesRow(page)).toContainText('0 learned · 0 still learning');
      });

      test(`[MEAL-21-g] Home’s Groceries card says 3 running low, with Review, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/home?theme=${theme}`);
        // [NFR-13-k] A row of Home's Groceries group, its place at its end (WP-133, D-165 (9)).
        const card = page.getByRole('list', { name: 'Groceries' });
        await expect(card.getByRole('link', { name: '3 running low Review' })).toHaveAttribute(
          'href',
          '/admin/groceries?open=low',
        );
        await open(page, `/dev/home?theme=${theme}&groceries=empty`);
        await expect(page.getByRole('list', { name: 'Groceries' })).not.toContainText(
          'running low',
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });
    }
  });
}
