import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, sheetsSettled } from './test';
import { foldOf, unfold } from '../support/fold';

// [MENU-01..05][MEAL-05] School menus for a parent (WP-27) on /dev/menus: a made-up family, school
// and district, no database. Each menu with where it comes from, whose lunch it is, how its fetches
// are going (one that can't fetch keeps its menus and says why), its days (one the parent's own);
// adding one by picking the district's school; a file looked at before loading; the layout on a
// phone and a laptop in Day and Evening. Each menu a row of a grouped list with its facts, opened as
// its sheet by a tap after React has taken the page over (WP-134, D-166, D-110); + opens Add a school
// menu's sheet. Mon, Oct 12, 2026 at 9:15 am. The same page runs signed in in e2e/tests/menus.spec.ts.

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
async function fits(page: Page, width: number) {
  // A sheet that is still opening is measured once it has settled (WP-134).
  await sheetsSettled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-btn, main a.fw-pagebar__btn, main summary, main select, main input:not([type=hidden]):not(.fw-visually-hidden)',
      ),
    ]
      // What's on screen: a control inside a closed fold or sheet isn't drawn, whatever its box says.
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return (
          b.checkVisibility() &&
          r.height > 0 &&
          r.height < 44 &&
          type !== 'radio' &&
          type !== 'checkbox'
        );
      })
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

const menuList = (page: Page) => page.getByRole('list', { name: 'School menus' });
/** A menu's row: a button named by the menu's name. */
const row = (page: Page, name: string) => menuList(page).getByRole('button', { name, exact: true });
/** A sheet, named by its title. */
const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true });
/** Opens a menu's sheet by a tap on its row; waits until it is shown. */
async function openMenu(page: Page, name: string) {
  await row(page, name).click();
  await expect(sheet(page, name)).toBeVisible();
  return sheet(page, name);
}

for (const [device, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['laptop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`on a ${device}`, () => {
    test.use({ viewport });
    for (const theme of ['day', 'evening'] as const) {
      test(`[MENU-01][NFR-11][NFR-16-y] School menus fit a ${device} in ${theme}: the list, a menu’s sheet, the file and Add a school menu; no sideways scroll, 44 px targets, AA contrast`, async ({
        page,
      }) => {
        await open(page, `/dev/menus?theme=${theme}`);
        await fits(page, viewport.width);
        await contrastOk(page);
        // A menu's sheet with a day's Change open.
        const maple = await openMenu(page, 'Maple Elementary');
        await maple.locator('summary[aria-label="Change Thu, Oct 15"]').click();
        await expect(maple.getByRole('form', { name: 'Change Thu, Oct 15' })).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
        // [NFR-13-x] A tall sheet opened by the address sits whole on the screen: its top and Close
        // in view, not scrolled up out of it (WP-134's iPhone screen shot).
        await open(page, `/dev/menus?open=1&theme=${theme}`);
        const opened = sheet(page, 'Maple Elementary');
        await expect(opened).toBeVisible();
        await sheetsSettled(page);
        const placed = await opened.evaluate((d) => ({
          scrolled: d.scrollTop,
          top: d.querySelector('.fw-bsheet__panel')!.getBoundingClientRect().top,
        }));
        expect(placed.scrolled).toBe(0);
        expect(placed.top).toBeGreaterThanOrEqual(0);
        await expect(opened.getByRole('button', { name: 'Close' })).toBeInViewport();
        // A file looked at, in its menu's sheet.
        await open(page, `/dev/menus?file=1&theme=${theme}`);
        await expect(
          sheet(page, 'Oak Middle').getByRole('region', { name: 'The file holds' }),
        ).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
        // Add a school menu with the district's schools found.
        await open(page, `/dev/menus?add=1&theme=${theme}`);
        await expect(
          sheet(page, 'Add a school menu').getByRole('form', { name: 'Add a school menu' }),
        ).toBeVisible();
        await fits(page, viewport.width);
        await contrastOk(page);
      });
    }
  });
}

test('[MENU-01][MENU-02][US-801] each menu says where it comes from and whose lunch it is', async ({
  page,
}) => {
  await open(page, '/dev/menus');
  await expect(row(page, 'Maple Elementary').locator('.fw-cell__sub')).toContainText(
    'From Nutrislice · Maya and Leo · Fetched',
  );
  await expect(row(page, 'Oak Middle').locator('.fw-cell__sub')).toContainText('From a file');
  const maple = await openMenu(page, 'Maple Elementary');
  await expect(maple.getByText('From Nutrislice · Maple Elementary · Lunch')).toBeVisible();
  await expect(maple.getByText('Lunch for Maya and Leo')).toBeVisible();
  await expect(maple.getByText(/Fetched/).first()).toBeVisible();
});

test('[MENU-03][US-802] a day the parent changed is theirs; the feed’s days can be changed too', async ({
  page,
}) => {
  await open(page, '/dev/menus');
  const maple = await openMenu(page, 'Maple Elementary');
  const days = maple.getByRole('list', { name: 'Lunch at Maple Elementary' });
  await expect(days.getByRole('listitem')).toHaveCount(10);
  const trip = days.getByRole('listitem').filter({ hasText: 'Thu, Oct 15' });
  await expect(trip).toContainText('Field trip: bring a packed lunch');
  await expect(trip).toContainText('Yours');
  await expect(days.getByRole('listitem').filter({ hasText: 'Fri, Oct 16' })).toContainText(
    'No lunch: No School - Teacher Day',
  );
  await trip.locator('summary').click();
  const form = trip.getByRole('form', { name: 'Change Thu, Oct 15' });
  await expect(form.getByLabel('What’s for lunch')).toHaveValue('Field trip: bring a packed lunch');
  await expect(trip.getByRole('button', { name: 'Use Nutrislice’s menu again' })).toBeVisible();
  // A feed's own day has no "use the feed again": it is the feed's.
  const monday = days.getByRole('listitem').filter({ hasText: 'Mon, Oct 12' });
  await monday.locator('summary').click();
  await expect(monday.getByRole('button', { name: /Nutrislice/ })).toHaveCount(0);
  await expect(monday.getByLabel('What’s for lunch')).toHaveValue(
    // [MENU-06] A section a line, its options joined with "or" (WP-64).
    'Main Line: Chicken Nuggets or Carrot Sticks or Apple',
  );
});

test('[MENU-04][US-803] a feed that can’t fetch says why and keeps its menus', async ({ page }) => {
  await open(page, '/dev/menus');
  await expect(row(page, 'Cedar High').locator('.fw-cell__end')).toHaveText('Can’t fetch');
  const cedar = await openMenu(page, 'Cedar High');
  await expect(
    cedar.getByText('Nutrislice answered 503. FamilyWise tries again tomorrow.'),
  ).toBeVisible();
  await expect(cedar).toContainText('the menus below are kept until it works again');
  await expect(
    cedar.getByRole('list', { name: 'Lunch at Cedar High' }).getByRole('listitem'),
  ).toHaveCount(2);
  await expect(cedar.getByRole('button', { name: 'Fetch Cedar High now' })).toBeVisible();
});

test('[MENU-02][US-801] adding a Nutrislice menu: find the district’s schools, then pick the school and its menu', async ({
  page,
}) => {
  await page.goto('/dev/menus?add=1');
  // Schools found: Add a school menu's sheet is open at load.
  const form = sheet(page, 'Add a school menu').getByRole('form', { name: 'Add a school menu' });
  await expect(form.getByRole('radio', { name: /Nutrislice/ })).toBeChecked();
  await expect(form.getByRole('button', { name: 'Add the menu' })).toBeDisabled();
  const pick = form.getByRole('combobox', { name: 'School and menu' });
  await expect(pick.locator('option:not([disabled])')).toHaveText([
    'Cedar High · Lunch',
    'Maple Elementary · Breakfast',
    'Maple Elementary · Lunch',
    'Oak Middle · Lunch',
  ]);
  await pick.selectOption('maple-elementary/lunch');
  await expect(form.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue(
    'Maple Elementary',
  );
  await expect(form.getByRole('button', { name: 'Add the menu' })).toBeEnabled();
  // A file or typed in needs no district.
  await form.getByRole('radio', { name: /A file/ }).check();
  await expect(form.getByLabel('Your district on Nutrislice')).toHaveCount(0);
});

test('[MENU-03][US-802] a file is looked at before it loads: how many days, from when to when, the first few', async ({
  page,
}) => {
  await page.goto('/dev/menus?file=1');
  // A file looked at opens its menu's sheet, Load a file into open.
  const oak = sheet(page, 'Oak Middle');
  const held = oak.getByRole('region', { name: 'The file holds' });
  await expect(held).toContainText('20 days, Mon, Oct 12 to Fri, Nov 6.');
  await expect(held.getByRole('listitem')).toHaveCount(5);
  await expect(oak.getByRole('button', { name: 'Load 20 days' })).toBeVisible();
});

// [MENU-03-a] Look at the file and Load answer in the menu's sheet, which stays open (WP-142). Its save is
// held (never answered), so the sheet is read while the request is out: the button's "Reading…" is the
// sign the form was sent.
test('[MENU-03-a][US-802] Look at the file and Load keep the menu’s sheet open: the preview, then the loaded days, show in it', async ({
  page,
}) => {
  await page.route('**/dev/menus**', (route) =>
    route.request().method() === 'POST' ? undefined : route.fallback(),
  );
  await open(page, '/dev/menus');
  const oak = await openMenu(page, 'Oak Middle');
  const load = oak.getByRole('form', { name: 'Load a file into Oak Middle' });
  await unfold(foldOf(page, 'Load a file into Oak Middle'));
  await load.getByLabel('Menu file (CSV)').setInputFiles({
    name: 'oak.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('date,item\n2026-10-13,Pizza\n'),
  });
  const sent = page.waitForRequest((r) => r.method() === 'POST');
  await load.getByRole('button', { name: 'Look at the file' }).click();
  await sent;
  await expect(load.getByRole('button', { name: 'Reading…' })).toBeVisible();
  await expect(oak).toHaveAttribute('data-state', 'open');

  await open(page, '/dev/menus?file=1');
  const held = sheet(page, 'Oak Middle');
  const loading = page.waitForRequest((r) => r.method() === 'POST');
  await held.getByRole('button', { name: 'Load 20 days' }).click();
  await loading;
  await expect(held.getByRole('button', { name: 'Reading…' })).toBeVisible();
  await expect(held).toHaveAttribute('data-state', 'open');
});

// [NFR-18][D-120][NFR-13-x] School menus as a grouped list (WP-134, D-166): each menu a row that
// opens its sheet; inside it, Load a file into and Add a day to stay folds, as the fold audit draws them.
const folds = (page: Page) => page.locator('main details:is(.fw-fold, .fw-card.fw-fold > details)');
const header = (page: Page, name: string) => foldOf(page, name).locator(':scope > summary');

for (const [device, viewport] of [
  ['phone', { width: 390, height: 844 }],
  ['laptop', { width: 1280, height: 800 }],
] as const) {
  test.describe(`School menus as a grouped list on a ${device}`, () => {
    test.use({ viewport });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-18-g][US-111][MENU-04][D-120][NFR-13-x][NFR-16-y] each menu a row with its facts; a row opens its sheet, + opens Add a school menu, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/menus${theme === 'evening' ? '?theme=evening' : ''}`);

        await test.step('at first: the bar, the title, each menu’s row with its facts and the warning; no sheet open', async () => {
          const bar = page.getByRole('navigation', { name: 'School menus' });
          await expect(bar.getByRole('link', { name: 'Meals' })).toHaveAttribute(
            'href',
            '/admin/meals#lunch',
          );
          await expect(bar.getByRole('button', { name: 'Add a school menu' })).toBeVisible();
          await expect(page.getByRole('heading', { name: 'School menus', level: 1 })).toBeVisible();
          await expect(page.getByRole('heading', { name: /^Menus/, level: 2 })).toHaveText(
            'Menus3',
          );
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await expect(menuList(page).getByRole('button')).toHaveCount(3);
          for (const name of ['Maple Elementary', 'Oak Middle', 'Cedar High'])
            await expect(row(page, name)).toHaveAttribute('aria-expanded', 'false');
          await expect(row(page, 'Maple Elementary').locator('.fw-cell__title')).toHaveText(
            'Maple Elementary',
          );
          await expect(row(page, 'Maple Elementary').locator('.fw-cell__sub')).toHaveText(
            'From Nutrislice · Maya and Leo · Fetched 6:29 am · 9 days in the next four weeks',
          );
          await expect(row(page, 'Oak Middle').locator('.fw-cell__sub')).toHaveText(
            'From a file · nobody yet · 5 days in the next four weeks',
          );
          await expect(row(page, 'Cedar High').locator('.fw-cell__sub')).toContainText(
            'From Nutrislice · nobody yet · last fetched Sun, Oct 11 at 6:29 am · 2 days in the next four weeks',
          );
          // Cedar High can't fetch, so its row says so; the others don't.
          await expect(row(page, 'Cedar High').locator('.fw-cell__end')).toBeVisible();
          await expect(row(page, 'Cedar High').locator('.fw-cell__end')).toHaveText('Can’t fetch');
          await expect(menuList(page).locator('.fw-cell__end')).toHaveCount(1);
          // Inside the sheets: Oak Middle's Load a file into, and each menu's Add a day to, closed.
          await expect(folds(page)).toHaveCount(4);
          for (const d of await folds(page).all()) await expect(d).not.toHaveAttribute('open');
          await expect(page.getByRole('list', { name: 'Lunch at Maple Elementary' })).toBeHidden();
          await fits(page, viewport.width);
          await contrastOk(page);
        });

        await test.step('Maple Elementary’s row opens its sheet: its weeks, Add a day to, then Fetch now, Rename and Remove apart', async () => {
          const maple = await openMenu(page, 'Maple Elementary');
          await expect(row(page, 'Maple Elementary')).toHaveAttribute('aria-expanded', 'true');
          const days = maple.getByRole('list', { name: 'Lunch at Maple Elementary' });
          await expect(days).toBeVisible();
          expect(await maple.locator('h3').allTextContents()).toEqual([
            'Add a day to Maple Elementary',
            'Menu',
          ]);
          const addDay = foldOf(page, 'Add a day to Maple Elementary');
          expect((await days.boundingBox())!.y).toBeLessThan((await addDay.boundingBox())!.y);
          await expect(addDay).not.toHaveAttribute('open');
          const apart = maple.locator('.fw-fold__apart');
          await expect(
            apart.getByRole('button', { name: 'Fetch Maple Elementary now' }),
          ).toBeVisible();
          await expect(apart.getByRole('form', { name: 'Rename Maple Elementary' })).toBeVisible();
          // Removing still asks first.
          await expect(apart.getByRole('button', { name: 'Remove Maple Elementary' })).toBeHidden();
          await apart.locator('summary', { hasText: 'Remove Maple Elementary' }).click();
          await expect(
            apart.getByRole('button', { name: 'Remove Maple Elementary' }),
          ).toBeVisible();
          await header(page, 'Add a day to Maple Elementary').click();
          await expect(addDay).toHaveAttribute('open', '');
          await expect(
            maple.getByRole('form', { name: 'Add a day to Maple Elementary' }),
          ).toBeVisible();
          await fits(page, viewport.width);
          await contrastOk(page);
          // Close goes back to the list, Cedar High's warning still on its row.
          await maple.getByRole('button', { name: 'Close' }).click();
          await expect(maple).toBeHidden();
          await expect(row(page, 'Maple Elementary')).toHaveAttribute('aria-expanded', 'false');
          await expect(row(page, 'Cedar High').locator('.fw-cell__end')).toBeVisible();
        });

        await test.step('Oak Middle’s Load a file into, then + opens Add a school menu; the page still fits', async () => {
          const oak = await openMenu(page, 'Oak Middle');
          await header(page, 'Load a file into Oak Middle').click();
          await expect(
            oak.getByRole('form', { name: 'Load a file into Oak Middle' }),
          ).toBeVisible();
          await fits(page, viewport.width);
          await oak.getByRole('button', { name: 'Close' }).click();
          await expect(oak).toBeHidden();
          await page
            .getByRole('navigation', { name: 'School menus' })
            .getByRole('button', { name: 'Add a school menu' })
            .click();
          const add = sheet(page, 'Add a school menu');
          await expect(add).toBeVisible();
          await expect(add.getByRole('form', { name: 'Add a school menu' })).toBeVisible();
          await fits(page, viewport.width);
          await contrastOk(page);
        });
      });
    }
  });
}

test('[NFR-18-i][D-120][NFR-13-x] a menu just saved in comes back with its sheet open, the others closed; with none, Add a school menu’s sheet is open', async ({
  page,
}) => {
  await open(page, '/dev/menus?open=3');
  await expect(sheet(page, 'Cedar High')).toBeVisible();
  await expect(
    sheet(page, 'Cedar High').getByRole('list', { name: 'Lunch at Cedar High' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  for (const name of ['Maple Elementary', 'Oak Middle', 'Add a school menu'])
    await expect(sheet(page, name)).toBeHidden();
  await open(page, '/dev/menus?state=empty');
  await expect(sheet(page, 'Add a school menu')).toBeVisible();
  await expect(page.getByText('No school menus yet. Add one with +.')).toBeAttached();
});
