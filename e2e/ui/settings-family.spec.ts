import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, sheetsSettled, test, type Page, type Request } from './test';

// [NFR-15][ACC-08][ACC-03][BRD-04][ACC-01][D-170] Settings, Family options, Help and the first-run
// set-up on the redesign (WP-137), on their /dev pages and /help: made-up family, no database.
// Settings is one grouped list; Family options' week, check-offs, weather and admins are groups whose
// single choices apply as they are tapped (each sends its server action, held here) and whose
// removing asks first in a sheet; Help has its contents beside it on a laptop and as a sheet on a
// phone; set-up is one grouped form. On a phone and a laptop, in Day and Evening: nothing scrolls
// sideways, every control is 44 px at least, contrast is AA. Thursday, Oct 15, 2026 at 2:45 pm.

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withRules(['color-contrast'])
    // Help's diagrams are drawn by mermaid in its own theme (help.spec.ts).
    .exclude('.fw-help__diagram')
    .analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** The page's width, and shown buttons, links and fields under 44 px tall (in a sheet, its own). */
const fit = (page: Page) =>
  page.evaluate(() => {
    const sheet = document.querySelector('dialog[open]');
    const scope = sheet ?? document.querySelector('main')!;
    return {
      wide: document.documentElement.scrollWidth,
      small: [
        ...scope.querySelectorAll(
          'button, a.fw-cell__hit, a.fw-pagebar__btn, .fw-crumb, input:not(.fw-visually-hidden):not([type=hidden]), select, label.fw-checkrow, label.fw-segmented__opt',
        ),
      ]
        .filter((b) => b.getClientRects().length > 0 && b.getBoundingClientRect().height < 44)
        .map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim()),
    };
  });

/**
 * Holds the page's server actions (no database here): each POST that carries Next's action header is
 * answered empty, and kept to read what it sent.
 */
async function holdActions(page: Page): Promise<Request[]> {
  const sent: Request[] = [];
  await page.route(
    (url) => url.pathname.startsWith('/dev/'),
    async (route) => {
      const r = route.request();
      if (r.method() === 'POST' && r.headers()['next-action'] !== undefined) {
        sent.push(r);
        await route.fulfill({ status: 204, body: '' });
      } else await route.fallback();
    },
  );
  return sent;
}

/** The form field `name` with `value`, in a held action's multipart body. */
const sends = (r: Request, name: string, value: string) =>
  new RegExp(`name="(?:_?\\d+_)?${name}"\\r\\n\\r\\n${value}\\r\\n`).test(r.postData() ?? '');

const color = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${t})`;
    document.querySelector('.admin')!.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, token);

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('[NFR-15-b][US-107] Settings: four groups, each row its icon, name and how it stands, a warning in amber with its sign', async ({
    page,
  }) => {
    await open(page, '/dev/settings');
    const list = page.getByRole('list', { name: 'Settings', exact: true });
    await expect(list.locator('.fw-group__title')).toHaveText([
      'The family',
      'Boards and phones',
      'Behind the scenes',
      'Help',
    ]);
    const rows = list.getByRole('link');
    await expect(rows.locator('.fw-cell__title')).toHaveText([
      'Family options',
      'School',
      'Calendars',
      'Tags',
      'Penalties',
      'Boards',
      'Reminders',
      'Health',
      'The user guide',
    ]);
    // Each row: its page's icon, its name, and how it stands.
    await expect(rows.locator('.fw-cell__icon svg')).toHaveCount(9);
    await expect(rows.locator('.fw-cell__sub')).toHaveText([
      'Week starts Sunday · check-offs count at once',
      '2026–27 · ends Jun 18',
      'School can’t sync',
      '6 tags',
      'On · 4 reasons',
      'Kitchen',
      'On for 2 devices',
      '1 thing to look at',
      'How each part works, step by step',
    ]);
    await expect(groupOf(page, 'The family').getByRole('link')).toHaveCount(5);
    await expect(groupOf(page, 'Boards and phones').getByRole('link')).toHaveCount(2);
    // Health's "what" is its group's foot.
    await expect(groupOf(page, 'Behind the scenes').locator('.fw-group__foot')).toHaveText(
      'Whether calendars, menus and the nightly jobs are running.',
    );
    // A warning in amber with its sign, never color alone.
    const warn = list.locator('.fw-setstat[data-warn]');
    await expect(warn).toHaveText(['School can’t sync', '1 thing to look at']);
    await expect(warn.locator('svg[data-icon="warning"]')).toHaveCount(2);
    const amber = await color(page, '--reward-text');
    for (const w of await warn.all()) await expect(w).toHaveCSS('color', amber);
    // Penalties a row to WP-136's page; the user guide a row to Help.
    await expect(rows.filter({ hasText: 'Penalties' })).toHaveAttribute(
      'href',
      '/admin/settings/penalties',
    );
    await expect(rows.filter({ hasText: 'The user guide' })).toHaveAttribute('href', '/help');
    await expect(rows.filter({ hasText: 'Family options' })).toHaveAttribute(
      'href',
      '/admin/settings/family',
    );
    // On a laptop the last two groups sit beside the first two.
    const [family, scenes] = await Promise.all([
      groupOf(page, 'The family').boundingBox(),
      groupOf(page, 'Behind the scenes').boundingBox(),
    ]);
    expect(scenes!.x).toBeGreaterThanOrEqual(family!.x + family!.width);
    // Nothing to look at: no amber.
    await open(page, '/dev/settings?state=quiet');
    await expect(page.locator('.fw-setstat[data-warn]')).toHaveCount(0);
  });

  test('[NFR-15-e][D-72] Help: ‹ FamilyWise in its bar, Part A and Part B’s sections as groups beside the guide', async ({
    page,
  }) => {
    await open(page, '/help');
    await expect(page.getByRole('link', { name: 'FamilyWise', exact: true })).toHaveAttribute(
      'href',
      '/admin',
    );
    const contents = page.getByRole('navigation', { name: 'Contents' });
    await expect(contents).toBeVisible();
    await expect(contents.locator('.fw-group__title')).toHaveText([
      'Part A — User Guide',
      'Part B — User Manual',
    ]);
    await expect(
      contents.getByRole('list', { name: 'Part A — User Guide' }).getByRole('link'),
    ).toHaveCount(16);
    await expect(
      contents.getByRole('list', { name: 'Part B — User Manual' }).getByRole('link'),
    ).toHaveCount(7);
    // Beside the guide, not under it; the phone's Contents row is not shown.
    const [article, side] = await Promise.all([
      page.locator('.fw-help__body').boundingBox(),
      contents.boundingBox(),
    ]);
    expect(side!.x).toBeGreaterThanOrEqual(article!.x + article!.width);
    expect(side!.y).toBeLessThan(article!.y + 100);
    await expect(page.getByRole('button', { name: /^Contents/ })).toBeHidden();
    // A section's row goes to its heading.
    await contents.getByRole('link', { name: 'B4 Troubleshooting', exact: true }).click();
    await expect(page).toHaveURL(/#b4-troubleshooting$/);
    await expect(page.getByRole('heading', { name: 'B4 Troubleshooting' })).toBeInViewport();
  });

  test('[ACC-03-a][ACC-03] Admins as rows; + opens Invite an admin: their email, Create link, then the link with Copy link and Share', async ({
    page,
  }) => {
    // Share is the phone's share sheet; desktop Chrome has none, so one stands in.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: () => Promise.resolve() });
    });
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    const admins = page.getByRole('list', { name: 'Admins' });
    await expect(admins.getByRole('listitem')).toHaveText([
      /Alex\s*Owner · alex@example\.com/,
      /Sam\s*Admin · sam@example\.com/,
    ]);
    await expect(admins.locator('img.fw-avatar')).toHaveCount(2);
    // + on Admins' heading.
    await groupOf(page, 'Admins').getByRole('button', { name: 'Invite an admin' }).click();
    const sheet = page.getByRole('dialog', { name: 'Invite an admin' });
    await sheetsSettled(page);
    await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
    await sheet.getByRole('textbox', { name: 'Their email' }).fill('jordan@example.com');
    await sheet.getByRole('button', { name: 'Create link' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'email', 'jordan@example\\.com'), sent[0]!.postData()!).toBe(true);
    // The link made: Copy link and Share.
    await open(page, '/dev/family?open=invite&link=1');
    const made = page.getByRole('dialog', { name: 'Invite an admin' });
    await expect(
      made.getByRole('heading', { name: 'Invite link for jordan@example.com' }),
    ).toBeVisible();
    await expect(made.getByTestId('invite-link')).toHaveText(/\/invite#[0-9a-f]{48}$/);
    await expect(made.getByRole('button', { name: 'Copy link' })).toBeVisible();
    await expect(made.getByRole('button', { name: 'Share' })).toBeVisible();
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[NFR-15-e][D-72] Help: a Contents row opens Part A and Part B as a sheet; a section closes it and goes there', async ({
    page,
  }) => {
    await open(page, '/help');
    await expect(page.getByRole('navigation', { name: 'Contents' })).toBeHidden();
    const row = page.getByRole('button', { name: /^Contents/ });
    await expect(row).toContainText('Part A, 16 tasks · Part B, 7 references');
    await row.click();
    const sheet = page.getByRole('dialog', { name: 'Contents' });
    await sheetsSettled(page);
    await expect(sheet.locator('.fw-group__title')).toHaveText([
      'Part A — User Guide',
      'Part B — User Manual',
    ]);
    await sheet.getByRole('link', { name: 'B4 Troubleshooting', exact: true }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#b4-troubleshooting$/);
    await expect(page.getByRole('heading', { name: 'B4 Troubleshooting' })).toBeInViewport();
  });

  test('[ACC-08-a][ACC-08][US-110] The week: a row that opens the days and sets one as tapped; Keep on its row while a change waits', async ({
    page,
  }) => {
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    const week = groupOf(page, 'The week');
    const row = week.getByRole('button', { name: 'The week starts on Sunday' });
    await expect(row).toContainText('Starts on');
    await expect(row).toContainText('Sunday');
    await expect(week.getByRole('button', { name: /^Keep/ })).toHaveCount(0);
    await row.click();
    const sheet = page.getByRole('dialog', { name: 'The week starts on' });
    await sheetsSettled(page);
    await expect(sheet.getByRole('radio')).toHaveCount(7);
    await expect(sheet.getByRole('radio', { name: 'Sunday' })).toBeChecked();
    await expect(sheet).toContainText('until then you can keep Sunday');
    // Tapped, it is set: the week's form goes with the day, and the sheet closes for the notice.
    await sheet.locator('label.fw-checkrow', { hasText: 'Monday' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'day', '1'), sent[0]!.postData()!).toBe(true);
    await expect(sheet).toBeHidden();

    // A change waiting for next week: Keep Sunday on its row, and the days open on Monday.
    await open(page, '/dev/family?state=pending');
    await expect(week).toContainText('From Monday, Oct 19, it starts on Monday');
    await week.getByRole('button', { name: 'Keep Sunday' }).click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sends(sent[1]!, 'keep', '0'), sent[1]!.postData()!).toBe(true);
    await open(page, '/dev/family?state=pending&open=week');
    await expect(
      page
        .getByRole('dialog', { name: 'The week starts on' })
        .getByRole('radio', { name: 'Monday' }),
    ).toBeChecked();
  });

  test('[ACC-08-a][CHR-05] Check-offs: two rows with a check, applied as tapped', async ({
    page,
  }) => {
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    const group = groupOf(page, 'Check-offs');
    await expect(group.locator('label.fw-checkrow')).toHaveText([
      /^Count straight away\s*A parent can uncheck it later$/,
      /^Wait for a parent\s*Each one waits in Waiting for you$/,
    ]);
    await expect(group.getByRole('radio', { name: /^Count straight away/ })).toBeChecked();
    // One under the other, each its own row.
    const [a, b] = await Promise.all([
      group.locator('label.fw-checkrow').nth(0).boundingBox(),
      group.locator('label.fw-checkrow').nth(1).boundingBox(),
    ]);
    expect(b!.y).toBeGreaterThanOrEqual(a!.y + a!.height);
    await group.locator('label.fw-checkrow', { hasText: 'Wait for a parent' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'approval', 'on'), sent[0]!.postData()!).toBe(true);
  });

  test('[ACC-08-a][BRD-04] Weather: Place a row, °F and °C applied as tapped, Stop showing the weather a red row that asks first', async ({
    page,
  }) => {
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    const weather = groupOf(page, 'Weather on the boards');
    await expect(
      weather.getByRole('button', { name: 'Place: Springfield, Illinois, United States' }),
    ).toContainText('Springfield, Illinois');
    await expect(weather.locator('[data-weather-status]')).toHaveText(
      'Last reading 54°F, partly cloudy, high 61°F, at 2:10 pm. Weather data by Open-Meteo.com.',
    );
    await expect(
      weather.getByRole('link', { name: 'Weather data by Open-Meteo.com' }),
    ).toHaveAttribute('href', 'https://open-meteo.com/');
    // °F | °C: two segments, °F chosen; °C tapped is saved.
    const units = weather.getByRole('group', { name: 'Show temperatures in' });
    await expect(units.getByRole('radio', { name: '°F' })).toBeChecked();
    await units.locator('label', { hasText: '°C' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'unit', 'celsius'), sent[0]!.postData()!).toBe(true);
    // The held action answers nothing, so the page is opened again from the start.
    await open(page, '/dev/family');
    // Stop showing the weather: red, and it asks first.
    const stop = weather.getByRole('button', { name: 'Stop showing the weather' });
    await expect(stop.locator('.fw-cell__title')).toHaveCSS(
      'color',
      await color(page, '--missed-text'),
    );
    await stop.click();
    const sheet = page.getByRole('dialog', { name: 'Stop showing the weather' });
    await sheetsSettled(page);
    await expect(sheet).toContainText('The boards stop showing the weather');
    await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
    expect(sent).toHaveLength(1);
    await sheet.getByRole('button', { name: 'Stop showing the weather' }).click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sends(sent[1]!, 'clear', '1'), sent[1]!.postData()!).toBe(true);
    // A failed read in amber with its sign, in the group's foot.
    await open(page, '/dev/family?weather=failing');
    const failed = groupOf(page, 'Weather on the boards').locator('[data-weather-status]');
    await expect(failed).toHaveAttribute('data-warn');
    await expect(failed).toContainText(
      'Not updated since 2:10 pm. Couldn’t read the weather at 2:40 pm: Open-Meteo couldn’t be reached.',
    );
    await expect(failed.locator('svg[data-icon="warning"]')).toHaveCount(1);
    // No place: no red row.
    await open(page, '/dev/family?state=noplace');
    await expect(page.getByRole('button', { name: 'Place: not set' })).toContainText('Not set');
    await expect(page.getByRole('button', { name: 'Stop showing the weather' })).toHaveCount(0);
  });

  test('[BRD-04-a][US-1003] Weather place: a sheet with the search, Find, and Use this on each place found', async ({
    page,
  }) => {
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    await page.getByRole('button', { name: /^Place:/ }).click();
    let sheet = page.getByRole('dialog', { name: 'Weather place' });
    await sheetsSettled(page);
    const find = sheet.getByRole('form', { name: 'Find your place' });
    await expect(find.getByRole('searchbox', { name: 'Town or ZIP code' })).toBeVisible();
    await expect(find.getByRole('button', { name: 'Find' })).toBeVisible();
    // Find goes to the page with what matched, its sheet open again.
    await find.getByRole('searchbox').fill('Springfield');
    await find.getByRole('button', { name: 'Find' }).click();
    await expect(page).toHaveURL(/[?&]place=Springfield/);
    sheet = page.getByRole('dialog', { name: 'Weather place' });
    await expect(sheet.getByRole('searchbox', { name: 'Town or ZIP code' })).toHaveValue(
      'Springfield',
    );
    const found = sheet.getByRole('list', { name: 'Places found' });
    await expect(found.getByRole('listitem')).toHaveCount(3);
    await expect(found.getByRole('button', { name: /^Use / })).toHaveText([
      'Use this',
      'Use this',
      'Use this',
    ]);
    await found
      .getByRole('button', { name: 'Use Springfield, Missouri, United States', exact: true })
      .click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'name', 'Springfield, Missouri, United States')).toBe(true);
  });

  test('[ACC-03-a][ACC-03] Waiting to join in amber; an invite’s ⋯ with Send a new link and Cancel invite, which asks first', async ({
    page,
  }) => {
    const sent = await holdActions(page);
    await open(page, '/dev/family');
    const waiting = groupOf(page, 'Waiting to join');
    await expect(waiting.locator('.fw-group__title')).toHaveCSS(
      'color',
      await color(page, '--reward-text'),
    );
    await expect(waiting.getByRole('list', { name: 'Open invites' })).toContainText(
      /grandma@example\.com\s*Runs out Sat, Oct 17/,
    );
    await waiting.getByRole('button', { name: 'More for grandma@example.com' }).click();
    const sheet = page.getByRole('dialog', { name: 'grandma@example.com' });
    await sheetsSettled(page);
    await expect(sheet).toContainText('Invited by Alex on Sat, Oct 10. Runs out Sat, Oct 17.');
    await expect(sheet.getByRole('button', { name: /^Send a new link/ })).toBeVisible();
    // Cancel invite is red, and asks first: nothing is sent until its own button.
    const cancel = sheet.getByRole('button', { name: 'Cancel invite' });
    await expect(cancel.locator('.fw-cell__title')).toHaveCSS(
      'color',
      await color(page, '--missed-text'),
    );
    await cancel.click();
    await expect(sheet).toContainText('Cancel the invite to grandma@example.com?');
    await expect(sheet.getByRole('button', { name: 'Back' })).toBeVisible();
    expect(sent).toHaveLength(0);
    await sheet.getByRole('button', { name: 'Cancel invite' }).click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sends(sent[0]!, 'id', 'i1'), sent[0]!.postData()!).toBe(true);
    // Send a new link makes a new link for the same email.
    await open(page, '/dev/family');
    await page.getByRole('button', { name: 'More for grandma@example.com' }).click();
    await page
      .getByRole('dialog', { name: 'grandma@example.com' })
      .getByRole('button', { name: /^Send a new link/ })
      .click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sends(sent[1]!, 'email', 'grandma@example\\.com'), sent[1]!.postData()!).toBe(true);
    await open(page, '/dev/family?open=invite-more&link=1');
    await expect(
      page.getByRole('dialog', { name: 'grandma@example.com' }).getByTestId('invite-link'),
    ).toBeVisible();
  });

  test('[ACC-01-a][ACC-01] First-run set-up: one grouped form, Create household a full-width button at its end', async ({
    page,
  }) => {
    await open(page, '/dev/setup?state=new');
    const form = page.getByRole('form', { name: 'Set up your household' });
    await expect(form.locator('.fw-group__title')).toHaveText([
      'Setup code',
      'Your account',
      'Household name',
      'Week starts on',
    ]);
    await expect(form.getByRole('textbox', { name: 'Setup code' })).toBeVisible();
    await expect(form.getByRole('textbox', { name: 'Your email' })).toBeVisible();
    await expect(form.getByLabel('Choose a password')).toBeVisible();
    await expect(form.getByRole('textbox', { name: 'Household name' })).toBeVisible();
    await expect(form.getByRole('combobox', { name: 'Timezone' })).toBeVisible();
    const week = form.getByRole('group', { name: 'Week starts on' });
    await expect(week.getByRole('radio')).toHaveCount(3);
    await expect(week.locator('label')).toHaveText(['Sunday', 'Monday', 'Saturday']);
    await expect(week.getByRole('radio', { name: 'Sunday' })).toBeChecked();
    await week.locator('label', { hasText: 'Monday' }).click();
    await expect(week.getByRole('radio', { name: 'Monday' })).toBeChecked();
    // Create household: full width, the form's last control.
    const create = form.getByRole('button', { name: 'Create household' });
    const [f, b] = await Promise.all([form.boundingBox(), create.boundingBox()]);
    expect(Math.round(b!.width)).toBe(Math.round(f!.width));
    expect(Math.round(b!.y + b!.height)).toBeGreaterThanOrEqual(Math.round(f!.y + f!.height) - 1);
    expect(
      await form.evaluate((el) => {
        const all = [...el.querySelectorAll('input, select, button')];
        return all.at(-1)?.textContent;
      }),
    ).toBe('Create household');
    // Signed in: who will own it, no email or password.
    await open(page, '/dev/setup');
    await expect(page.getByText('Signed in as riley@example.com.')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Your email' })).toHaveCount(0);
    // Signed out with no way to make an account here: sign in first.
    await open(page, '/dev/setup?state=out');
    await expect(page.getByRole('form', { name: 'Set up your household' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  });
});

const SCREENS: [string, string, string | null][] = [
  ['Settings', '/dev/settings', null],
  ['Family options', '/dev/family?state=pending&weather=failing', null],
  ['the week’s days', '/dev/family?open=week', 'The week starts on'],
  ['Weather place', '/dev/family?place=Springfield', 'Weather place'],
  ['Stop showing the weather', '/dev/family?open=stop', 'Stop showing the weather'],
  ['Invite an admin', '/dev/family?open=invite&link=1', 'Invite an admin'],
  ['an invite’s ⋯', '/dev/family?open=invite-more', 'grandma@example.com'],
  ['Cancel invite', '/dev/family?open=invite-cancel', 'grandma@example.com'],
  ['set-up', '/dev/setup?state=new', null],
];

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`fits ${device}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[NFR-15-b][ACC-08-a][ACC-03-a][BRD-04-a][ACC-01-a][NFR-11] Settings, Family options, its sheets and set-up in ${theme}: no sideways scroll, 44 px, AA contrast`, async ({
        page,
      }) => {
        for (const [what, url, sheet] of SCREENS) {
          await test.step(what, async () => {
            await open(page, `${url}${url.includes('?') ? '&' : '?'}theme=${theme}`);
            if (sheet) {
              await expect(page.getByRole('dialog', { name: sheet })).toBeVisible();
              await sheetsSettled(page);
            }
            expect(await fit(page)).toEqual({ wide: width, small: [] });
            await contrastOk(page);
          });
        }
      });
    }
  });
}

test('[NFR-15-e][NFR-11] Help’s contents fit a phone in Evening: the row and its sheet, 44 px, AA contrast', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '/help');
  await page.getByRole('button', { name: /^Contents/ }).click();
  await sheetsSettled(page);
  expect(await fit(page)).toEqual({ wide: 390, small: [] });
  await contrastOk(page);
});
