import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, sheetsSettled, test, type Page } from './test';

// [ACC-04][ACC-04-f][D-170 (11)] The Members list on the redesign (WP-137), on /dev/members: the
// made-up family (Alex and Sam, Maya and Leo, Grandpa Joe archived), no database. Each member a row
// that opens their page; + in the bar and on the heading adds one; Archived a row that opens a sheet
// with Restore. A member's page and form are WP-135's and WP-136's (reward-folds.spec.ts). On the
// preview, e2e/tests/members.spec.ts archives and restores a member.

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

/** Buttons and links of the page's content shorter than 44 px. */
const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main button, main .fw-pagebar a, main .fw-group a')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.height > 0 && r.height < 44;
      })
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[ACC-04-f][NFR-11] Members fits ${name} in ${theme}, and its Archived sheet: no sideways scroll, 44 px, AA contrast`, async ({
        page,
      }) => {
        for (const url of ['/dev/members?x=1', '/dev/members?archived=1']) {
          await test.step(url, async () => {
            await open(page, `${url}&theme=${theme}`);
            await sheetsSettled(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            expect(await small(page)).toEqual([]);
            await contrastOk(page);
          });
        }
      });
    }
  });
}

test('[ACC-04-f] each member a row that opens their page; + in the bar and on the heading adds one; Archived a row that opens a sheet with Restore', async ({
  page,
}) => {
  await open(page, '/dev/members');
  await expect(page.getByRole('heading', { name: 'Members', level: 1 })).toBeVisible();
  // + in the page's bar and on the group's heading, both to Add a member.
  const adds = page.getByRole('link', { name: 'Add a member' });
  await expect(adds).toHaveCount(2);
  for (const add of await adds.all())
    await expect(add).toHaveAttribute('href', '/admin/members/new');
  await expect(
    page.locator('main .fw-pagebar').getByRole('link', { name: 'Add a member' }),
  ).toBeVisible();
  await expect(
    groupOf(page, 'The family')
      .locator('.fw-group__title')
      .getByRole('link', { name: 'Add a member' }),
  ).toBeVisible();

  // Each member a row with their face and facts; the row is the way to their page (no Edit link).
  const list = page.getByRole('list', { name: 'Members', exact: true });
  const maya = list.getByRole('link', { name: 'Edit Maya' });
  await expect(maya).toHaveAttribute('href', /^\/admin\/members\/f2000000-/);
  await expect(maya).toContainText('Maya');
  await expect(maya).toContainText('Child · Earns rewards · 142 points');
  await expect(maya).toHaveAccessibleDescription('Child · Earns rewards · 142 points');
  await expect(maya.locator('.fw-avatar')).toBeVisible();
  await expect(list.getByText('Edit', { exact: true })).toHaveCount(0);
  await expect(list.getByRole('link')).toHaveCount(4);

  // Archived: a row with who, opening a sheet with each and Restore.
  const archived = list.getByRole('button', { name: /^Archived/ });
  await expect(archived).toContainText('Grandpa Joe');
  await archived.click();
  const sheet = page.getByRole('dialog', { name: 'Archived' });
  await expect(sheet).toContainText('Off the board, with their history kept.');
  await expect(sheet.getByRole('list', { name: 'Archived members' })).toContainText(
    'Adult · archived Aug 12',
  );
  const restore = sheet.getByRole('button', { name: 'Restore Grandpa Joe' });
  await expect(restore).toHaveText('Restore');
  await expect(restore).toHaveAttribute('type', 'submit');

  // After an archive, the sheet is open again.
  await open(page, '/dev/members?archived=1');
  await expect(page.getByRole('dialog', { name: 'Archived' })).toBeVisible();
});
