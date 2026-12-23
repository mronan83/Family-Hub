import { expect, test, type Page, measure } from './test';

// [NFR-16][D-127] The admin app's form controls as the approved mockups draw them (WP-100), and as
// WP-135's grouped forms draw them (D-167): fields in a group's rows, still filled with their edge. On the
// made-up family's /dev pages, no database. It runs as a desktop Chrome and as an iPhone in WebKit
// (Safari's engine, the `iphone` project): iPhone Safari draws its own field, list, date, radio, check
// box and file picker unless the app draws them, which Chrome never showed. Every page in Day and
// Evening; then the goal form's boxes and chips, a goal page's head, the folded icon picker, the file
// picker. The board's goal card is in board-repeating.spec.ts.

/** The admin pages with forms or buttons, each a made-up family's (WP-100's sweep). */
const PAGES = [
  '/dev/goals',
  '/dev/goals?form=new',
  '/dev/goals?form=repeating',
  '/dev/goals?form=steps',
  '/dev/goals?form=count-steps',
  '/dev/goals?form=weighted',
  '/dev/goals?form=family',
  '/dev/goals?form=perfect',
  '/dev/forms?form=chore',
  '/dev/forms?form=tag',
  '/dev/forms?form=member',
  '/dev/forms?form=calendar',
  '/dev/rewards',
  '/dev/meals',
  '/dev/meals?page=library',
  '/dev/menus',
  '/dev/family',
  '/dev/reminders',
  '/dev/settings',
  '/dev/admin',
  '/dev/admin?view=today',
  '/dev/admin?view=my',
];

/** Every shown control the app should draw that it doesn't, with what is wrong. */
function wrongControls(page: Page) {
  return measure(page, () => {
    const color = (v: string) => {
      const probe = document.createElement('span');
      probe.style.color = `var(${v})`;
      document.querySelector('.admin')!.append(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    };
    const soft = color('--text-soft');
    const primary = color('--primary');
    const shown = (el: Element) => el.getClientRects().length > 0;
    const wrong: string[] = [];
    const name = (el: Element) =>
      el.parentElement?.querySelector('.fw-pick__input')?.getAttribute('aria-label') ??
      el.getAttribute('aria-label') ??
      el.getAttribute('name') ??
      el.closest('label')?.textContent?.trim().slice(0, 40) ??
      el.tagName;
    const controls = [
      ...document.querySelectorAll(
        // [D-128] A date or time is its written face; the real field over it is see-through.
        'main input:not([type=hidden]):not(.fw-visually-hidden):not(.fw-seg__input):not(.fw-pick__input), main select, main textarea, main .fw-pick__face',
      ),
    ].filter(shown) as HTMLInputElement[];
    for (const el of controls) {
      const s = getComputedStyle(el);
      const appearance =
        s.getPropertyValue('appearance') || s.getPropertyValue('-webkit-appearance');
      if (appearance !== 'none') wrong.push(`${name(el)}: appearance ${appearance}`);
      if (el.type === 'file') wrong.push(`${name(el)}: the browser's own file picker`);
      if (el.type === 'radio' || el.type === 'checkbox') {
        const r = el.getBoundingClientRect();
        if (Math.round(r.width) !== 20 || Math.round(r.height) !== 20)
          wrong.push(`${name(el)}: ${r.width}×${r.height}, not 20×20`);
        const edge = s.borderTopColor;
        if (edge !== (el.checked ? primary : soft))
          wrong.push(`${name(el)}: edge ${edge}, checked ${el.checked}`);
        continue;
      }
      const r = el.getBoundingClientRect();
      if (r.height < 44) wrong.push(`${name(el)}: ${r.height} px tall`);
      if (s.borderTopLeftRadius !== '10px')
        wrong.push(`${name(el)}: radius ${s.borderTopLeftRadius}`);
      if (parseFloat(s.fontSize) < 16) wrong.push(`${name(el)}: text ${s.fontSize}`);
    }
    for (const b of [...document.querySelectorAll('main button, main a.fw-btn')].filter(shown)) {
      const r = b.getBoundingClientRect();
      if (r.height < 44) wrong.push(`${name(b)}: button ${r.height} px tall`);
    }
    return wrong;
  });
}

for (const theme of ['day', 'evening'] as const) {
  test(`[NFR-16-a][NFR-16-b] every admin page’s fields, lists, dates, radios and check boxes are the app’s, in ${theme}`, async ({
    page,
  }) => {
    for (const path of PAGES) {
      await test.step(path, async () => {
        await page.goto(`${path}${path.includes('?') ? '&' : '?'}theme=${theme}`);
        expect(await wrongControls(page), path).toEqual([]);
      });
    }
  });
}

test('[NFR-16-a][NFR-13-z] a field is filled, 10 px round, with a 3:1 edge and the focus ring', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  const name = page.getByRole('textbox', { name: 'Name' });
  const look = await measure(name, (el) => {
    const s = getComputedStyle(el);
    const probe = document.createElement('span');
    probe.style.color = 'var(--bg)';
    el.parentElement!.append(probe);
    const bg = getComputedStyle(probe).color;
    probe.remove();
    return { fill: s.backgroundColor, bg, radius: s.borderTopLeftRadius };
  });
  expect(look.fill).toBe(look.bg);
  expect(look.radius).toBe('10px');
  await name.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(name).toHaveCSS('outline-width', '3px');
});

test('[NFR-16-d][RWD-01-a] the goal form as groups: Who it’s for as faces, Repeats and What it pays as rows with a check', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Set a goal' });
  await test.step('Repeats: rows with a check, the chosen one bold and checked', async () => {
    const repeats = form.getByRole('radio', { name: 'Each week' });
    await form.locator('label.fw-checkrow', { hasText: 'Each week' }).click();
    await expect(repeats).toBeChecked();
    await expect(
      form.locator('label.fw-checkrow', { hasText: 'Each week' }).locator('.fw-checkrow__mark'),
    ).toBeVisible();
    // The radio is unseen: a tap on the row is a tap on the radio.
    await expect(repeats).toHaveClass(/fw-visually-hidden/);
  });
  await test.step('Who it’s for: faces, one chosen, the whole family as one more', async () => {
    const who = form.getByRole('group', { name: 'Who it’s for' });
    await expect(who.getByRole('radio')).toHaveCount(3);
    await expect(who.getByRole('radio', { name: 'Maya' })).toBeChecked();
    await who.locator('label', { hasText: 'The whole family' }).click();
    await expect(form.getByRole('switch', { name: /Every child meets it/ })).toBeVisible();
  });
  await test.step('the groups and their words: Points first, Something else; the bar’s Set the goal and Cancel', async () => {
    for (const title of ['Name', 'Who it’s for', 'Repeats', 'Dates', 'Rule', 'Picture']) {
      await expect(form.locator('.fw-group__title', { hasText: title }).first()).toBeVisible();
    }
    await expect(
      form.locator('label.fw-checkrow', { has: page.locator('input[name="payout"]') }),
    ).toHaveText(['Points', /^A reward from the shop/, 'Something else']);
    await expect(form.getByRole('radio', { name: 'Something else' })).toBeChecked();
    await expect(page.getByRole('button', { name: 'Set the goal' })).toHaveAttribute(
      'form',
      'goal-form',
    );
    await expect(page.getByRole('link', { name: 'Cancel' })).toHaveAttribute(
      'href',
      '/admin/goals',
    );
  });
});

test('[NFR-16-e][RWD-01-a] a goal’s page: ‹ Goals in the bar, its name and state, then its form; what is fixed is locked', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=repeating');
  const main = page.getByRole('main');
  // [NFR-13-z] ‹ Goals: the phone's bar or the laptop's, whichever is shown.
  const back = main
    .locator('.fw-formbar > a:first-child, .fw-formlap > a.fw-pagebar__back')
    .filter({ visible: true });
  await expect(back).toHaveText('Goals');
  await expect(back).toHaveAttribute('href', '/admin/goals');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(
    'Homework home every school day',
  );
  // Started: who it's for, how it repeats and its start are shown, locked, not offered.
  const form = page.getByRole('form');
  await expect(form.locator('.fw-fcell--read', { hasText: 'Who it’s for' })).toBeVisible();
  await expect(form.locator('.fw-fcell--read', { hasText: 'Each week' })).toBeVisible();
  await expect(form.getByText('Sep 14, 2026')).toBeVisible();
  await expect(form.getByRole('radio', { name: 'Maya' })).toHaveCount(0);
  // Goals: the heading above the goal cards, not inside a card.
  await page.goto('/dev/goals');
  const head = page.locator('header.fw-groc__head');
  await expect(head.getByRole('heading', { name: 'Goals', level: 1 })).toBeVisible();
  await expect(head.locator('xpath=..')).not.toHaveClass(/fw-card/);
});

test('[NFR-16-g][CHR-01-c] the icon is a row showing the chosen one; its sheet the search, the groups and the icons; Done keeps a choice, Cancel puts it back', async ({
  page,
}) => {
  await page.goto('/dev/goals?form=new');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Set a goal' });
  const row = form.getByRole('button', { name: /^Icon/ });
  await expect(row).toContainText('trophy');
  const sheet = page.getByRole('dialog', { name: 'Icon, shown when there’s no photo' });
  await row.click();
  await expect(sheet.getByText('Chosen: trophy')).toBeVisible();
  await expect(
    sheet.getByRole('group', { name: 'Icon groups' }).getByRole('button').first(),
  ).toHaveText('All');
  await sheet.getByRole('searchbox', { name: 'Find an icon' }).fill('fish');
  await sheet
    .locator('label', { has: page.getByRole('radio', { name: 'fish', exact: true }) })
    .click();
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();
  await expect(row).toContainText('fish');
  // Cancel puts back what was chosen when it opened.
  await row.click();
  await sheet.getByRole('searchbox', { name: 'Find an icon' }).fill('dog');
  await sheet
    .locator('label', { has: page.getByRole('radio', { name: 'dog', exact: true }) })
    .click();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
  await expect(row).toContainText('fish');
  // The choice is the form's own radio, in the closed sheet.
  await expect(form.locator('input[name="icon"][value="fish"]')).toBeChecked();
});

test('[NFR-16-c] a photo is chosen with the app’s button, and its name shows', async ({ page }) => {
  await page.goto('/dev/goals?form=new');
  const form = page.getByRole('form', { name: 'Set a goal' });
  await expect(form.getByText('No photo chosen')).toBeVisible();
  await expect(form.getByText('Choose a photo')).toBeVisible();
  await form.getByLabel('Photo (optional)').setInputFiles({
    name: 'bike.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  });
  await expect(form.getByText('bike.png')).toBeVisible();
});
