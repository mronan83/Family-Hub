import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, test, type Page } from './test';

// [MEAL-22][MEAL-30][US-717][US-723] The children's asks in the admin app (WP-107, D-149), on the made-up
// demo family, no database: Groceries' Asked for (Maya's popcorn and Leo's orange juice wait, with
// Add it, Not this time and Add all), each child's "Wait for a grown-up's OK" (in List settings on
// the redesign, D-166 (3): a sheet on a phone, the column beside the list on a laptop, WP-134), Got
// recently saying who got a thing at the board, and Home's Needs you line. On a phone and a laptop,
// Day and Evening; in Chrome, as an iPhone in WebKit and as Safari on a Mac (e2e/ui.config.ts). Adding
// for real runs signed in against the database in e2e/tests/board-grocery-asks.spec.ts.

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

/** Nothing wider than the screen, and the buttons in `box` 44 px tall at least. */
async function fits(page: Page, box: Locator) {
  // A sheet that is still opening is measured once it has settled.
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
  const small = await box.evaluate((c) =>
    [...c.querySelectorAll('button, summary')]
      .filter((b) => b.getBoundingClientRect().height < 44)
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

/**
 * [NFR-13-p] Asked for: on a phone the sheet behind "2 asked for" (opened here), on a laptop the
 * group in the column beside the list (D-166 (2)).
 */
async function openAsked(page: Page) {
  if (page.viewportSize()!.width < 900) {
    await page
      .getByRole('region', { name: 'Waiting for you' })
      .getByRole('button', { name: /2 asked for/ })
      .click();
    return page.getByRole('dialog', { name: 'Asked for' });
  }
  return page.getByRole('region', { name: /^Asked for/ });
}

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`grocery asks on ${device}`, () => {
    test.use({ viewport: { width, height } });
    const phone = width < 900;

    for (const theme of ['day', 'evening'] as const) {
      test(`[MEAL-22-i][NFR-13-p][NFR-16-y] Asked for with Add it, Not this time, Add all and each child’s OK, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/groceries?theme=${theme}`);
        const box = await openAsked(page);
        await expect(box).toBeVisible();
        if (!phone) await expect(box).toContainText('2 waiting');
        const asks = box.getByRole('list', { name: 'Asks waiting' }).getByRole('listitem');
        await expect(asks).toHaveCount(2);
        await expect(asks.nth(0)).toContainText('Popcorn');
        await expect(asks.nth(0)).toContainText('Maya asked at the Kitchen board');
        await expect(asks.nth(1)).toContainText('Orange juice · Kirkland');
        await expect(
          asks.nth(0).getByRole('button', { name: 'Add Popcorn to the list' }),
        ).toBeVisible();
        await expect(
          asks.nth(1).getByRole('button', { name: 'Not this time: Orange juice, Leo’s ask' }),
        ).toBeVisible();
        // Add all: on the sheet's bar on a phone, at the group's heading on a laptop.
        await expect(box.getByRole('button', { name: /^Add all/ })).toBeVisible();
        await expect(box).toContainText('Maya’s and Leo’s asks wait for your OK.');
        await fits(page, box);
        await contrastOk(page);
        // [NFR-13-s] Each child's OK is in List settings (D-166 (3)).
        if (phone) await box.getByRole('button', { name: 'Close' }).click();
        await page.getByRole('button', { name: 'List settings' }).click();
        const settings = page.getByRole('dialog', { name: 'List settings' });
        const oks = settings.getByRole('region', { name: 'Wait for a grown-up’s OK' });
        await expect(oks.getByRole('switch')).toHaveCount(2);
        await expect(
          oks.getByRole('switch', { name: 'Maya’s asks wait for a grown-up’s OK' }),
        ).toHaveAttribute('aria-checked', 'true');
        await fits(page, settings);
        await contrastOk(page);
      });
    }

    test('[MEAL-22-i][NFR-13-p] Home’s Needs you counts the grocery asks and opens Asked for', async ({
      page,
    }) => {
      await open(page, '/dev/home?asks=1');
      const needs = page.getByRole('list', { name: 'Needs you' });
      const line = needs.getByRole('listitem').filter({ hasText: '2 grocery asks wait for you' });
      await expect(line).toHaveCount(1);
      await expect(line.getByRole('link', { name: /Review/ })).toHaveAttribute(
        'href',
        '/admin/groceries?open=asked',
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await contrastOk(page);
    });

    test('[MEAL-30-c] Got recently says who got a thing at the board', async ({ page }) => {
      await open(page, '/dev/groceries?open=got');
      const got = page.getByRole('dialog', { name: 'Got recently' }).getByRole('list', {
        name: 'Got recently',
      });
      await expect(got.getByRole('listitem').filter({ hasText: 'Coffee' })).toContainText(
        'by Sam at the Kitchen board',
      );
    });
  });
}
