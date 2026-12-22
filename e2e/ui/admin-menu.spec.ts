import AxeBuilder from '@axe-core/playwright';
import { expect, sheetsSettled, test, type Page } from './test';

// [NFR-15][US-107] The admin app's one menu and Settings (WP-51, D-81), on /dev/settings with the
// made-up family and no database, on the redesign's shell (WP-138, D-171): on a laptop the menu
// stays down the left in three groups on the bar's material, Today with how many check-offs wait,
// Help and Sign out at its foot, kept in a short window; on a phone a bar stays at the top with
// Menu, which opens the same list as a sheet, and Close, Escape or a tap outside shuts it. Wide
// pages use a laptop's width. Settings has a row for each of its pages with
// how it stands, in four groups since WP-137 (D-170 (1), settings-family.spec.ts); a page it holds
// marks Settings and has the way back.

const nav = (page: Page) => page.getByRole('navigation', { name: 'Admin' });
const PAGES = [
  'Home',
  'Today',
  'My tasks',
  'Chores',
  'Members',
  'Rewards',
  'Goals',
  'Meals',
  'Groceries',
  'Insights',
  'Settings',
];
/** A page of each area the shell holds (WP-133 to WP-137), for the laptop's fit. */
const AREAS = [
  '/dev/admin',
  '/dev/admin?view=today',
  '/dev/chores',
  '/dev/members',
  '/dev/rewards',
  '/dev/goals',
  '/dev/meals',
  '/dev/groceries',
  '/dev/insights',
  '/dev/settings',
  '/dev/family',
  '/dev/school',
  '/dev/calendars',
  '/dev/tags',
  '/dev/reminders',
  '/dev/health',
  '/dev/forms',
];
const SETTINGS = [
  'Family options',
  'School',
  'Calendars',
  'Tags',
  'Penalties',
  'Boards',
  'Reminders',
  'Health',
  'The user guide',
];

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** Shown buttons and links under 44 px tall, and the page's width. */
const fit = (page: Page) =>
  page.evaluate(() => ({
    wide: document.documentElement.scrollWidth,
    small: [
      ...document.querySelectorAll('button, .fw-shell a, .fw-setpage a.fw-cell__hit, .fw-crumb'),
    ]
      .filter((b) => b.getClientRects().length > 0 && b.getBoundingClientRect().height < 44)
      .map((b) => b.textContent?.trim()),
  }));

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('[NFR-15-h][US-107] the menu in three groups beside the page, Settings marked, Today’s count', async ({
    page,
  }) => {
    await page.goto('/dev/settings');
    await expect(nav(page)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Menu/ })).toBeHidden();
    await expect(nav(page).locator('.fw-shell__label')).toHaveText([
      'Your day',
      'The family',
      'Set-up',
    ]);
    await expect(nav(page).locator('.fw-shell__pages .fw-shell__text')).toHaveText(PAGES);
    await expect(nav(page).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    // [US-107] Two check-offs wait: Today says so, to see and to hear.
    await expect(nav(page).getByRole('link', { name: 'Today, 2 waiting for you' })).toBeVisible();
    await expect(nav(page).getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
    await expect(nav(page).getByRole('button', { name: 'Sign out' })).toBeVisible();
    await expect(nav(page)).toContainText('Alex');
    // [D-171 (5)] 240 px wide, and the page sits beside the menu, not under it.
    const [menu, main] = await Promise.all([
      nav(page).boundingBox(),
      page.getByRole('heading', { name: 'Settings', level: 1 }).boundingBox(),
    ]);
    expect(menu!.width).toBe(240);
    expect(main!.x).toBeGreaterThanOrEqual(menu!.x + menu!.width);
    // The closed sheet holds no second copy of the menu.
    await expect(page.locator('a.fw-shell__link', { hasText: 'Help' })).toHaveCount(1);
  });

  test('[NFR-15-h] in a short window the pages scroll and Help, the name and Sign out stay', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 520 });
    await page.goto('/dev/settings');
    const pages = nav(page).locator('.fw-shell__pages');
    expect(await pages.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    for (const kept of [
      nav(page).getByRole('link', { name: 'Help' }),
      nav(page).getByText('Alex', { exact: true }),
      nav(page).getByRole('button', { name: 'Sign out' }),
    ]) {
      await expect(kept).toBeInViewport({ ratio: 1 });
    }
    // The last page is reached by scrolling the pages, not the window.
    await nav(page).getByRole('link', { name: 'Settings' }).scrollIntoViewIfNeeded();
    await expect(nav(page).getByRole('link', { name: 'Settings' })).toBeInViewport({ ratio: 1 });
    await expect(nav(page).getByRole('button', { name: 'Sign out' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  for (const [width, wide] of [
    [1024, 752],
    [1280, 976],
    [1440, 1080],
  ] as const) {
    test(`[NFR-15-i] a wide page is ${wide} px across at ${width}, and a form keeps its column`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/dev/settings');
      const inner = (sel: string) =>
        page.locator(sel).evaluate((el) => {
          const s = getComputedStyle(el);
          return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
        });
      expect(await inner('main.fw-page--wide')).toBe(wide);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.goto('/dev/forms');
      expect(await inner('main.fw-page')).toBeLessThanOrEqual(640);
    });
  }

  test('[NFR-15-i] every area’s page sits beside the menu at 1024 and 1280, with no sideways scroll', async ({
    page,
  }) => {
    for (const width of [1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of AREAS) {
        await page.goto(path);
        const seen = await page.evaluate(() => ({
          wide: document.documentElement.scrollWidth,
          left: document.querySelector('main')!.getBoundingClientRect().left,
        }));
        expect(seen.wide, `${path} at ${width}: no sideways scroll`).toBe(width);
        expect(seen.left, `${path} at ${width}: beside the menu`).toBeGreaterThanOrEqual(240);
      }
    }
  });

  test('[NFR-15][US-107] Settings: a row for each of its pages, with how it stands', async ({
    page,
  }) => {
    await page.goto('/dev/settings');
    const rows = page.getByRole('list', { name: 'Settings', exact: true }).getByRole('link');
    await expect(rows.locator('.fw-cell__title')).toHaveText(SETTINGS);
    // [ACC-08] Family options first (WP-57, D-84): the week's start day and how check-offs count.
    await expect(rows.nth(0)).toHaveAttribute('href', '/admin/settings/family');
    await expect(rows.nth(0)).toContainText('Week starts Sunday · check-offs count at once');
    await expect(rows.nth(3)).toHaveAttribute('href', '/admin/tags');
    await expect(rows.nth(5)).toHaveAttribute('href', '/admin/devices');
    await expect(rows.nth(3)).toContainText('6 tags');
    // A line that asks for a look says so in words and with an icon, never color alone.
    const warn = page.locator('.fw-setstat[data-warn]');
    await expect(warn).toHaveText(['School can’t sync', '1 thing to look at']);
    await expect(warn.locator('svg[data-icon="warning"]')).toHaveCount(2);
    await page.goto('/dev/settings?state=quiet');
    await expect(page.locator('.fw-setstat[data-warn]')).toHaveCount(0);
    await expect(nav(page).getByRole('link', { name: 'Today' })).toBeVisible();
  });

  test('[NFR-15] a page Settings holds marks Settings, with the way back to it', async ({
    page,
  }) => {
    await page.goto('/dev/reminders');
    await expect(nav(page).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('link', { name: 'Settings', exact: true }).last()).toHaveAttribute(
      'href',
      '/admin/settings',
    );
    await expect(page.locator('.fw-crumb')).toHaveText('Settings');
    // A page of the family's marks itself, with no way back to Settings.
    await page.goto('/dev/meals');
    await expect(nav(page).getByRole('link', { name: 'Meals' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.locator('.fw-crumb')).toHaveCount(0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[NFR-15-f][US-107] the bar stays at the top as the page scrolls, Menu and its count on it', async ({
    page,
  }) => {
    await page.goto('/dev/groceries');
    const bar = page.locator('.fw-shell__top');
    const menu = page.getByRole('button', { name: /^Menu/ });
    await expect(bar).toBeVisible();
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
    const at = await bar.boundingBox();
    expect({ y: at!.y, height: at!.height, width: at!.width }).toEqual({
      y: 0,
      height: 56,
      width: 390,
    });
    await expect(menu).toBeInViewport({ ratio: 1 });
    // [D-171 (4)] What sticks, sticks under the bar: Groceries' add field.
    const add = await page.locator('.fw-groc__add').boundingBox();
    expect(add!.y).toBe(56);
    // The bar is the bar's material: translucent, the page blurred under it.
    const mat = await bar.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        blur: s.backdropFilter || s.getPropertyValue('-webkit-backdrop-filter'),
        bg: s.backgroundColor,
      };
    });
    expect(mat.blur).toContain('blur(20px)');
    expect(mat.bg).toMatch(/rgba\(.*, 0\.72\)/);
    // Two check-offs wait on Settings' made-up family: Menu says so.
    await page.goto('/dev/settings');
    await expect(page.getByRole('button', { name: 'Menu, 2 waiting for you' })).toBeVisible();
  });

  test('[NFR-15-f] a new item’s form hides the bar, and its own bar sticks at the top', async ({
    page,
  }) => {
    await page.goto('/dev/forms');
    await expect(page.locator('.fw-shell__top')).toBeHidden();
    await page.evaluate(() => scrollTo(0, 400));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
    expect((await page.locator('.fw-formbar').boundingBox())!.y).toBe(0);
  });

  test('[NFR-15-g][US-107] Menu opens the menu as a sheet; Close, Escape or a tap outside shuts it', async ({
    page,
  }) => {
    await page.goto('/dev/settings');
    const menu = page.getByRole('button', { name: 'Menu, 2 waiting for you' });
    const sheet = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(nav(page)).toBeHidden();

    await test.step('the sheet holds the whole menu, and fits without scrolling', async () => {
      await menu.click();
      await expect(sheet).toBeVisible();
      await sheetsSettled(page);
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(sheet.getByRole('button', { name: 'Close' })).toBeFocused();
      await expect(nav(page).locator('.fw-shell__label')).toHaveText([
        'Your day',
        'The family',
        'Set-up',
      ]);
      await expect(nav(page).locator('.fw-shell__pages .fw-shell__text')).toHaveText(PAGES);
      await expect(nav(page).getByRole('link', { name: 'Settings' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      await expect(nav(page).getByRole('link', { name: 'Today, 2 waiting for you' })).toBeVisible();
      await expect(nav(page).getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
      await expect(nav(page)).toContainText('Alex');
      await expect(nav(page).getByRole('button', { name: 'Sign out' })).toBeInViewport({
        ratio: 1,
      });
      expect(
        await sheet
          .locator('.fw-bsheet__body')
          .evaluate((el) => el.scrollHeight <= el.clientHeight),
        'the menu fits 390 × 844 without scrolling',
      ).toBe(true);
      // [D-171 (3)] The family's pages two to a row, Insights on its own.
      const [chores, members, insights] = await Promise.all(
        ['Chores', 'Members', 'Insights'].map((name) =>
          nav(page).getByRole('link', { name, exact: true }).boundingBox(),
        ),
      );
      expect(members!.y).toBe(chores!.y);
      expect(members!.x).toBeGreaterThan(chores!.x + chores!.width - 1);
      expect(insights!.width).toBeGreaterThan(chores!.width * 1.9);
    });

    await test.step('Escape shuts it and Menu has the focus again', async () => {
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
      await expect(menu).toBeFocused();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
    });

    await test.step('Close shuts it', async () => {
      await menu.click();
      await sheet.getByRole('button', { name: 'Close' }).click();
      await expect(sheet).toBeHidden();
    });

    await test.step('a tap outside shuts it', async () => {
      await menu.click();
      await expect(sheet).toBeVisible();
      await sheetsSettled(page);
      await page.mouse.click(195, 30);
      await expect(sheet).toBeHidden();
    });

    await test.step('a page’s row goes there', async () => {
      await menu.click();
      await nav(page).getByRole('link', { name: 'Help' }).click();
      await expect(page).toHaveURL(/\/help$/);
    });
  });

  for (const theme of ['day', 'evening'] as const) {
    test(`[NFR-15-j][NFR-11] Settings and the open menu fit a phone in ${theme}: 44 px, AA contrast, no sideways scroll`, async ({
      page,
    }) => {
      await page.goto(`/dev/settings?theme=${theme}`);
      expect(await fit(page)).toEqual({ wide: 390, small: [] });
      await contrastOk(page);
      await page.getByRole('button', { name: /^Menu/ }).click();
      await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
      await sheetsSettled(page);
      expect(await fit(page)).toEqual({ wide: 390, small: [] });
      await contrastOk(page);
    });
  }
});

for (const theme of ['day', 'evening'] as const) {
  test(`[NFR-15-j][NFR-11] on a laptop in ${theme}: 44 px, AA contrast, no sideways scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/dev/settings?theme=${theme}`);
    expect(await fit(page)).toEqual({ wide: 1280, small: [] });
    await contrastOk(page);
  });
}

test('[NFR-15-k] more contrast draws an edge on Menu and on the page you are on', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/dev/settings');
  const current = nav(page).getByRole('link', { name: 'Settings' });
  const edge = (of: typeof current) => of.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(await edge(current)).toBe('none');
  await page.emulateMedia({ contrast: 'more' });
  await expect.poll(() => edge(current)).toBe('solid');
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('button', { name: /^Menu/ });
  await expect.poll(() => menu.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
});
