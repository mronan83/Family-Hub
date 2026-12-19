import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';
import { sheetsSettled } from './test';

// [PTS-08][D-147] The household points register (WP-115) on its /dev page: the demo family on Tuesday,
// Oct 27, 2026, made up, no database, its entries filtered as points_register() filters them. Every
// filter is a link or a GET form, so each step waits on the address and the rows it brings, after
// React has taken the page over (D-110). Rewards' Points card and payouts, and a child's Points, on
// their own /dev pages. In Chrome, as an iPhone and as Safari on a Mac (e2e/ui.config.ts).

const REGISTER = '/dev/rewards/points';
const ALL_DONE = 'f3000000-0000-4000-8000-000000000001';

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

const entries = (page: Page) => page.locator('li.fw-ledger');
const entry = (page: Page, what: string) => entries(page).filter({ hasText: what });

test('[PTS-08-l][US-1110] the register as drawn: every entry newest first under days, each with who, when, what, its type, who issued it and the amount', async ({
  page,
}) => {
  await open(page, REGISTER);
  await expect(page.getByRole('heading', { level: 1, name: 'Points register' })).toBeVisible();
  await expect(page.locator('.fw-register__total')).toHaveText(
    /^95 entries · \+\d+ · −\d+ · net \+\d+$/,
  );
  const days = page.locator('.fw-register .fw-group__title');
  await expect(days.first()).toHaveText('Today · 5');
  await expect(days.nth(1)).toHaveText('Yesterday · 5');
  await expect(entries(page).first()).toContainText('Feed the dog');
  await expect(entries(page).first()).toContainText('Earned Leo · 6:58 pm · done');
  await expect(entries(page).first().locator('.fw-ledger__amt')).toHaveText('+5');
  await expect(entry(page, 'Movie night')).toContainText('Spent Maya · 6:40 pm · approved by Alex');
  await expect(entry(page, 'Movie night').locator('.fw-ledger__amt')).toHaveText('−100');
  await expect(entry(page, 'Helped carry the groceries')).toContainText(
    'By hand Maya · 4:15 pm · by Sam',
  );
  await expect(entry(page, '7 good days in a row')).toContainText(
    'Bonus Maya · 2:05 am · paid automatically',
  );
  await expect(entry(page, 'Reached Read 5 books')).toContainText(
    'Goal payout Maya · 7:31 pm · goal Read 5 books',
  );
  await expect(entry(page, 'Pick the dinner')).toContainText(
    'Refunded Leo · 5:20 pm · cancelled by Sam',
  );
  // [PTS-08-c] Sam's private item, which Alex may not see.
  await expect(entry(page, 'A private item')).toContainText('Earned Leo · 7:02 pm · done');
  // A bonus's name opens the register filtered to it.
  await expect(
    entry(page, '7 good days in a row').getByRole('link', { name: '7 good days in a row' }),
  ).toHaveAttribute('href', /\?rule=f3000000-0000-4000-8000-000000000002$/);
  // Nothing wider than the screen, and every word readable.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
});

// The Filters column and Rewards' Points group are a laptop's; a phone has rows that open sheets (below).
test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test('[PTS-08-l] a child’s chip, a type, the dates and a bonus filter it; Clear and ✕ undo them', async ({
    page,
  }) => {
    await open(page, REGISTER);
    await test.step('a child’s chip', async () => {
      await page.getByRole('button', { name: 'Maya' }).click();
      await expect(page).toHaveURL(/\?who=f1000000-0000-4000-8000-000000000001$/);
      await expect(page.getByRole('button', { name: 'Maya' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(entries(page).filter({ hasText: ' Leo · ' })).toHaveCount(0);
      await expect(entry(page, 'Movie night')).toBeVisible();
    });
    await test.step('a type, in the Filters beside the list (D-168 (7))', async () => {
      await page
        .getByRole('list', { name: 'Type' })
        .getByRole('button', { name: 'By hand' })
        .click();
      await expect(page).toHaveURL(/who=f1000000-0000-4000-8000-000000000001&type=adjustment/);
      await expect(
        page.getByRole('list', { name: 'Type' }).getByRole('button', { name: 'By hand' }),
      ).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('list', { name: 'Type' }).getByRole('button', { name: 'Spent' }).click();
      await expect(page).toHaveURL(/type=adjustment,spend/);
      await expect(page.locator('.fw-register__total')).toHaveText(
        '4 entries · +10 · −155 · net −145',
      );
      await expect(entries(page)).toHaveCount(4);
    });
    await test.step('the dates, in the household’s own days', async () => {
      await page.getByRole('textbox', { name: 'From', exact: true }).fill('2026-10-20');
      await page.getByRole('textbox', { name: 'To', exact: true }).fill('2026-10-27');
      await page.getByRole('button', { name: 'Show these days' }).click();
      await expect(page).toHaveURL(/from=2026-10-20&to=2026-10-27/);
      await expect(page.locator('.fw-register__total')).toHaveText(
        '3 entries · +10 · −140 · net −130',
      );
      await page.getByRole('link', { name: 'Any day' }).click();
      await expect(page).not.toHaveURL(/from=/);
      await expect(entries(page)).toHaveCount(4);
    });
    await test.step('Clear', async () => {
      await page.locator('.fw-sidecols__side').getByRole('link', { name: 'Clear' }).click();
      await expect(page).not.toHaveURL(/type=/);
      await page.getByRole('group', { name: 'Whose' }).getByRole('link', { name: 'Clear' }).click();
      await expect(page).toHaveURL(new RegExp(`${REGISTER}$`));
      await expect(page.locator('.fw-register__total')).toContainText('95 entries');
    });
    await test.step('a bonus, and its ✕', async () => {
      await entry(page, 'Everything done')
        .first()
        .getByRole('link', { name: 'Everything done' })
        .click();
      await expect(page).toHaveURL(new RegExp(`\\?rule=${ALL_DONE}$`));
      await expect(page.locator('.fw-register__total')).toHaveText(
        /^Paid \d+ times · \+\d+ · Maya \d+ times, Leo \d+ · latest today$/,
      );
      await expect(entries(page).filter({ hasNotText: 'Everything done' })).toHaveCount(0);
      // [D-168 (7)] Bonus is a row with the chosen bonus; its sheet has Every bonus.
      const side = page.locator('.fw-sidecols__side');
      await side
        .getByRole('button', { name: /^Bonus 5 points for each day with everything done/ })
        .click();
      await page
        .getByRole('dialog', { name: 'Bonus' })
        .getByRole('link', { name: 'Every bonus' })
        .click();
      await expect(page).toHaveURL(new RegExp(`${REGISTER}#more-filters$`));
    });
  });

  test('[PTS-08-k] Show older adds the next 50 below, until the first entry', async ({ page }) => {
    await open(page, REGISTER);
    await expect(entries(page)).toHaveCount(50);
    await expect(page.getByText('50 of 95 shown')).toBeVisible();
    const fiftieth = await entries(page).nth(49).getAttribute('id');
    await page.getByRole('link', { name: 'Show older' }).click();
    await expect(page).toHaveURL(/\?older=1#e-/);
    await expect(entries(page)).toHaveCount(95);
    // The 50 already seen stay where they were, with the next ones after them.
    await expect(entries(page).nth(49)).toHaveAttribute('id', fiftieth!);
    await expect(page.getByRole('link', { name: 'Show older' })).toHaveCount(0);
  });

  test('[PTS-08-m] Rewards’ Points card, each bonus’s payouts and a child’s Points open the register', async ({
    page,
  }) => {
    await open(page, '/dev/rewards?bonus=archive');
    const card = page.locator('section', {
      has: page.getByRole('heading', { name: 'Points', exact: true }),
    });
    await expect(card.getByRole('list', { name: 'Balances' })).toContainText('Maya');
    await expect(card.getByRole('link', { name: /^Points register/ })).toHaveAttribute(
      'href',
      '/admin/rewards/points',
    );
    const bonuses = page.getByRole('list', { name: 'Bonus points' });
    await expect(bonuses.locator('[data-bonus="b1"]')).toContainText('Paid once, today · See it');
    await expect(bonuses.locator('[data-bonus="b2"]')).toContainText(
      'Paid 14 times, latest yesterday · See them',
    );
    await expect(bonuses.getByRole('link', { name: /^See them:/ })).toHaveAttribute(
      'href',
      '/admin/rewards/points?rule=b2',
    );

    await open(page, '/dev/members?page=member&adjusted=5');
    await expect(page.getByRole('link', { name: /^All of Maya’s points/ }).first()).toHaveAttribute(
      'href',
      /^\/admin\/rewards\/points\?who=f2000000-0000-4000-8000-0000000000\d\d$/,
    );
  });
});

test('[PTS-08-l] on a phone, the chosen days are written whole, as the mockup wraps them', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(
    page,
    `${REGISTER}?who=f1000000-0000-4000-8000-000000000001&type=adjustment,spend&from=2026-10-01&to=2026-10-31`,
  );
  // The filters are set, so the Filters sheet comes back open (D-168 (7)).
  const words = page
    .getByRole('dialog', { name: 'Filters' })
    .locator('.fw-register__dates .fw-pick__words');
  await expect(words).toHaveText(['Thu, Oct 1, 2026', 'Sat, Oct 31, 2026']);
  // Nothing cut off: each date's words fit their field.
  const cut = await words.evaluateAll((els) =>
    els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
  );
  expect(cut).toEqual([]);
});

test('[PTS-08-n][PTS-12-e] on a phone: ‹ Rewards and + in the bar, a Filters row that opens a sheet, entries grouped by day', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, REGISTER);
  await expect(page.getByRole('link', { name: 'Rewards' }).first()).toHaveAttribute(
    'href',
    '/admin/rewards',
  );
  await expect(page.getByRole('group', { name: 'Whose' }).getByRole('button')).toHaveCount(2);
  const row = page.getByRole('list', { name: 'Filters' }).getByRole('button', { name: /^Filters/ });
  await expect(row).toContainText('Every type · any day · every bonus');
  await expect(page.getByRole('list', { name: 'Type' })).toBeHidden();
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheetsSettled(page);
  await expect(sheet.getByRole('list', { name: 'Type' }).getByRole('button')).toHaveCount(9);
  await sheet.getByRole('button', { name: 'Spent' }).click();
  await expect(page).toHaveURL(/type=spend/);
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await expect(
    page.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: 'Clear' }),
  ).toBeVisible();
  await page
    .getByRole('dialog', { name: 'Filters' })
    .getByRole('button', { name: 'Close' })
    .click();
  // The amount sits at each row's end; a points taken away in plum.
  await expect(entries(page).first().locator('.fw-amount--neg')).toHaveText('−100');
  // [PTS-12-e] + opens Change points with Whose as faces first.
  await page.getByRole('button', { name: 'Change points' }).click();
  const change = page.getByRole('dialog', { name: 'Change points' });
  await sheetsSettled(page);
  const form = change.getByRole('form', { name: 'Change points' });
  await expect(form.getByRole('group', { name: 'Whose' }).getByRole('radio')).toHaveCount(2);
  await form.getByText('Leo', { exact: true }).click();
  await expect(change.getByRole('form', { name: 'Change Leo’s points' })).toBeVisible();
  await expect(change.locator('input[name="back"]')).toHaveValue(REGISTER);
  await expect(change.getByRole('button', { name: 'Add', exact: true })).toHaveAttribute(
    'form',
    'points-form-register',
  );
});
