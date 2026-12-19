import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';
import { foldOf, unfold } from '../support/fold';

// [NFR-17][US-109][ACC-08][US-110] Home at a glance and Family options (WP-57, D-84), on /dev/home and
// /dev/family with the made-up family and no database: what needs a parent first, each with where to
// deal with it, then heads-ups; Groceries; then the quick actions as tiles (WP-129, D-162), three of
// them opening a sheet (Give a penalty, Add a meal, School today); and the household's options in
// Settings. [NFR-13] On the redesign (WP-133, D-165 (9), (10)): grouped rows with their place at the
// end, tiles three across, the foundation's sheet.
// On a phone and a laptop, in Day and Evening: nothing overlaps or scrolls sideways, buttons and links
// are 44 px tall at least, and contrast is AA. The actions themselves run on the preview
// (e2e/tests/home.spec.ts).

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** The page's width, controls under 44 px tall, and any two controls that overlap. */
const fit = (page: Page, scope = 'main') =>
  page.evaluate((scope) => {
    const shown = [
      ...document.querySelectorAll<HTMLElement>(
        ['button', 'a', 'input', 'select', 'summary'].map((t) => `${scope} ${t}`).join(', '),
      ),
    ]
      // Not what a closed "Add a day off…" holds: it isn't on the page until opened.
      .filter((e) => e.tagName === 'SUMMARY' || !e.closest('details:not([open])'))
      .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const boxes = shown.map((e) => ({ e, r: e.getBoundingClientRect() }));
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i]!, boxes[j]!];
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x > 1 && y > 1)
          overlaps.push(`${a.e.textContent?.trim()} / ${b.e.textContent?.trim()}`);
      }
    }
    return {
      wide: document.documentElement.scrollWidth,
      small: boxes
        .filter(
          ({ e, r }) => r.height < 44 && !(e instanceof HTMLInputElement && e.type === 'radio'),
        )
        // A link inside a sentence (a credit) is the sentence's size, as WCAG's target size allows.
        .filter(({ e }) => !(e instanceof HTMLAnchorElement && e.closest('p, .fw-field__help')))
        .map(({ e }) => e.textContent?.trim() || e.getAttribute('name')),
      overlaps,
    };
  }, scope);

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-17-a][NFR-13-k][NFR-16-x] Home in ${theme}: Groceries, then tiles only, tidy, 44 px controls, AA contrast`, async ({
        page,
      }) => {
        await page.goto(`/dev/home?theme=${theme}&penalties=1`);
        await expect(page.getByRole('heading', { name: 'Needs you' })).toBeVisible();
        // Groceries comes before the Quick actions heading, its own card.
        const groceries = page.getByRole('list', { name: 'Groceries' });
        const heading = page.getByRole('heading', { name: 'Quick actions' });
        const [g, h] = await Promise.all([groceries.boundingBox(), heading.boundingBox()]);
        expect(g!.y + g!.height).toBeLessThanOrEqual(h!.y);
        // Tiles only, in their order, three to a row (D-165 (9)).
        const tiles = page.getByRole('list', { name: 'Quick actions' }).getByRole('listitem');
        await expect(tiles).toHaveText([
          /^Add a chore/,
          /^Add a task/,
          /^Give a penalty/,
          /^Add a meal/,
          /^School today/,
          /^School lunches/,
          /^School menu/,
          /^Add a reward/,
          /^Add a goal/,
        ]);
        const tops = await tiles.evaluateAll((els) =>
          els.map((e) => e.getBoundingClientRect().top),
        );
        expect(tops.filter((t) => Math.abs(t - tops[0]!) < 1)).toHaveLength(3);
        // [NFR-13-k] On a laptop what waits is on the left, Groceries and the tiles on the right.
        const needs = await page.getByRole('list', { name: 'Needs you' }).boundingBox();
        if (width >= 900) expect(needs!.x + needs!.width).toBeLessThan(g!.x);
        else expect(needs!.y + needs!.height).toBeLessThan(g!.y);
        const f = await fit(page);
        expect(f.wide).toBe(width);
        expect(f.small).toEqual([]);
        expect(f.overlaps).toEqual([]);
        await contrastOk(page);
      });

      for (const [sheet, name] of [
        ['penalty', 'Give a penalty'],
        ['meal', 'Add a meal'],
        ['school', 'School today'],
      ] as const) {
        test(`[NFR-17-c][NFR-13-l][NFR-16-x] ${name}'s sheet in ${theme}: tidy, 44 px controls, AA contrast`, async ({
          page,
        }) => {
          await page.goto(`/dev/home?theme=${theme}&penalties=1&open=${sheet}`);
          const dialog = page.getByRole('dialog', { name });
          await expect(dialog).toBeVisible();
          // [NFR-13-l] The foundation's sheet (WP-132).
          const box = await dialog.locator('.fw-bsheet__panel').boundingBox();
          // From the bottom on a phone; a panel in the middle on a laptop.
          if (width < 720) expect(Math.round(box!.y + box!.height)).toBe(height);
          else expect(Math.round(box!.x + box!.width / 2)).toBe(width / 2);
          const f = await fit(page, 'dialog[open]');
          expect(f.wide).toBe(width);
          // [NFR-16-x] Nothing in the sheet is wider than it (WebKit's fields grew a form, WP-136).
          const body = dialog.locator('.fw-bsheet__body');
          expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(
            0,
          );
          expect(f.small).toEqual([]);
          expect(f.overlaps).toEqual([]);
          await contrastOk(page);
        });
      }

      test(`[ACC-08][NFR-16] Family options in ${theme}: tidy, nothing overlapping, AA contrast`, async ({
        page,
      }) => {
        await page.goto(`/dev/family?theme=${theme}&state=pending`);
        await expect(page.getByRole('heading', { name: 'Family options', level: 1 })).toBeVisible();
        const f = await fit(page);
        expect(f.wide).toBe(width);
        expect(f.small).toEqual([]);
        expect(f.overlaps).toEqual([]);
        await contrastOk(page);
      });
    }
  });
}

test.describe('what Home says', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('[NFR-17][US-109][NFR-13-k] what needs you, then heads-ups, each a row with its place at the end', async ({
    page,
  }) => {
    await page.goto('/dev/home');
    const needs = page.getByRole('list', { name: 'Needs you' });
    await expect(needs.getByRole('listitem')).toHaveText([
      /2 check-offs wait for you/,
      /1 reward request waits for you/,
      /School can’t sync/,
    ]);
    // The whole row is the link, its place at its end (D-165 (9)).
    await expect(needs.getByRole('link', { name: /Review$/ })).toHaveAttribute(
      'href',
      '/admin/today',
    );
    await expect(needs.getByRole('link', { name: /Decide$/ })).toHaveAttribute(
      'href',
      '/admin/rewards',
    );
    const heads = page.getByRole('list', { name: 'Heads-up' });
    await expect(heads).toContainText('Den hasn’t been seen for 3 days');
    await expect(heads).toContainText('No school menu for next week yet');
    await expect(heads.getByRole('link', { name: /School menus$/ })).toHaveAttribute(
      'href',
      '/admin/meals/menus',
    );
    // Nothing to look at: one calm line, and no heads-up list.
    await page.goto('/dev/home?state=quiet');
    await expect(page.getByText('Nothing needs you right now.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Heads-up' })).toHaveCount(0);
  });

  test('[NFR-17-b][US-109] each tile opens its place; the school tiles need a school year', async ({
    page,
  }) => {
    await page.goto('/dev/home');
    const quick = page.getByRole('list', { name: 'Quick actions' });
    for (const [name, href] of [
      ['Add a chore', '/admin/chores/new'],
      ['Add a task', '/admin/chores/new?kind=task'],
      ['Add a reward', '/admin/rewards/new'],
      ['Add a goal', '/admin/goals/new'],
      ['School menu', '/admin/meals/menus'],
      // [MEAL-12][US-709] The lunch picks (WP-73): the lunch week the page's Tuesday is in.
      ['School lunches Maya: 1 day to pick', '/admin/meals?week=2026-10-12#lunch'],
    ] as const) {
      await expect(quick.getByRole('link', { name })).toHaveAttribute('href', href);
    }
    // Penalties off: no Give a penalty. Refresh school menu has left Home.
    await expect(quick.getByRole('button', { name: 'Give a penalty' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Refresh school menu' })).toHaveCount(0);
    await page.goto('/dev/home?penalties=1');
    await expect(quick.getByRole('button', { name: 'Give a penalty' })).toBeVisible();
    // [MEAL-12] No child with school lunch: no School lunches.
    await page.goto('/dev/home?lunch=none');
    await expect(quick.getByRole('link', { name: 'School menu' })).toBeVisible();
    await expect(quick.getByText('School lunches')).toHaveCount(0);
    // No school year: Set up school stands in for the three school tiles.
    await page.goto('/dev/home?school=none');
    await expect(quick.getByRole('link', { name: 'Set up school' })).toHaveAttribute(
      'href',
      '/admin/school',
    );
    for (const name of ['School today', 'School lunches', 'School menu']) {
      await expect(quick.getByText(name)).toHaveCount(0);
    }
  });

  test('[NFR-17-c][SCH-01][NFR-13-l] the sheets: the penalty form with Give on top, Plan this week or New meal, School today', async ({
    page,
  }) => {
    await page.goto('/dev/home?penalties=1');
    const quick = page.getByRole('list', { name: 'Quick actions' });
    // [PTS-09] Give a penalty: its form, as it was (WP-120).
    await expect(page.getByRole('form', { name: 'Give a penalty' })).toHaveCount(0);
    await quick.getByRole('button', { name: 'Give a penalty' }).click();
    const penalty = page.getByRole('dialog', { name: 'Give a penalty' });
    await expect(penalty.getByRole('form', { name: 'Give a penalty' })).toBeVisible();
    // Give is on the sheet's top bar, off until someone is chosen; the form has no button of its own.
    const give = penalty.getByRole('button', { name: 'Give', exact: true });
    await expect(give).toBeDisabled();
    await expect(penalty.getByRole('button', { name: 'Give the penalty' })).toHaveCount(0);
    await penalty.locator('label', { hasText: 'Leo' }).click();
    await expect(penalty.getByRole('radio', { name: 'Leo' })).toBeChecked();
    await expect(give).toBeEnabled();
    await penalty.getByRole('button', { name: 'Cancel' }).click();
    await expect(penalty).toBeHidden();
    // Add a meal: two ways, each with its icon.
    await quick.getByRole('button', { name: 'Add a meal' }).click();
    const meal = page.getByRole('dialog', { name: 'Add a meal' });
    await expect(meal.getByRole('link', { name: /^Plan this week/ })).toHaveAttribute(
      'href',
      '/admin/meals?add=1#add',
    );
    await expect(meal.getByRole('link', { name: /^New meal/ })).toHaveAttribute(
      'href',
      '/admin/meals/library?add=1#add-meal',
    );
    await expect(meal.locator('.fw-cell__icon svg')).toHaveCount(2);
    await meal.getByRole('button', { name: 'Close' }).click();
    // School today: its line, No school today, and Add a day off in place (WP-94).
    const today = quick.getByRole('button', { name: 'School today A school day' });
    await today.click();
    const school = page.getByRole('dialog', { name: 'School today' });
    await expect(school.getByRole('button', { name: 'No school today' })).toBeVisible();
    await unfold(foldOf(page, 'Add a day off'));
    await expect(
      school.getByRole('form', { name: 'Add a day off' }).getByLabel('Kind'),
    ).toHaveValue('other');
    // A snow day today: its Undo instead; the weekend says so.
    await page.goto('/dev/home?school=off&open=school');
    await expect(
      quick.getByRole('button', { name: 'School today No school: Snow day' }),
    ).toBeVisible();
    const off = page.getByRole('dialog', { name: 'School today' });
    await expect(off.getByText('No school today: Snow day')).toBeVisible();
    await expect(off.getByRole('button', { name: 'Undo' })).toBeVisible();
    await expect(off.getByRole('button', { name: 'No school today' })).toHaveCount(0);
    await page.goto('/dev/home?school=weekend');
    await expect(
      quick.getByRole('button', { name: 'School today No school: the weekend' }),
    ).toBeVisible();
  });

  test('[NFR-17-c][MEAL-01][MEAL-02] Plan this week and New meal open their Add, nothing chosen yet', async ({
    page,
  }) => {
    // [NFR-13-v][NFR-13-x] Each opens its sheet on Meals and the Meal library (WP-134, D-166).
    await page.goto('/dev/meals?add=open');
    await expect(page.getByRole('dialog', { name: 'Add to the plan' })).toBeVisible();
    await page.goto('/dev/meals?page=library&add=open');
    await expect(page.getByRole('dialog', { name: 'Add a meal' })).toBeVisible();
    // Without it, the sheet stays closed (the library has meals).
    await page.goto('/dev/meals?page=library');
    await expect(page.getByRole('heading', { name: 'Meal library', level: 1 })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Add a meal' })).toBeHidden();
  });

  test('[NFR-17-f][NFR-13-l][NFR-16] by keyboard: a sheet keeps the focus, closes on Escape, the scrim, Close or Cancel, and gives it back', async ({
    page,
    browserName,
  }) => {
    await page.goto('/dev/home?penalties=1');
    const tile = page
      .getByRole('list', { name: 'Quick actions' })
      .getByRole('button', { name: 'Add a meal' });
    await tile.focus();
    await page.keyboard.press('Enter');
    const meal = page.getByRole('dialog', { name: 'Add a meal' });
    await expect(meal).toBeVisible();
    await expect(tile).toHaveAttribute('aria-expanded', 'true');
    // Tab and Shift+Tab go round Close, Plan this week and New meal, never out to the page.
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
      expect(
        await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open]'))),
      ).toBe(true);
    }
    // Safari's Tab skips links by default, so there only the focus staying inside is checked.
    if (browserName === 'chromium') {
      expect(new Set(seen.map((t) => t.split(' ')[0]))).toEqual(new Set(['Close', 'Plan', 'New']));
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(
        await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open]'))),
      ).toBe(true);
    }
    // Escape closes it, and the focus is back on its tile.
    await page.keyboard.press('Escape');
    await expect(meal).toBeHidden();
    await expect(tile).toBeFocused();
    await expect(tile).toHaveAttribute('aria-expanded', 'false');
    // A tap on the scrim closes it too.
    await tile.click();
    await expect(meal).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(meal).toBeHidden();
    await expect(tile).toBeFocused();
    // So does Cancel, the focus back on Give a penalty.
    const give = page
      .getByRole('list', { name: 'Quick actions' })
      .getByRole('button', { name: 'Give a penalty' });
    await give.click();
    const penalty = page.getByRole('dialog', { name: 'Give a penalty' });
    await penalty.getByRole('button', { name: 'Cancel' }).click();
    await expect(penalty).toBeHidden();
    await expect(give).toBeFocused();
  });
});

test.describe('Family options', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[ACC-08][US-110] the week starts on a day; a change waits for next week, and can be kept as is', async ({
    page,
  }) => {
    await page.goto('/dev/family');
    const week = page.getByRole('region', { name: 'The week' });
    await unfold(foldOf(page, 'The week'));
    await expect(week).toContainText('The week starts on Sunday.');
    await expect(week.getByRole('button', { name: /^Keep/ })).toHaveCount(0);
    await page.goto('/dev/family?state=pending');
    await unfold(foldOf(page, 'The week'));
    await expect(week).toContainText(
      'The week starts on Sunday. From Monday, Oct 19, it starts on Monday.',
    );
    await expect(week.getByLabel('Start the week on')).toHaveValue('1');
    await expect(week.getByRole('button', { name: 'Keep Sunday' })).toBeVisible();
  });

  test('[CHR-05][NFR-16] check-offs: each choice on a line of its own', async ({ page }) => {
    await page.goto('/dev/family');
    await unfold(foldOf(page, 'Check-offs'));
    const form = page.getByRole('form', { name: 'Check-offs', exact: true });
    const [a, b] = await Promise.all([
      form.getByText('It counts straight away').boundingBox(),
      form.getByText('It waits for a parent').boundingBox(),
    ]);
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height);
  });

  test('[ACC-08] Family options holds check-offs, the weather, the admins and invites', async ({
    page,
  }) => {
    await page.goto('/dev/family');
    for (const name of ['Check-offs', 'Weather on the boards', 'Admins', 'Invite an admin']) {
      await expect(page.getByRole('region', { name })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Settings' }).last()).toHaveAttribute(
      'href',
      '/admin/settings',
    );
  });
});
