import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, sheetsSettled, test, type Page } from './test';

// [CHR-10][CHR-10-a] The household's tags on /dev/tags (WP-137, D-170 (10)): the made-up family's
// Morning, Kitchen, Bedroom and School, each with its icon, and Garden archived; no database. Each
// tag a row (its icon in its color, its name, how many items) that opens Edit as a sheet (Name, then
// Color and Icon as rows; Save on its bar); ⋯ holds Edit, See its items and Archive in red, which
// asks first; + opens Add a tag; Archived a row that opens a sheet with Restore. On a phone and a
// laptop, in Day and Evening. Taps wait for React to take the page over (D-110). The same page saves
// on the preview in e2e/tests/chores.spec.ts and e2e/tests/icons.spec.ts.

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

/** No sideways scroll, and every control on screen at least 44 px tall (the admin's touch size). */
async function fits(page: Page) {
  await sheetsSettled(page);
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-pagebar__btn, main a.fw-cell__hit, main input, main select',
      ),
    ]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return r.height > 0 && r.height < 44 && !['checkbox', 'radio', 'hidden'].includes(type);
      })
      .map((b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

const list = (page: Page) => page.getByRole('list', { name: 'Tags', exact: true });
/** A tag's row: the button on its words that opens Edit. */
const row = (page: Page, name: string) =>
  list(page)
    .locator('button.fw-tagrow__hit')
    .filter({ hasText: new RegExp(`^${name}`) });
const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true });

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      // The page and each of its sheets, one test each: a sheet holding the icon picker has every
      // icon in it, which axe reads one by one.
      for (const [what, url, title] of [
        ['the page', '/dev/tags', null],
        ['Edit', '/dev/tags?open=Kitchen', 'Edit Kitchen'],
        ['⋯', '/dev/tags?menu=Kitchen', 'Kitchen'],
        ['Archived', '/dev/tags?open=archived', 'Archived'],
      ] as const) {
        test(`[CHR-10-a][NFR-11] Tags fits ${device} in ${theme}, ${what}: no sideways scroll, 44 px controls, AA contrast`, async ({
          page,
        }) => {
          await open(
            page,
            `${url}${theme === 'evening' ? `${url.includes('?') ? '&' : '?'}theme=evening` : ''}`,
          );
          if (title) await expect(sheet(page, title)).toBeVisible();
          else await expect(page.locator('dialog[open]')).toHaveCount(0);
          await fits(page);
          await contrastOk(page);
        });
      }
    }
  });
}

test('[CHR-10-a][D-170] each tag a row with its items; the row opens Edit as a sheet; ⋯ holds Edit, See its items and Archive (asks first); + adds; Archived opens a sheet with Restore', async ({
  page,
}) => {
  await open(page, '/dev/tags');

  await test.step('the page: ‹ Settings and + in its bar; each tag a row, its icon in its color, its items', async () => {
    const bar = page.getByRole('navigation', { name: 'Tags' });
    await expect(bar.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/admin/settings',
    );
    await expect(bar.getByRole('button', { name: 'Add a tag' })).toBeVisible();
    await expect(
      groupOf(page, 'Our tags').getByRole('button', { name: 'Add a tag' }),
    ).toBeVisible();
    await expect(list(page).locator('button.fw-tagrow__hit')).toHaveText([
      'Morning4 items',
      'Kitchen3 items',
      'Bedroom2 items',
      'School3 items',
    ]);
    const icon = row(page, 'Kitchen').locator('.fw-tagrow__icon');
    await expect(icon).toHaveAttribute('style', /--member-3-line/);
    await expect(icon.locator('svg')).toHaveCount(1);
    await expect(
      page.getByText('Filter Chores by a tag, and set goals that count it.'),
    ).toBeVisible();
  });

  await test.step('a tap on the row opens Edit: Name, then Color and Icon as rows; Save on its bar', async () => {
    await row(page, 'Kitchen').click();
    const edit = sheet(page, 'Edit Kitchen');
    await expect(edit).toBeVisible();
    const form = edit.getByRole('form', { name: 'Edit Kitchen' });
    await expect(groupOf(form, 'Name').getByRole('textbox', { name: 'Name' })).toHaveValue(
      'Kitchen',
    );
    await expect(form.getByRole('button', { name: /^Color/ })).toHaveText('ColorOrange');
    await expect(form.getByRole('button', { name: /^Icon\b/ })).toContainText('utensils');
    const save = edit.getByRole('button', { name: 'Save Kitchen' });
    await expect(save).toHaveText('Save');
    await expect(save).toHaveAttribute('form', (await form.getAttribute('id'))!);
    await edit.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(edit).toBeHidden();
  });

  await test.step('⋯ holds Edit, See its items and Archive in red; Edit opens the same sheet', async () => {
    await page.getByRole('button', { name: 'More for Kitchen', exact: true }).click();
    const more = sheet(page, 'Kitchen');
    await expect(more).toBeVisible();
    await expect(more.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
    await expect(
      more.locator(':scope .fw-group__list > li .fw-cell__title').filter({ visible: true }),
    ).toHaveText(['Edit', 'See its 3 items', 'Archive Kitchen']);
    await expect(more.getByRole('link', { name: 'See its 3 items' })).toHaveAttribute(
      'href',
      '/admin/chores?tag=c4000000-0000-4000-8000-000000000002',
    );
    await expect(
      more.locator('li.fw-cell--danger').first().locator(':scope > button .fw-cell__title'),
    ).toHaveText('Archive Kitchen');
    await expect(
      more.getByText(
        'Archived tags stay on their items and goals, and aren’t offered for new ones.',
      ),
    ).toBeVisible();
    await more.getByRole('button', { name: 'Edit Kitchen' }).click();
    await expect(more).toBeHidden();
    await expect(sheet(page, 'Edit Kitchen')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page, 'Edit Kitchen')).toBeHidden();
  });

  await test.step('Archive asks first, in a sheet that says what happens', async () => {
    await page.getByRole('button', { name: 'More for Kitchen', exact: true }).click();
    const more = sheet(page, 'Kitchen');
    await more.locator('li.fw-cell--danger').first().getByRole('button').click();
    const ask = sheet(page, 'Archive Kitchen?');
    await expect(ask).toBeVisible();
    await expect(ask).toContainText('It’s no longer offered for items.');
    await expect(ask).toContainText('keep it');
    await expect(ask.getByRole('button', { name: 'Archive Kitchen' })).toBeVisible();
    await ask.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(ask).toBeHidden();
    await more.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(more).toBeHidden();
  });

  await test.step('+ opens Add a tag: the same sheet, Add on its bar', async () => {
    await page
      .getByRole('navigation', { name: 'Tags' })
      .getByRole('button', { name: 'Add a tag' })
      .click();
    const add = sheet(page, 'Add a tag');
    await expect(add).toBeVisible();
    const form = add.getByRole('form', { name: 'Add a tag' });
    await expect(form.getByRole('textbox', { name: 'Name' })).toHaveValue('');
    await expect(form.getByRole('button', { name: /^Color/ })).toHaveText('ColorTeal');
    await expect(form.getByRole('button', { name: /^Icon\b/ })).toHaveText('IconNo icon');
    await expect(add.getByRole('button', { name: 'Add', exact: true })).toHaveAttribute(
      'form',
      (await form.getAttribute('id'))!,
    );
    await page.keyboard.press('Escape');
    await expect(add).toBeHidden();
  });

  await test.step('Archived a row that opens a sheet with Restore', async () => {
    const archived = list(page)
      .locator(':scope > li > button.fw-cell__hit')
      .filter({ hasText: /^Archived/ });
    await expect(archived).toHaveText('ArchivedGarden');
    await archived.click();
    const s = sheet(page, 'Archived');
    await expect(s).toBeVisible();
    await expect(s).toContainText('Not offered for items any more');
    const restore = s.getByRole('list', { name: 'Archived tags' }).getByRole('button', {
      name: 'Restore Garden',
    });
    await expect(restore).toHaveText('Restore');
    await expect(restore).toHaveAttribute('type', 'submit');
  });
});

test('[CHR-10-a][NFR-18-i] a tag edited comes back with Edit open; Archived after an archive; with none yet, Add a tag is open', async ({
  page,
}) => {
  await open(page, '/dev/tags?open=Kitchen');
  await expect(sheet(page, 'Edit Kitchen')).toBeVisible();
  await expect(sheet(page, 'Add a tag')).toBeHidden();
  await open(page, '/dev/tags?open=archived');
  await expect(sheet(page, 'Archived')).toBeVisible();
  await expect(sheet(page, 'Edit Kitchen')).toBeHidden();
  await open(page, '/dev/tags?state=empty');
  await expect(list(page)).toContainText('No tags yet. Add one with +.');
  await expect(sheet(page, 'Add a tag')).toBeVisible();
});
