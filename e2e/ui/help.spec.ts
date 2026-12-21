import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';

// [D-72] Help: the user guide (docs/07) in the app at /help, open signed in or not. Its pictures
// load, its four diagrams are drawn and readable on a phone and a laptop, its contents links land on
// their sections, and the admin menu, sign-in and setup lead to it.

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withRules(['color-contrast'])
    // The diagrams are drawn by mermaid in its own theme; their words are checked by eye.
    .exclude('.fw-help__diagram')
    .analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

async function drawn(page: Page) {
  await expect(page.locator('.fw-help')).toHaveAttribute('data-diagrams', 'drawn', {
    timeout: 15_000,
  });
  await expect(page.locator('.fw-help__diagram svg')).toHaveCount(4);
}

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    for (const scheme of ['light', 'dark'] as const) {
      test(`[D-72][NFR-11][NFR-11-j] Help fits ${device} in ${scheme === 'light' ? 'Day' : 'Evening'}: no sideways scroll, pictures, diagrams, AA contrast`, async ({
        page,
      }) => {
        // [D-110] Measured on CI: 18 s before WP-133, 21 to 24 s after its pictures, over 30 s on a
        // slower runner (#231), when each of the guide's pictures was scrolled to and loaded in turn.
        // Since WP-142 each has its size, so the page is laid out without them, and their files are
        // fetched at once: the test no longer grows with the guide. 100 s keeps 3× the slowest
        // before that; set again from the next measured runs.
        test.setTimeout(100_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto('/help');
        await expect(page.getByRole('heading', { name: 'Help', level: 1 })).toBeVisible();
        await drawn(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        // [NFR-11-j] Every picture has its size (laid out before it loads) and its file answers.
        const pictures = await page
          .locator('.fw-help__shot img')
          .evaluateAll((imgs: HTMLImageElement[]) =>
            imgs.map((i) => ({ src: i.getAttribute('src')!, w: i.width, h: i.height })),
          );
        expect(pictures.length).toBeGreaterThan(20);
        expect(pictures.filter((p) => !(p.w > 0 && p.h > 0)).map((p) => p.src)).toEqual([]);
        const answers = await Promise.all(
          [...new Set(pictures.map((p) => p.src))].map(async (src) => {
            const res = await page.request.get(src);
            return `${src} ${res.status()} ${res.headers()['content-type']}`;
          }),
        );
        expect(answers.filter((a) => !a.endsWith(' 200 image/jpeg'))).toEqual([]);
        // The pictures on the first screen load and show.
        const inView = page.locator('.fw-help__shot img').filter({ visible: true }).first();
        await inView.scrollIntoViewIfNeeded();
        await expect
          .poll(() => inView.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth))
          .toBeGreaterThan(0);
        // Each diagram is drawn at a size its words can be read at: at least 60% of its own size.
        const shrunk = await page.evaluate(() =>
          [...document.querySelectorAll<SVGSVGElement>('.fw-help__diagram svg')]
            .map((svg) => svg.getBoundingClientRect().width / svg.viewBox.baseVal.width)
            .filter((s) => s < 0.6),
        );
        expect(shrunk).toEqual([]);
        await contrastOk(page);
      });
    }
  });
}

test('[D-72] the contents lead to their sections', async ({ page }) => {
  await page.goto('/help');
  // The guide's own contents, in its text ([NFR-15-e]'s groups beside it: settings-family.spec.ts).
  const guide = page.locator('.fw-help__body');
  await guide.getByRole('link', { name: "A2 A parent's day", exact: true }).click();
  await expect(page).toHaveURL(/#a2-a-parents-day$/);
  await expect(page.getByRole('heading', { name: "A2 A parent's day" })).toBeInViewport();
  await guide.getByRole('link', { name: 'B4 Troubleshooting', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'B4 Troubleshooting' })).toBeInViewport();
});

test('[D-72] Help leaves out what is only for the people building FamilyWise', async ({ page }) => {
  await page.goto('/help');
  await expect(page.getByRole('heading', { name: 'A1 Getting started' })).toBeVisible();
  await expect(page.getByText('How this guide is kept current')).toHaveCount(0);
  await expect(page.getByText('Stories this guide covers')).toHaveCount(0);
});

test('[D-72] the admin menu, sign-in and setup lead to Help', async ({ page }) => {
  await page.goto('/dev/admin');
  // The menu's Help, read whether its sheet is open or not (on a phone it is closed).
  await expect(page.locator('#admin-menu a.fw-shell__link', { hasText: 'Help' })).toHaveAttribute(
    'href',
    '/help',
  );
  await page.goto('/sign-in');
  await expect(page.getByRole('link', { name: 'Help: how FamilyWise works' })).toHaveAttribute(
    'href',
    '/help',
  );
  await page.goto('/setup');
  await page.getByRole('link', { name: 'Help: getting started, step by step' }).click();
  await expect(page.getByRole('heading', { name: 'A1 Getting started' })).toBeInViewport();
});
