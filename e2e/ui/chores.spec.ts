import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, sheetsSettled } from './test';

// [CHR-21][CHR-22][CHR-23][NFR-16][NFR-18] Chores and tasks in four sections (WP-96, D-132) on
// /dev/chores: the made-up demo family, no database, today Wed, Oct 14. [NFR-13-y][D-167] On the
// redesign (WP-135): grouped lists, the faces in one row, Filters a row that opens its sheet on a
// phone and a column on a laptop, Completed and Archived rows that open sheets, ⋯ a sheet. The page at
// 390 and 1280 px in Day and Evening, in Chrome, as an iPhone in WebKit and as Safari on a Mac
// (desktop WebKit at 1280 px); a ⋯ sheet opened by a tap and by a press and hold; Do again's sheet;
// an item's page and Duplicate's form; the Meal library's and Tags' ⋯ rows. Taps wait for React to
// take the page over (D-110). The same flows run signed in on the database in
// e2e/tests/chore-sections.spec.ts.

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

/** No sideways scroll, and every control at least 44 px tall (the admin's touch size). */
async function fits(page: Page) {
  // A sheet that is still springing open is measured once it is at rest (WP-134).
  await sheetsSettled(page);
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.fw-btn, main a.fw-chip, main a.fw-facechip, main a.fw-seg__item, main a.fw-segmented__opt, main a.fw-checkrow, main a.fw-cell__hit, main a.fw-row__mi, main summary, main select, main input:not([type=hidden]):not([type=file])',
      ),
    ]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return r.height > 0 && r.height < 44 && type !== 'checkbox' && type !== 'radio';
      })
      .map((b) => b.getAttribute('aria-label') ?? b.textContent),
  );
  expect(small).toEqual([]);
}

const rows = (page: Page, list: string) =>
  page.getByRole('list', { name: list, exact: true }).getByRole('listitem');
/** The ⋯ button of a row, and its sheet. */
const moreFor = (page: Page, title: string) =>
  page.getByRole('button', { name: `More for ${title}`, exact: true });
const menuOf = (page: Page, title: string) =>
  page.getByRole('dialog', { name: title, exact: true });
/** A row that opens a sheet, by its title. */
const rowButton = (page: Page, title: string | RegExp) =>
  page.locator('button.fw-cell__hit', { hasText: title }).filter({ visible: true }).first();
const laptop = (page: Page) => page.viewportSize()!.width >= 900;

test.describe('Chores in four sections', () => {
  for (const theme of ['day', 'evening'] as const) {
    test(`[NFR-13-y][CHR-21-g][NFR-16-z] the groups: Scheduled by heading and Recurring, Completed and Archived as rows; fits in ${theme}`, async ({
      page,
    }) => {
      await open(page, `/dev/chores?theme=${theme}`);
      await expect(page.getByRole('heading', { name: 'Chores and tasks', level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Add a chore or a task' })).toHaveAttribute(
        'href',
        '/admin/chores/new',
      );
      await expect(page.getByRole('heading', { name: 'Scheduled', level: 2 })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Recurring · 10', level: 2 })).toBeVisible();
      // Scheduled: a group for each heading, Overdue first.
      for (const [heading, titles] of [
        ['Overdue', ['Book the dentist', 'Return the library books']],
        ['Today', ['Pay the school trip fee', 'Pack for the sleepover']],
        ['This week', ['Buy Leo’s football boots', 'Wash the car']],
        ['Later', ['Carve the pumpkins', 'Renew the passports', 'Anniversary gift']],
      ] as const) {
        await expect(rows(page, heading).locator('.fw-row__name')).toHaveText([...titles]);
      }
      await expect(rows(page, 'This week').filter({ hasText: 'Wash the car' })).toContainText(
        'Chore Once, Sat, Oct 17 · 10:00 am · Maya, Leo · 1 of 2 done · +15',
      );
      await expect(rows(page, 'Recurring').first()).toContainText(
        'Chore Every day · 7:30 am · Maya, Leo, each their own · +5',
      );
      await expect(rows(page, 'Recurring').filter({ hasText: 'furnace' })).toContainText(
        'Overdue since Thu, Oct 1',
      );
      // Completed and Archived: rows saying what's inside.
      await expect(rowButton(page, 'Completed')).toContainText(
        '12 done · 1 missed · latest Tue, Oct 13',
      );
      await expect(rowButton(page, 'Archived')).toContainText('3 archived');
      if (laptop(page)) {
        // The filters stand open in the column beside the list.
        await expect(
          page.getByRole('list', { name: 'Tag' }).filter({ visible: true }),
        ).toBeVisible();
      } else {
        await expect(rowButton(page, 'Filters')).toContainText(
          'Any tag · Chores and tasks · Any time',
        );
      }
      await fits(page);
      await contrastOk(page);

      // Completed's sheet and Archived's.
      await rowButton(page, 'Completed').click();
      const done = page.getByRole('dialog', { name: 'Completed' });
      await expect(done.getByRole('list', { name: 'Completed' }).getByRole('listitem')).toHaveCount(
        13,
      );
      await expect(done.getByRole('listitem').filter({ hasText: 'recital' })).toContainText(
        'Missed Sat, Oct 10',
      );
      await fits(page);
      await contrastOk(page);
      await page.keyboard.press('Escape');
      await expect(done).toBeHidden();
      await rowButton(page, 'Archived').click();
      const archived = page.getByRole('dialog', { name: 'Archived' });
      await expect(archived.locator('.fw-row__name')).toHaveText([
        'Recorder practice',
        'Swim bag ready',
        'Sell the old bike',
      ]);
      await fits(page);
    });
  }

  test('[CHR-21-j][CHR-21-g] the filters: Tag rows, Kind and Time of day, each applied as tapped; a face chosen filters every group', async ({
    page,
  }) => {
    await open(page, '/dev/chores?who=Maya');
    const chips = page.getByRole('group', { name: 'Whose' });
    await expect(chips.getByRole('button', { name: 'Maya' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(chips.getByRole('button', { name: 'Leo' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(chips.getByRole('link', { name: 'Clear' })).toHaveAttribute(
      'href',
      '/admin/chores',
    );
    // Every row left is for Maya.
    const lines = await page
      .locator('.fw-chores__cols > div:first-child .fw-chorerow .fw-cell__sub')
      .evaluateAll((els) =>
        els.filter((e) => e.getClientRects().length > 0).map((e) => e.textContent),
      );
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((l) => !l?.includes('Maya'))).toEqual([]);
    await expect(rowButton(page, 'Completed')).toContainText('done · 1 missed for Maya');
    await expect(rowButton(page, 'Archived')).toContainText('1 archived');

    await open(page, '/dev/chores?tag=Kitchen&open=more');
    const where = laptop(page)
      ? page.locator('.fw-chores__side')
      : page.getByRole('dialog', { name: 'Filters' });
    await expect(where.getByRole('list', { name: 'Tag' }).getByRole('link')).toHaveText([
      'Any tag',
      'Kitchen',
      'Morning',
      'School',
    ]);
    await expect(where.getByRole('link', { name: 'Kitchen' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(where.getByRole('group', { name: 'Kind' }).getByRole('link')).toHaveText([
      'Both',
      'Chores',
      'Tasks',
    ]);
    await expect(where.getByRole('group', { name: 'Time of day' }).getByRole('link')).toHaveText([
      'Any',
      'Morning',
      'After school',
      'Evening',
      'Anytime',
    ]);
    if (!laptop(page)) {
      // Clear on the sheet's bar; the row says what is set.
      await expect(where.getByRole('button', { name: 'Clear' })).toBeVisible();
    } else {
      await expect(where.getByRole('link', { name: 'Clear the filters' })).toBeVisible();
    }
    await fits(page);
    await contrastOk(page);
    // Applied as tapped: the address carries it, and the sheet opens again.
    await where.getByRole('group', { name: 'Kind' }).getByRole('link', { name: 'Tasks' }).click();
    await expect(page).toHaveURL(/kind(=|%3D)task/);
    await open(page, '/dev/chores?who=Alex&kind=chore');
    await expect(page.getByText('Nothing for Alex here with these filters.')).toBeVisible();
    await expect(rows(page, 'Recurring').locator('.fw-row__name')).toHaveText([
      'Take out the bins',
    ]);
    await fits(page);
  });

  test('[CHR-23-d][CHR-21-g] a ⋯ sheet opened by a tap: Edit, Duplicate and Archive; Do again first on a completed one; Restore on an archived one', async ({
    page,
  }) => {
    await open(page, '/dev/chores');
    await moreFor(page, 'Homework').click();
    const menu = menuOf(page, 'Homework');
    await expect(menu.getByRole('link')).toHaveText([
      'Edit',
      'DuplicateA copy to change; its history stays here',
    ]);
    await expect(menu.getByRole('button', { name: 'Archive Homework' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Duplicate Homework' })).toHaveAttribute(
      'href',
      /\/admin\/chores\/new\?from=/,
    );
    await fits(page);
    await contrastOk(page);
    // Escape closes it; so does Close.
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    await open(page, '/dev/chores?open=completed&menu=Clean%20out%20the%20garage');
    const garage = menuOf(page, 'Clean out the garage');
    await expect(garage.getByRole('link').first()).toHaveText(/^Do again…/);
    await expect(garage.getByRole('link', { name: 'Edit Clean out the garage' })).toBeVisible();
    await garage.getByRole('button', { name: 'Close' }).click();
    await expect(garage).toBeHidden();

    await open(page, '/dev/chores?open=archived&menu=Swim%20bag%20ready');
    const swim = menuOf(page, 'Swim bag ready');
    await expect(swim.getByRole('button', { name: 'Restore Swim bag ready' })).toBeVisible();
    await expect(swim.getByRole('link', { name: 'Duplicate Swim bag ready' })).toBeVisible();
    await expect(swim.getByRole('link', { name: 'Edit Swim bag ready' })).toHaveCount(0);
    await contrastOk(page);
  });

  test('[CHR-21-h] pressing and holding a row opens its sheet, not the link nor Safari’s preview', async ({
    page,
    browserName,
  }, testInfo) => {
    await open(page, '/dev/chores');
    const row = rows(page, 'Recurring').filter({ hasText: 'Feed the dog' });
    const name = row.getByRole('link', { name: 'Feed the dog', exact: true });
    // What stops Safari's callout and link preview on a hold: no callout and no text selection.
    const callout = await row.evaluate(() => CSS.supports('-webkit-touch-callout', 'none'));
    testInfo.annotations.push({
      type: 'touch-callout',
      description: `${browserName}: ${callout ? 'supported, checked' : 'not in this engine'}`,
    });
    if (callout) {
      for (const el of [row, name]) {
        expect(
          await el.evaluate((e) => getComputedStyle(e).getPropertyValue('-webkit-touch-callout')),
        ).toBe('none');
      }
    }
    expect(
      await row.evaluate((e) => {
        const st = getComputedStyle(e);
        return st.userSelect || st.getPropertyValue('-webkit-user-select');
      }),
    ).toBe('none');
    // The browser's own context menu (a long press on Android, a right click) is the row's.
    const prevented = await name.evaluate((e) => {
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      e.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    expect(prevented).toBe(true);
    await expect(menuOf(page, 'Feed the dog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menuOf(page, 'Feed the dog')).toBeHidden();

    // A held press, by touch on the phone and by mouse on a laptop.
    await name.scrollIntoViewIfNeeded();
    const box = (await name.boundingBox())!;
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const url = page.url();
    if (testInfo.project.use.hasTouch) {
      await name.dispatchEvent('pointerdown', {
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
        clientX: at.x,
        clientY: at.y,
      });
      await expect(menuOf(page, 'Feed the dog')).toBeVisible();
      await name.dispatchEvent('pointerup', { pointerType: 'touch', clientX: at.x, clientY: at.y });
      await name.dispatchEvent('click', { clientX: at.x, clientY: at.y });
    } else {
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await expect(menuOf(page, 'Feed the dog')).toBeVisible();
      await page.mouse.up();
    }
    // The release did not follow the name's link: still on the page, its sheet open.
    await expect(
      menuOf(page, 'Feed the dog').getByRole('link', { name: 'Edit Feed the dog' }),
    ).toBeVisible();
    expect(page.url()).toBe(url);
  });

  test('[CHR-23-d][CHR-21-g] Completed’s sheet: the newest 20, then Show older', async ({
    page,
  }) => {
    await open(page, '/dev/chores?state=older&open=completed');
    const done = page.getByRole('dialog', { name: 'Completed' });
    await expect(done.getByRole('list', { name: 'Completed' }).getByRole('listitem')).toHaveCount(
      20,
    );
    await expect(done.getByText('Showing the newest 20 of 26.')).toBeVisible();
    await expect(done.getByRole('link', { name: 'Show older' })).toHaveAttribute(
      'href',
      /older=1$/,
    );
    await open(page, '/dev/chores?state=older&older=1');
    await expect(done).toBeVisible();
    await expect(done.getByRole('list', { name: 'Completed' }).getByRole('listitem')).toHaveCount(
      26,
    );
    await expect(done.getByRole('link', { name: 'Show older' })).toHaveCount(0);
    await fits(page);
  });

  test('[NFR-13-y][CHR-21-g] a family just started: every group shows and says so', async ({
    page,
  }) => {
    await open(page, '/dev/chores?state=empty');
    await expect(page.getByText('Nothing one-time coming up.')).toBeVisible();
    await expect(page.getByText('Nothing repeats yet.')).toBeVisible();
    await expect(rowButton(page, 'Completed')).toContainText('None done yet');
    await expect(rowButton(page, 'Archived')).toContainText('None archived');
    await fits(page);
    await contrastOk(page);
  });

  test('[CHR-23-d][CHR-23-a] Do again’s sheet: the dates segmented, a date picked, Add it on its bar', async ({
    page,
  }) => {
    await open(page, '/dev/chores?again=Clean%20out%20the%20garage');
    const sheet = page.getByRole('dialog', { name: 'Do again: Clean out the garage' });
    await expect(sheet).toContainText('Adds a new one-time chore for Maya and Leo, +20,');
    const when = sheet.getByRole('group', { name: 'When' });
    await expect(when.getByRole('radio', { name: 'Sat, Oct 17' })).toBeChecked();
    await expect(sheet.getByLabel('Or a date')).toHaveValue('2026-10-17');
    await expect(sheet.locator('.fw-pick__words')).toHaveText('Sat, Oct 17, 2026');
    await when.getByText('Tomorrow').click();
    await expect(sheet.getByLabel('Or a date')).toHaveValue('2026-10-15');
    // Written as the mockup writes it, over the real date field (D-128).
    await expect(sheet.locator('.fw-pick__words')).toHaveText('Thu, Oct 15, 2026');
    await expect(sheet).toContainText(
      'The first one stays done on Sun, Oct 11. Maya and Leo keep its 20 points and its goal credit.',
    );
    // Add it on the sheet's bar submits the sheet's form.
    const add = sheet.getByRole('button', { name: 'Add it' });
    await expect(add).toHaveAttribute('form', 'do-again');
    await expect(sheet.getByRole('button', { name: /^Change more first/ })).toBeVisible();
    await fits(page);
    await contrastOk(page);
    await open(page, '/dev/chores?banner=again');
    await expect(page.getByRole('status')).toHaveText(
      'Added Clean out the garage for Sat, Oct 17. It’s in Scheduled, under This week.',
    );
  });
});

test.describe('the ⋯ sheets with no service worker', () => {
  // A page the service worker controls sends its fetches through it, and WebKit then doesn't route
  // them to the test: a choice's page couldn't be held here (as Groceries' ⋯ test, WP-104).
  test.use({ serviceWorkers: 'block' });

  for (const [url, title] of [
    ['/dev/chores', 'Feed the dog'],
    ['/dev/chores?open=completed', 'Clean out the garage'],
  ] as const) {
    test(`[NFR-16-t][CHR-23-d] ${title}’s ⋯ sheet fits inside the screen and closes once a choice is made (${url})`, async ({
      page,
    }) => {
      await open(page, url);
      // Completed's sheet opens from the address after the first frame: its rows are tapped once
      // it is up.
      if (url.includes('open=completed'))
        await expect(page.getByRole('dialog', { name: 'Completed' })).toBeVisible();
      await moreFor(page, title).click();
      const menu = menuOf(page, title);
      await expect(menu).toBeVisible();
      await fits(page);
      // A choice closes it at once. Its page (signed in, under /admin) and a form's post are
      // held, so this page stays to be looked at.
      const held: unknown[] = [];
      await page.route('**/admin/**', (route) => void held.push(route));
      await page.route(
        (u) => u.pathname.startsWith('/dev/'),
        (route) => (route.request().method() === 'POST' ? void held.push(route) : route.fallback()),
      );
      await menu.getByRole('link', { name: `Edit ${title}` }).click();
      await expect(menu).toBeHidden();
      // A link chosen inside Completed closes Completed too, as the page moves on: opened again.
      if (url.includes('open=completed')) {
        await rowButton(page, /^Completed/).click();
        await expect(page.getByRole('dialog', { name: 'Completed' })).toBeVisible();
      }
      await moreFor(page, title).click();
      await expect(menu).toBeVisible();
      await menu.getByRole('button', { name: `Archive ${title}` }).click();
      await expect(menu).toBeHidden();
    });
  }

  test('[NFR-16-t] Kitchen’s ⋯ fits inside the screen and closes once a choice is made (/dev/tags)', async ({
    page,
  }) => {
    await open(page, '/dev/tags');
    const more = page.getByLabel('More for Kitchen', { exact: true });
    await more.click();
    const menu = page.locator('li', { has: more }).locator('.fw-row__menu');
    await expect(menu).toBeVisible();
    const outside = await menu.evaluate((m) => {
      const box = m.getBoundingClientRect();
      const out = [...m.querySelectorAll('.fw-row__mi, .fw-row__mi > *')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.right > box.right + 0.5 || r.left < box.left - 0.5;
        })
        .map((el) => el.textContent?.trim());
      if (box.left < 0 || box.right > document.documentElement.clientWidth) out.push('the menu');
      return out;
    });
    expect(outside).toEqual([]);
    const held: unknown[] = [];
    await page.route('**/admin/**', (route) => void held.push(route));
    await page.route(
      (u) => u.pathname.startsWith('/dev/'),
      (route) => (route.request().method() === 'POST' ? void held.push(route) : route.fallback()),
    );
    const details = page.locator('li', { has: more }).locator('details.fw-row__more');
    await menu.getByRole('link', { name: 'Edit Kitchen' }).click();
    await expect(details).not.toHaveAttribute('open');
    await more.click();
    await expect(menu).toBeVisible();
    await menu.getByRole('button', { name: 'Archive Kitchen' }).click();
    await expect(details).not.toHaveAttribute('open');
  });

  // [NFR-13-x] The Meal library's ⋯ is a sheet since WP-134: it fits the screen and closes once a
  // choice is made.
  test('[NFR-16-t][NFR-13-x] Spaghetti’s ⋯ sheet fits inside the screen and closes once a choice is made (/dev/meals?page=library)', async ({
    page,
  }) => {
    await open(page, '/dev/meals?page=library');
    const more = page.getByRole('dialog', { name: 'Spaghetti' });
    await page.getByLabel('More for Spaghetti', { exact: true }).click();
    await expect(more).toBeVisible();
    await fits(page);
    const held: unknown[] = [];
    await page.route('**/admin/**', (route) => void held.push(route));
    await page.route(
      (u) => u.pathname.startsWith('/dev/'),
      (route) => (route.request().method() === 'POST' ? void held.push(route) : route.fallback()),
    );
    await more.getByRole('link', { name: 'Edit Spaghetti' }).click();
    await expect(more).toBeHidden();
    await page.getByLabel('More for Spaghetti', { exact: true }).click();
    await expect(more).toBeVisible();
    await more.getByRole('link', { name: 'Duplicate Spaghetti' }).click();
    await expect(more).toBeHidden();
  });
});

test.describe('An item’s page, Duplicate, the Meal library and Tags', () => {
  for (const theme of ['day', 'evening'] as const) {
    test(`[CHR-01-b][NFR-16-z] an item’s page: the form, Save in the bar; Coming up and Last 7 days; Archive the last row, asking first; ${theme}`, async ({
      page,
    }) => {
      await open(page, `/dev/chores?page=item&theme=${theme}`);
      await expect(page.getByRole('heading', { name: 'Feed the dog', level: 1 })).toBeAttached();
      await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Feed the dog');
      await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveAttribute(
        'form',
        'chore-form',
      );
      await expect(page.getByRole('button', { name: /^Approval/ })).toContainText(
        'Family setting (off)',
      );
      if (laptop(page)) {
        // Beside the form on a laptop.
        await expect(rows(page, 'Coming up').filter({ visible: true })).toHaveCount(15);
        await expect(rows(page, 'Last 7 days').filter({ visible: true })).toHaveCount(7);
      } else {
        await expect(rowButton(page, 'Coming up')).toContainText(
          'Next: today 5:00 pm, Maya · 15 in the next two weeks',
        );
        await expect(rowButton(page, 'Last 7 days')).toContainText('5 done · 1 missed · 1 skipped');
      }
      await fits(page);
      await contrastOk(page);
      if (!laptop(page)) {
        await rowButton(page, 'Coming up').click();
        const coming = page.getByRole('dialog', { name: 'Coming up' });
        await expect(
          coming.getByRole('list', { name: 'Coming up' }).getByRole('listitem'),
        ).toHaveCount(15);
        await fits(page);
        await page.keyboard.press('Escape');
        await expect(coming).toBeHidden();
      }
      await rowButton(page, 'Archive Feed the dog').click();
      const archive = page.getByRole('dialog', { name: 'Archive' });
      await expect(archive).toContainText('Its history stays, and Restore puts it back.');
      await expect(archive.getByRole('button', { name: 'Archive Feed the dog' })).toBeVisible();
      await fits(page);
      await contrastOk(page);
    });
  }

  test('[NFR-13-z][NFR-16-t] Duplicate’s form filled in, "(copy)"; Do again’s Change more first on its date', async ({
    page,
  }) => {
    await open(page, '/dev/chores?page=copy');
    await expect(page.getByRole('heading', { name: 'New chore', level: 1 })).toBeAttached();
    await expect(page.getByRole('status')).toContainText('A copy of Homework.');
    const form = page.getByRole('form', { name: 'Add an item' });
    await expect(form.getByRole('textbox', { name: 'Name' })).toHaveValue('Homework (copy)');
    await expect(form.getByRole('checkbox', { name: 'Maya', exact: true })).toBeChecked();
    await expect(form.getByRole('checkbox', { name: 'Leo', exact: true })).toBeChecked();
    await expect(form.getByRole('textbox', { name: 'Points', exact: true })).toHaveValue('10');
    // [NFR-16] The time written as the mockups write it, over the real time field (D-128).
    await expect(form.locator('.fw-pick__words')).toHaveText('4:00 pm');
    await expect(form).toContainText('The copy starts fresh.');
    // Save in the form's bar, sending the form; Cancel goes back to Chores.
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveAttribute(
      'form',
      'chore-form',
    );
    await expect(page.getByRole('link', { name: 'Cancel' })).toHaveAttribute(
      'href',
      '/admin/chores',
    );
    await fits(page);
    await open(page, '/dev/chores?page=again');
    await expect(page.getByRole('status')).toContainText(
      'Do again: Clean out the garage, on Sat, Oct 17.',
    );
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Clean out the garage');
    await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-10-17');
    await expect(page.locator('.fw-pick__words').first()).toHaveText('Sat, Oct 17, 2026');
  });

  test('[MEAL-02-a][NFR-16-t][MEAL-25-h] the Meal library: a meal a row with ⋯ (Edit, Duplicate, Archive); Duplicate opens Add a meal filled in, as groups', async ({
    page,
  }) => {
    await open(page, '/dev/meals?page=library');
    const meals = rows(page, 'Meals');
    await expect(meals.first().locator('.fw-meal-libro__name')).toHaveText('Tacos');
    await expect(page.getByText('Edit Tacos', { exact: true })).toHaveCount(0);
    await page.getByLabel('More for Tacos', { exact: true }).click();
    // [NFR-13-x] Its ⋯ is a sheet named for the meal (WP-134).
    const menu = page.getByRole('dialog', { name: 'Tacos' });
    await expect(menu.getByRole('link')).toHaveText([
      'Edit',
      'DuplicateA copy to change, like Tacos for two',
    ]);
    await expect(menu.getByRole('button', { name: 'Archive Tacos' })).toBeVisible();
    await fits(page);
    await contrastOk(page);
    await open(page, '/dev/meals?page=library&copy=Tacos');
    const sheet = page.getByRole('dialog', { name: 'Add a meal' });
    const add = page.getByRole('form', { name: 'Add a meal' });
    await expect(add.getByRole('textbox', { name: 'Name' })).toHaveValue('Tacos (copy)');
    // [MEAL-02-a] Good for as chips; Recipe and Ingredients as groups; the icon a row.
    await expect(add.getByRole('group', { name: 'Good for' }).getByRole('checkbox')).toHaveCount(4);
    await expect(add.getByRole('button', { name: /^Icon/ })).toContainText('utensils');
    // [MEAL-25-h] Copy all (the owner's answer): ingredients, link, steps, and its files on save.
    await expect(add.getByRole('textbox', { name: 'Ingredient 1' })).toHaveValue('Ground beef');
    await expect(add.getByLabel('Recipe link')).toHaveValue('https://example.com/tacos');
    await expect(add.locator('input[name="recipeSteps"]')).toHaveCount(1);
    await expect(add.locator('input[name="copyFrom"]')).toHaveCount(1);
    await expect(add).toContainText(
      'Grandma’s card.jpg, Taco night.pdf are copied with it when you tap Add meal.',
    );
    await expect(add.getByRole('list', { name: 'Photos and PDFs' })).toHaveCount(0);
    await expect(add.getByRole('button', { name: 'Remove Taco night.pdf' })).toHaveCount(0);
    // Add meal on the sheet's bar, sending the form.
    await expect(sheet.getByRole('button', { name: 'Add meal' })).toHaveAttribute(
      'form',
      'meal-form-new',
    );
    await open(page, '/dev/meals?page=library&edit=Tacos');
    await expect(page.getByRole('form', { name: 'Edit Tacos' })).toBeVisible();
    await expect(
      page
        .getByRole('dialog', { name: 'Edit Tacos' })
        .getByRole('button', { name: 'Save', exact: true }),
    ).toHaveAttribute('form', 'meal-form-edit');
    await fits(page);
    await contrastOk(page);
  });

  test('[NFR-16-t] Tags: a tag a row with ⋯ (Edit, Archive); Edit opens its form under the row', async ({
    page,
  }) => {
    await open(page, '/dev/tags');
    await expect(rows(page, 'Tags').locator('.fw-row__name')).toHaveText([
      'Morning',
      'Kitchen',
      'Bedroom',
      'School',
    ]);
    const more = page.getByLabel('More for Kitchen', { exact: true });
    await more.click();
    const menu = page.locator('li', { has: more }).locator('.fw-row__menu');
    await expect(menu.getByRole('link', { name: 'Edit Kitchen' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Archive Kitchen' })).toBeVisible();
    await fits(page);
    await contrastOk(page);
    await open(page, '/dev/tags?open=Kitchen');
    await expect(page.getByRole('form', { name: 'Edit Kitchen' })).toBeVisible();
  });
});
