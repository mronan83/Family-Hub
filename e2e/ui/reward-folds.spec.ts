import AxeBuilder from '@axe-core/playwright';
import { expect, sheetsSettled, test, type Page } from './test';
import { foldOf } from '../support/fold';

// [NFR-18][D-120] Rewards, Members and a member's page, on their /dev pages: made-up family, no
// database. What waits for a parent and each page's list open; on the redesign (WP-136, D-168) the
// shop's Archived, Bonus points, Lately, a member's Points and Penalties are rows that open sheets on a
// phone; Members' Archived stays a fold; each opened by a tap after React has taken the page over
// (D-110); the sheet a save comes back to open. In Chrome, as an iPhone and as Safari on a Mac.
// On the preview, e2e/tests/points.spec.ts changes Maya's points (PTS-01-b) and
// e2e/tests/goals.spec.ts reads "needs a look" on Goals' folded History (RWD-09-a).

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

/** [ACC-04-c][ACC-04-d] A member's Points row, and the sheet it opens (WP-135, WP-136). */
const pointsRow = (page: Page) => page.getByRole('button', { name: /^Points · / });
const pointsSheet = (page: Page) => page.getByRole('dialog', { name: 'Points' });
const head = (page: Page, title: string) => foldOf(page, title).locator(':scope > summary');
async function folded(page: Page, titles: string[]) {
  for (const t of titles) await expect(foldOf(page, t)).not.toHaveAttribute('open');
}

/** Opens every fold on the page by a tap, outer before inner, so every field is measured too. */
async function openAll(page: Page) {
  const closed = page.locator('main details:not([open]) > summary:visible');
  // Each tap opens one, waited on before the next; an inner fold shows once its outer one is open.
  for (let i = 0; (await closed.count()) > 0; i++) {
    await closed
      .first()
      .evaluate((s, n) => s.parentElement!.setAttribute('data-tapped', n), `${i}`);
    await closed.first().click();
    await expect(page.locator(`details[data-tapped="${i}"]`)).toHaveAttribute('open', '');
  }
  // A fold in a closed sheet waits for its sheet (WP-135).
  await expect(page.locator('main details:not([open]):visible')).toHaveCount(0);
}

/** Buttons, fields and fold headers shorter than 44 px. */
const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main button, main input, main select, main summary')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return r.height > 0 && r.height < 44 && type !== 'checkbox' && type !== 'radio';
      })
      .map((b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent),
  );

const PAGES = [
  ['Rewards', '/dev/rewards?x=1', 'PTS-03-b'],
  ['Members', '/dev/members?x=1', 'ACC-04-b'],
  ['a member’s page', '/dev/members?page=member', 'ACC-04-b'],
] as const;

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[PTS-03-b][ACC-04-b][NFR-11] Rewards, Members and a member’s page fit ${name} in ${theme}, folded and opened`, async ({
        page,
      }) => {
        for (const [what, url] of PAGES) {
          await test.step(what, async () => {
            await open(page, `${url}&theme=${theme}`);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            await contrastOk(page);
            await openAll(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            expect(await small(page)).toEqual([]);
            await contrastOk(page);
            if (what === 'a member’s page' && width < 900) {
              // [ACC-04-d] On a phone Points is a row that opens a sheet: measured open too (on a
              // laptop it stands open beside the form, measured above).
              await pointsRow(page).click();
              await expect(pointsSheet(page)).toBeVisible();
              await sheetsSettled(page);
              await openAll(page);
              expect(await small(page)).toEqual([]);
              await contrastOk(page);
            }
          });
        }
      });
    }
  });
}

test.describe('rows that open sheets', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[PTS-03-b][PTS-04-c][PTS-05-b] Rewards: Asked for, To give and the shop open; Archived, Points, Bonus points and Lately rows that open sheets', async ({
    page,
  }) => {
    await open(page, '/dev/rewards');
    // What waits for a parent, and the shop, are open.
    for (const list of ['Asked for', 'To give', 'The shop'])
      await expect(page.getByRole('list', { name: list, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Rewards' })).toBeVisible();
    await expect(page.locator('main .fw-groc__head')).toContainText(
      '2 asked for · 2 to give · 4 in the shop',
    );
    // Asked for in amber, each request led by the child's avatar, its buttons under its words.
    await expect(page.locator('section.fw-group--waiting')).toContainText('Asked for · 2');
    const ask = page.getByRole('list', { name: 'Asked for' }).getByRole('listitem').first();
    await expect(ask.locator('.fw-avatar')).toBeVisible();
    const words = await ask.locator('.fw-askrow__line').boundingBox();
    const approve = await ask.getByRole('button', { name: /^Approve / }).boundingBox();
    expect(approve!.y, 'Approve sits under the request’s words').toBeGreaterThan(
      words!.y + words!.height - 1,
    );
    await expect(page.getByRole('button', { name: /^Archived(?! bonuses)/ })).toContainText(
      '1 · Old prize',
    );
    const more = page.getByRole('list', { name: 'More on Rewards' });
    await expect(more.getByRole('button', { name: /^Bonus points/ })).toContainText(
      '1 on · paid 15 times, latest today',
    );
    await expect(more.getByRole('button', { name: /^Lately/ })).toContainText(
      'Stay up late given to Leo, today · 2 settled',
    );
    await expect(page.getByRole('button', { name: /Pay bonuses now/ })).toBeHidden();
    await more.getByRole('button', { name: /^Bonus points/ }).click();
    const bonus = page.getByRole('dialog', { name: 'Bonus points' });
    await expect(
      bonus.getByRole('list', { name: 'Bonus points' }).locator('li.fw-bonusrow'),
    ).toHaveCount(2);
    await expect(bonus.getByRole('button', { name: /Pay bonuses now/ })).toBeVisible();
    await expect(bonus.getByRole('button', { name: /^Archived bonuses/ })).toContainText(
      '1 · 2 points for 3 good days in a row',
    );
  });

  test('[ACC-04-b][ACC-04-c][ACC-04-d][PTS-01] Members: the list open, Archived folded to who; a member’s page: the form open, Points a row with the balance and the last change, Archive set apart', async ({
    page,
  }) => {
    await open(page, '/dev/members');
    await expect(page.locator('main > .fw-page-head h1')).toHaveText('Members');
    await expect(page.locator('main > .fw-page-head').getByRole('link')).toHaveText('Add a member');
    await expect(page.getByRole('list', { name: 'Members', exact: true })).toBeVisible();
    await expect(
      page
        .getByRole('list', { name: 'Members', exact: true })
        .getByRole('listitem')
        .filter({ hasText: 'Maya' }),
    ).toContainText('Child · Earns rewards · 142 points');
    await folded(page, ['Archived']);
    await expect(head(page, 'Archived')).toContainText('1 archived: Grandpa Joe');
    await head(page, 'Archived').click();
    await expect(page.getByRole('button', { name: 'Restore Grandpa Joe' })).toBeVisible();

    await open(page, '/dev/members?page=member');
    await expect(page.locator('main a[href="/admin/members"]:visible').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Maya', exact: true })).toBeAttached();
    await expect(page.getByRole('form', { name: 'Edit member' })).toBeVisible();
    await expect(pointsRow(page)).toContainText('Points · 142');
    await expect(pointsRow(page)).toContainText('last: +5 Make bed, today 7:10 am');
    const archiveRow = page.getByRole('button', { name: /^Archive Maya/ });
    await expect(archiveRow).toContainText(
      'Off the board; chores and goals stop showing; history kept',
    );
    await expect(page.locator('main > :last-child')).toContainText('Archive Maya');
    await pointsRow(page).click();
    const sheet = pointsSheet(page);
    await expect(
      sheet.getByRole('list', { name: 'Maya’s points', exact: true }).getByRole('listitem'),
    ).toHaveCount(6);
    // [PTS-12-e] Change points is a page of the sheet, with Back (D-168 (6)).
    await sheet.getByRole('button', { name: 'Change Maya’s points' }).click();
    await expect(page.getByRole('form', { name: 'Change Maya’s points' })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Back' }).click();
    await expect(pointsSheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pointsSheet(page)).toBeHidden();
    await archiveRow.click();
    const archive = page.getByRole('dialog', { name: 'Archive' });
    await expect(archive.getByRole('button', { name: 'Archive Maya' })).toBeVisible();
  });
});

test.describe('take away points', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[PTS-12-d][PTS-12-e] Change points says the reason shows on the board; Take away on the sheet’s bar', async ({
    page,
  }) => {
    await open(page, '/dev/members?page=member');
    await pointsRow(page).click();
    await expect(pointsSheet(page)).toBeVisible();
    await page.getByRole('button', { name: 'Change Maya’s points' }).click();
    const form = page.getByRole('form', { name: 'Change Maya’s points' });
    await form.getByText('Take away', { exact: true }).click();
    await expect(form.getByRole('radio', { name: 'Take away' })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Take away points from Maya' })).toBeVisible();
    await expect(form.locator('.fw-group__foot').last()).toHaveText(
      'Shown with the points in Maya’s history on the board, so word it for the family.',
    );
    await expect(form).not.toContainText('A parent changed your points');
  });
});

test.describe('open again', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[PTS-03-b][ACC-04-b][ACC-04-d][D-120] the sheet a save comes back to is open, the others closed', async ({
    page,
  }) => {
    await test.step('a reward archived: the shop’s Archived', async () => {
      await open(page, '/dev/rewards?archived=1');
      await expect(page.getByRole('dialog', { name: 'Archived rewards' })).toBeVisible();
      await expect(page.getByRole('dialog', { name: 'Bonus points' })).toBeHidden();
    });
    await test.step('a reward put back: the shop’s Archived', async () => {
      await open(page, '/dev/rewards?restored=1');
      await expect(page.getByRole('dialog', { name: 'Archived rewards' })).toBeVisible();
    });
    await test.step('a bonus turned off: Bonus points', async () => {
      await open(page, '/dev/rewards?bonus=off');
      await expect(page.getByRole('dialog', { name: 'Bonus points' })).toBeVisible();
      await expect(page.getByRole('dialog', { name: 'Archived bonuses' })).toBeHidden();
    });
    await test.step('a bonus archived: Bonus points and Archived bonuses', async () => {
      await open(page, '/dev/rewards?bonus=archive');
      await expect(page.getByRole('dialog', { name: 'Archived bonuses' })).toBeVisible();
      await expect(page.getByRole('dialog', { name: 'Archived bonuses' })).toHaveCount(1);
    });
    await test.step('a bonus refused: Bonus points', async () => {
      await open(page, '/dev/rewards?error=bonus_gone');
      await expect(page.getByRole('dialog', { name: 'Bonus points' })).toBeVisible();
    });
    await test.step('points changed: Points', async () => {
      await open(page, '/dev/members?page=member&adjusted=5');
      await expect(pointsSheet(page)).toBeVisible();
      await expect(pointsSheet(page)).toContainText('Added 5 points.');
      await expect(page.getByRole('dialog', { name: 'Archive' })).toBeHidden();
    });
    await test.step('a member archived: Members’ Archived', async () => {
      await open(page, '/dev/members?archived=1');
      await expect(foldOf(page, 'Archived')).toHaveAttribute('open', '');
    });
  });
});
