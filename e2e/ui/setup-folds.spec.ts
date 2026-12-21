import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';
import { foldOf, unfold } from '../support/fold';

// [NFR-18][D-120][D-170] The set-up pages (WP-94, on the redesign since WP-137), on their /dev pages: made-up family, no database.
// Family options, School and a school year's page, Tags, Reminders and Health: each section set once
// folded to what it is set to, a warning or a count waiting on its header while folded, each opened by
// a tap after React has taken the page over (D-110), and the section saved in open again. Thursday,
// Oct 15, 2026 at 2:45 pm. On the preview, e2e/tests/admin-day.spec.ts saves Check-offs (NFR-18-w) and
// e2e/tests/health.spec.ts reads a failing job on its folded header (NFR-18-x).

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
  await expect(page.locator('main details:not([open])')).toHaveCount(0);
}

const PAGES = [
  ['Family options', '/dev/family?weather=failing'],
  ['School', '/dev/school'],
  ['a school year', '/dev/school?page=year'],
  ['Tags', '/dev/tags'],
  ['Reminders', '/dev/reminders?error=gone'],
  ['Health', '/dev/health?state=near'],
] as const;

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-18-q][NFR-18-r][NFR-18-s][NFR-18-t][NFR-18-u][NFR-11] the set-up pages fit ${name} in ${theme}, folded and opened`, async ({
        page,
      }) => {
        for (const [what, url] of PAGES) {
          await test.step(what, async () => {
            await open(page, `${url}&theme=${theme}`);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            // Folded, the warnings are read too.
            await contrastOk(page);
            await openAll(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            const small = await page.evaluate(() =>
              [...document.querySelectorAll('main button, main input, main select, main summary')]
                .filter((b) => {
                  const r = b.getBoundingClientRect();
                  const type = (b as HTMLInputElement).type;
                  return r.height > 0 && r.height < 44 && type !== 'checkbox' && type !== 'radio';
                })
                .map(
                  (b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent,
                ),
            );
            expect(small).toEqual([]);
            await contrastOk(page);
          });
        }
      });
    }
  });
}

// [NFR-18-q] to [NFR-18-u] The rows each page now has in place of its folds (D-170) are tested in
// settings-family, school, tags, reminders and health's specs; here each page still fits, opened.

test.describe('open again', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[NFR-18-v][D-120][D-170] the sheet saved in comes back open, by its address', async ({
    page,
  }) => {
    for (const [url, name] of [
      ['/dev/family?open=week', /week/i],
      ['/dev/family?open=invite&link=1', /invite/i],
      ['/dev/school?open=lunch', /lunch/i],
      ['/dev/school?open=archived', /archived/i],
      ['/dev/school?page=year&open=dayoff', /day off/i],
      ['/dev/school?page=year&open=term', /term/i],
      ['/dev/school?page=year&open=edit', /dates and name/i],
      ['/dev/tags?open=archived', /archived/i],
      ['/dev/reminders?open=when', /when to remind me/i],
    ] as const) {
      await test.step(url, async () => {
        await open(page, url);
        const sheet = page.getByRole('dialog').filter({ visible: true });
        await expect(sheet).toHaveCount(1);
        await expect(sheet).toHaveAccessibleName(name);
      });
    }
  });

  test('[NFR-18-v] with no tag yet, Add a tag is open; Home’s Add a day off is an inner fold', async ({
    page,
  }) => {
    await open(page, '/dev/tags?state=empty');
    await expect(page.getByRole('dialog', { name: 'Add a tag' })).toBeVisible();
    // In School today's sheet on Home (WP-129).
    await open(page, '/dev/home?open=school');
    const dayOff = foldOf(page, 'Add a day off');
    await expect(dayOff).toHaveClass(/fw-fold--inner/);
    await expect(dayOff).not.toHaveAttribute('open');
    await unfold(dayOff);
    await expect(page.getByRole('form', { name: 'Add a day off' })).toBeVisible();
  });
});
