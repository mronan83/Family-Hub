import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, test, type Page } from './test';

// [NFR-07][NFR-08][NFR-07-a][D-170 (11)] System health on the redesign (WP-137), on /dev/health: made-up
// jobs, errors and usage, no database. Read only: what needs a look on top; Background jobs as rows
// with their state at the row's end; Server errors and Usage as groups, beside the jobs on a laptop.
// On the preview, e2e/tests/health.spec.ts reads a failing job and the household's errors.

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

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-07-a][NFR-11] Health fits ${name} in ${theme}: no sideways scroll, AA contrast`, async ({
        page,
      }) => {
        for (const url of ['/dev/health?x=1', '/dev/health?state=near', '/dev/health?state=fine']) {
          await test.step(url, async () => {
            await open(page, `${url}&theme=${theme}`);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            await contrastOk(page);
          });
        }
      });
    }
  });
}

test('[NFR-07-a][NFR-07][NFR-08] what needs a look on top; the jobs as rows with their state at the end; Server errors and Usage as groups; nothing to tap but the links', async ({
  page,
}) => {
  await open(page, '/dev/health?state=near');
  await expect(page.getByRole('heading', { name: 'System health', level: 1 })).toBeVisible();
  // What needs a look, on top: before the first group.
  const verdict = page.getByRole('status').filter({ hasText: 'needs attention' });
  await expect(verdict).toContainText('Calendar sync');
  await expect(
    page.getByRole('status').filter({ hasText: 'Near a Free-plan limit' }),
  ).toBeVisible();
  const above = await verdict.boundingBox();
  const jobsBox = await groupOf(page, 'Background jobs').boundingBox();
  expect(above!.y).toBeLessThan(jobsBox!.y);

  // Each job a row, its state at the row's end; the failing one in amber, with its message.
  const jobs = page.getByRole('list', { name: 'Background jobs' });
  await expect(jobs.getByRole('listitem')).toHaveCount(8);
  const failing = jobs.getByRole('listitem').filter({ hasText: 'Calendar sync' });
  await expect(failing.locator('.fw-cell__end')).toHaveText('Failing');
  await expect(failing).toContainText('The link answered 404 (Not Found).');
  await expect(failing.locator('.fw-cell__icon')).toHaveAttribute('data-tone', 'reward');
  await expect(
    jobs.getByRole('listitem').filter({ hasText: 'Heartbeat' }).locator('.fw-cell__end'),
  ).toHaveText('Running fine');
  await expect(groupOf(page, 'Background jobs').locator('.fw-group__foot')).toContainText(
    '7 running fine · 1 failing',
  );

  // Server errors and Usage as groups with their counts in the foot.
  await expect(page.getByRole('list', { name: 'Server errors' }).getByRole('listitem')).toHaveCount(
    3,
  );
  await expect(groupOf(page, 'Server errors').locator('.fw-group__foot')).toContainText(
    '3 in the last 30 days · latest Oct 14',
  );
  const usage = page.getByRole('list', { name: 'Usage' });
  await expect(usage.getByRole('listitem').filter({ hasText: 'Active CPU' })).toContainText(
    '88% of the free plan',
  );
  await expect(groupOf(page, 'Usage').locator('.fw-group__foot')).toContainText(
    'Highest: Active CPU, 88% of the free plan',
  );

  // Read only: nothing in the page's own content is a button, and no row is a link.
  await expect(page.locator('main .fw-group button')).toHaveCount(0);
  await expect(page.locator('main .fw-group a')).toHaveCount(0);

  // With nothing to look at, it says so.
  await open(page, '/dev/health?state=fine');
  await expect(page.getByText('Everything is running normally.')).toBeVisible();
  await expect(groupOf(page, 'Server errors')).toContainText('None in the last 30 days');
});

test('[NFR-07-a] on a laptop the jobs are on the left, the errors and usage on the right', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, '/dev/health');
  const jobs = (await groupOf(page, 'Background jobs').boundingBox())!;
  const errors = (await groupOf(page, 'Server errors').boundingBox())!;
  const usage = (await groupOf(page, 'Usage').boundingBox())!;
  expect(errors.x).toBeGreaterThan(jobs.x + jobs.width - 1);
  expect(Math.round(usage.x)).toBe(Math.round(errors.x));
  expect(usage.y).toBeGreaterThan(errors.y);
});
