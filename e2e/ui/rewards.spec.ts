import AxeBuilder from '@axe-core/playwright';
import { expect, sheetsSettled, test, type Page } from './test';

// [PTS-03][PTS-04][PTS-05] Rewards for a parent on /dev/rewards: a made-up family, no database. On the
// redesign (WP-136, D-168): what waits first, the shop as rows, and Points, Bonus points and Lately as
// rows that open sheets on a phone and a column beside the list on a laptop. The same page runs
// signed in against the database in e2e/tests/rewards.spec.ts.

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

async function hydrated(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1280, height: 800 };

for (const [device, viewport] of [
  ['phone', PHONE],
  ['laptop', LAPTOP],
] as const) {
  test.describe(`on a ${device}`, () => {
    test.use({ viewport });
    for (const theme of ['day', 'evening'] as const) {
      test(`[PTS-03-f][NFR-11] fits a ${device} in ${theme}: no sideways scroll, 44 px controls, AA contrast`, async ({
        page,
      }) => {
        await page.goto(`/dev/rewards?theme=${theme}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
          viewport.width,
        );
        const small = await page.evaluate(() =>
          [...document.querySelectorAll('main button, main a.fw-cell__hit, main a.fw-pagebar__btn')]
            .filter((b) => b.getClientRects().length > 0 && b.getBoundingClientRect().height < 44)
            .map((b) => b.getAttribute('aria-label') ?? b.textContent),
        );
        expect(small).toEqual([]);
        await contrastOk(page);
      });
    }
  });
}

test('[PTS-04-c][US-1105] what waits first: Asked for, oldest first, Approve filled and Not this time as text; To give with Given and ⋯', async ({
  page,
}) => {
  await page.goto('/dev/rewards');
  await expect(page.getByRole('heading', { name: 'Asked for · 2' })).toBeVisible();
  const asked = page.getByRole('list', { name: 'Asked for' });
  await expect(asked.getByRole('listitem')).toHaveCount(2);
  await expect(asked.getByRole('listitem').first()).toContainText('Maya: Movie night');
  await expect(asked.getByRole('listitem').first()).toContainText('has 120');
  const approve = asked.getByRole('button', { name: 'Approve Pick the dinner for Leo' });
  await expect(approve).toHaveClass(/fw-btn--primary/);
  await expect(
    asked.getByRole('button', { name: 'Not this time: Pick the dinner for Leo' }),
  ).toHaveClass(/fw-btn--ghost/);
  const give = page.getByRole('list', { name: 'To give' });
  await expect(give.getByRole('button', { name: 'Mark Ice cream trip given to Maya' })).toHaveClass(
    /fw-btn--primary/,
  );
  // [D-168 (3)] Cancel and refund isn't on the row: it is under ⋯.
  await expect(
    give.getByRole('button', { name: 'Cancel Ice cream trip for Maya and refund' }),
  ).toBeHidden();
  await expect(
    give.getByRole('button', { name: 'More for Ice cream trip for Maya' }),
  ).toBeVisible();
  // Only Approve and Given are filled on the page (one button hierarchy, D-168 (1)).
  const filled = await page
    .locator('main .fw-btn--primary')
    .evaluateAll((els) =>
      els.filter((e) => e.getClientRects().length > 0).map((e) => e.textContent),
    );
  expect(filled).toEqual(['Approve', 'Approve', 'Given', 'Given']);
});

test('[PTS-04-d][RWD-13] To give’s ⋯: what was approved, and Cancel and refund in red saying what it does', async ({
  page,
}) => {
  await hydrated(page, '/dev/rewards');
  await page.getByRole('button', { name: 'More for Ice cream trip for Maya' }).click();
  const sheet = page.getByRole('dialog', { name: 'Ice cream trip for Maya' });
  await sheetsSettled(page);
  await expect(sheet).toContainText('40 points spent');
  const cancel = sheet.getByRole('button', { name: 'Cancel Ice cream trip for Maya and refund' });
  await expect(cancel).toHaveAttribute('value', 'cancel:a3');
  await expect(cancel).toContainText('Maya gets the 40 points back');
  await expect(sheet.locator('.fw-cell--danger')).toHaveCount(1);
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toBeHidden();
  // A goal's reward spent nothing: Cancel, no refund.
  await page.getByRole('button', { name: 'More for Pick the dinner for Leo' }).click();
  const goal = page.getByRole('dialog', { name: 'Pick the dinner for Leo' });
  await expect(
    goal.getByRole('button', { name: 'Cancel Pick the dinner for Leo', exact: true }),
  ).toHaveAttribute('value', 'cancel:a6');
  await expect(goal).toContainText('Reached Tidy week · no points spent');
});

test('[PTS-03-e][PTS-06][US-1103] the shop as rows to each reward, its cost, limit and who is saving; + to add; Archived a row with Put back', async ({
  page,
}) => {
  await hydrated(page, '/dev/rewards');
  const shop = page.getByRole('list', { name: 'The shop' });
  // Four rewards, then Archived as the shop's last row (D-168).
  await expect(shop.getByRole('listitem')).toHaveCount(5);
  await expect(shop.getByRole('listitem').last()).toContainText('1 · Old prize');
  await expect(shop.getByRole('link', { name: 'Edit Pick the dinner' })).toHaveAttribute(
    'href',
    '/admin/rewards/r3',
  );
  await expect(shop.getByRole('listitem').filter({ hasText: 'Pick the dinner' })).toContainText(
    '30 points · 1 left',
  );
  await expect(shop.getByRole('listitem').filter({ hasText: 'Ice cream trip' })).toContainText(
    'once a week',
  );
  await expect(shop.getByRole('listitem').filter({ hasText: 'Stay up late' })).toContainText(
    'not in the shop now',
  );
  await expect(shop.getByRole('listitem').filter({ hasText: 'Movie night' })).toContainText(
    'Maya is saving for it',
  );
  await expect(page.getByRole('link', { name: 'Add a reward', exact: true })).toHaveAttribute(
    'href',
    '/admin/rewards/new',
  );
  await expect(page.getByRole('link', { name: 'Add a reward to the shop' })).toHaveAttribute(
    'href',
    '/admin/rewards/new',
  );
  await page.getByRole('button', { name: /^Archived(?! bonuses)/ }).click();
  const archived = page.getByRole('dialog', { name: 'Archived rewards' });
  await expect(archived.getByRole('list', { name: 'Archived rewards' })).toContainText('Old prize');
  await expect(archived.getByRole('button', { name: 'Put Old prize back' })).toBeVisible();
});

test.describe('on a laptop', () => {
  test.use({ viewport: LAPTOP });

  test('[PTS-05-b][US-1107] Bonus points beside the list: each bonus with its switch and ⋯, Pay bonuses now, Archived bonuses', async ({
    page,
  }) => {
    await hydrated(page, '/dev/rewards');
    const rules = page.getByRole('list', { name: 'Bonus points' });
    // Two bonuses, then Pay bonuses now and Archived bonuses as the card's last rows (D-168).
    await expect(rules.locator('li.fw-bonusrow')).toHaveCount(2);
    await expect(rules.getByRole('listitem')).toHaveCount(4);
    await expect(
      rules.getByRole('switch', { name: '20 points for 7 good days in a row' }),
    ).toHaveAttribute('aria-checked', 'true');
    const off = rules.getByRole('switch', { name: '5 points for each day with everything done' });
    await expect(off).toHaveAttribute('aria-checked', 'false');
    await expect(off).toHaveAttribute('value', 'on:b2');
    await expect(rules.getByRole('listitem').first()).toContainText('Counts from Thu, Oct 1');
    await rules
      .getByRole('button', { name: 'More for 20 points for 7 good days in a row' })
      .click();
    const more = page.getByRole('dialog', { name: '20 points for 7 good days in a row' });
    await sheetsSettled(page);
    await expect(more.getByRole('link', { name: /See it in the register/ })).toHaveAttribute(
      'href',
      '/admin/rewards/points?rule=b1',
    );
    await expect(
      more.getByRole('button', { name: 'Archive: 20 points for 7 good days in a row' }),
    ).toHaveAttribute('value', 'archive:b1');
    await more.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('button', { name: /Pay bonuses now/ })).toBeVisible();
    await page.getByRole('button', { name: /^Archived bonuses/ }).click();
    await expect(page.getByRole('list', { name: 'Archived bonuses' })).toContainText(
      '2 points for 3 good days in a row',
    );
  });

  test('[PTS-04][PTS-05] Lately beside the list: what was given and what wasn’t', async ({
    page,
  }) => {
    await page.goto('/dev/rewards');
    const lately = page.getByRole('list', { name: 'Lately' });
    await expect(lately).toContainText('Given');
    await expect(lately).toContainText('Not this time');
  });

  test('[PTS-01-c][PTS-12-e] a child’s balance opens their Points: Change points and Give a penalty as pages with Back, the latest, the register', async ({
    page,
  }) => {
    await hydrated(page, '/dev/rewards');
    await page.getByRole('button', { name: 'Maya’s points: 120 points' }).click();
    const sheet = page.getByRole('dialog', { name: 'Maya’s points' });
    await sheetsSettled(page);
    await expect(sheet.locator('.fw-balance')).toContainText('120');
    const entries = sheet.getByRole('list', { name: 'Maya’s points', exact: true });
    await expect(entries.getByRole('listitem').first()).toContainText('Make bed');
    await expect(entries.getByRole('listitem').first().locator('.fw-amount')).toHaveText('+5');
    await expect(entries.locator('.fw-amount--neg')).toHaveText(['−60']);
    await expect(sheet.getByRole('link', { name: /All of Maya’s points/ })).toHaveAttribute(
      'href',
      /who=f1000000-0000-4000-8000-000000000001/,
    );
    await sheet.getByRole('button', { name: 'Change Maya’s points' }).click();
    const change = page.getByRole('dialog', { name: 'Change Maya’s points' });
    const form = change.getByRole('form', { name: 'Change Maya’s points' });
    await expect(form.getByRole('radio', { name: 'Add' })).toBeChecked();
    await expect(change.getByRole('button', { name: 'Add points for Maya' })).toBeVisible();
    await form.getByText('Take away', { exact: true }).click();
    await expect(change.getByRole('button', { name: 'Take away points from Maya' })).toBeVisible();
    await expect(form).toContainText('Shown with the points in Maya’s history on the board');
    await expect(form.locator('input[name="back"]')).toHaveValue('/dev/rewards');
    await change.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Give Maya a penalty' }).click();
    const give = page.getByRole('dialog', { name: 'Give a penalty' });
    await expect(give.getByRole('form', { name: 'Give a penalty' })).toBeVisible();
    await expect(give.getByRole('button', { name: 'Give' })).toBeVisible();
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE });

  test('[PTS-05-b][PTS-01-c] Points, Bonus points and Lately are rows at the end that open sheets', async ({
    page,
  }) => {
    await hydrated(page, '/dev/rewards');
    const more = page.getByRole('list', { name: 'More on Rewards' });
    await expect(more.getByRole('button', { name: /^Points/ })).toContainText('Maya 120 · Leo 64');
    await more.getByRole('button', { name: /^Bonus points/ }).click();
    const bonus = page.getByRole('dialog', { name: 'Bonus points' });
    await sheetsSettled(page);
    await expect(bonus.getByRole('switch')).toHaveCount(2);
    await bonus.getByRole('button', { name: 'Close' }).click();
    await expect(bonus).toBeHidden();
    await more.getByRole('button', { name: /^Lately/ }).click();
    await expect(page.getByRole('dialog', { name: 'Lately' })).toContainText('Not this time');
  });
});

test('[PTS-05-c][US-1107] Add a bonus is a sheet: a streak asks how long, a perfect day doesn’t; Add on its bar', async ({
  page,
}) => {
  await hydrated(page, '/dev/rewards?add=bonus');
  const sheet = page.getByRole('dialog', { name: 'Add a bonus' });
  const form = sheet.getByRole('form', { name: 'Add a bonus' });
  await expect(form.getByRole('radio', { name: 'A streak' })).toBeChecked();
  await expect(form.getByLabel('Good days in a row')).toHaveValue('7');
  await expect(form.getByLabel('Bonus points')).toHaveValue('20');
  await expect(form.locator('input[name="countsFrom"]')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  await form.getByText('A perfect day', { exact: true }).click();
  await expect(form.getByLabel('Good days in a row')).toHaveCount(0);
  await expect(form.getByLabel('Bonus points')).toHaveValue('5');
  await expect(sheet.getByRole('button', { name: 'Add', exact: true })).toHaveAttribute(
    'form',
    'add-bonus',
  );
});
