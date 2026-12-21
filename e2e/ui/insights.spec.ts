import AxeBuilder from '@axe-core/playwright';
import { expect, sheetsSettled, test, type Page } from './test';

// [RWD-12][US-408] The admin Insights page (WP-17) on /dev/insights: the 14 days of
// supabase/tests/190_streak_history.test.sql with no database, on a phone and a laptop, in both
// themes. The numbers are the pgTAP test's hand-computed ones; e2e/tests/insights.spec.ts reads a
// real member's on the preview. [RWD-12-d][D-170 (11)] On the redesign (WP-137): whose as faces, the
// range as 7, 30 and 90 days, Streaks and Done open, the rest rows that open sheets.

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

/** A row of More about … by its title, and the sheet it opens. */
async function sheet(page: Page, title: string) {
  await page.getByRole('button', { name: new RegExp(`^${title}`) }).click();
  const s = page.getByRole('dialog', { name: title, exact: true });
  await expect(s).toBeVisible();
  return s;
}

async function close(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

test('[RWD-12][US-408] streaks, done rate, the day heatmap, most missed, tags and checking', async ({
  page,
}) => {
  await open(page, '/dev/insights');
  await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Member' }).getByRole('link', { name: 'Maya' }),
  ).toHaveAttribute('aria-current', 'page');
  const streaks = page.getByRole('region', { name: 'Streaks' });
  await expect(streaks).toContainText('Good run now6 days');
  await expect(streaks).toContainText('Best good run6 days');
  await expect(streaks).toContainText('Longest bad streak2 days');
  await expect(page.getByRole('region', { name: 'Done' })).toContainText(
    '86% 32 of 37 routines that counted',
  );
  // The heatmap: every day, in words as well as colour.
  let s = await sheet(page, 'Day by day');
  const heat = s.getByRole('table', { name: 'Day by day' });
  await expect(heat.locator('td[data-class="good"]')).toHaveCount(10);
  await expect(heat.locator('td[data-class="bad"]')).toHaveCount(3);
  await expect(heat).toContainText('Sat, Oct 3: Bad day, 2 done of 3, 1 missed');
  await expect(heat).toContainText('Sun, Oct 11: Nothing that counted, 0 done of 3');
  await close(page);
  s = await sheet(page, 'Missed most');
  await expect(s.getByRole('list', { name: 'Missed most' })).toContainText(
    'Brush teethmissed 2 times',
  );
  await close(page);
  s = await sheet(page, 'By tag');
  await expect(s.getByRole('list', { name: 'By tag' })).toContainText('Morning 85% · 22 of 26');
  await close(page);
  s = await sheet(page, 'Checking');
  await expect(s).toContainText('Check-offs34');
  await expect(s).toContainText('Unchecked by a parent1 (3%)');
  await expect(s).toContainText('Sent back1 of 11 (9%)');
  await expect(s).toContainText('Time to check2 hours');
});

test('[US-408] a member with no history yet says so, and a range can be chosen', async ({
  page,
}) => {
  await open(page, '/dev/insights?member=new&days=7');
  await expect(page.getByText('Leo has no days to show yet')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Streaks' })).toContainText('Good run now0 days');
  const s = await sheet(page, 'Missed most');
  await expect(s.getByText('Nothing missed in these days.')).toBeVisible();
  await close(page);
  await expect(
    page.getByRole('navigation', { name: 'Range' }).getByRole('link', { name: '7 days' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('[RWD-12-d] whose as faces and the range as 7, 30 and 90 days; Streaks and Done open; the rest rows that open sheets; Rebuild from history in History’s sheet', async ({
  page,
}) => {
  await open(page, '/dev/insights');
  // Whose: a face each, the chosen one ticked; still links, so the address says whose.
  const whose = page.getByRole('navigation', { name: 'Member' });
  await expect(whose.getByRole('link')).toHaveText(['Maya', 'Leo']);
  await expect(whose.locator('.fw-faces__face .fw-avatar')).toHaveCount(2);
  await expect(whose.getByRole('link', { name: 'Leo' })).toHaveAttribute(
    'href',
    /member=0de00000-0000-4000-8000-00000000d0a2&days=30$/,
  );
  // The range: 7, 30 and 90 days, segmented.
  const range = page.getByRole('navigation', { name: 'Range' });
  await expect(range).toHaveClass(/fw-segmented/);
  await expect(range.getByRole('link')).toHaveText(['7 days', '30 days', '90 days']);
  await expect(range.getByRole('link', { name: '30 days' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  // Streaks and Done open.
  await expect(page.getByRole('region', { name: 'Streaks' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Done' })).toBeVisible();
  // The rest: rows with their finding, each opening a sheet.
  for (const [title, line] of [
    ['Day by day', 'Best: Sundays, 100% · lowest: Tuesdays, 40%'],
    ['Missed most', 'Brush teeth, missed 2 times'],
    ['By tag', 'Kitchen 91% · Morning 85%'],
    ['Checking', '11 checked by a parent · 1 sent back'],
    ['History', 'Up to date · rebuild from history'],
  ] as const) {
    const row = page.getByRole('button', { name: new RegExp(`^${title}`) });
    await expect(row).toContainText(line);
    await expect(row).toHaveAttribute('aria-haspopup', 'dialog');
  }
  const history = await sheet(page, 'History');
  await expect(history).toContainText('Rebuilding reads it all again');
  await expect(history.getByRole('button', { name: 'Rebuild from history' })).toBeVisible();
  await close(page);

  // Back from a rebuild, History's sheet is open again with how it went.
  await open(page, '/dev/insights?history=rebuilt');
  const again = page.getByRole('dialog', { name: 'History', exact: true });
  await expect(again).toBeVisible();
  await expect(again.getByRole('status')).toHaveText('History rebuilt from every check-off.');
});

for (const [width, height, label] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  for (const theme of ['day', 'evening'] as const) {
    test(`[RWD-12-d][NFR-11] fits ${label} in ${theme}: no sideways scroll, 44 px faces, range and rows, AA contrast, its sheets too`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await open(page, `/dev/insights?theme=${theme}`);
      await expect(page.getByRole('heading', { name: 'Insights', level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      for (const link of await page
        .locator(
          '.fw-insights__faces a:visible, .fw-insights__range a:visible, main button.fw-cell__hit:visible',
        )
        .all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await contrastOk(page);
      for (const title of ['Day by day', 'Missed most', 'By tag', 'Checking', 'History']) {
        await test.step(title, async () => {
          await sheet(page, title);
          await sheetsSettled(page);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          ).toBe(true);
          await contrastOk(page);
          await close(page);
        });
      }
    });
  }
}
