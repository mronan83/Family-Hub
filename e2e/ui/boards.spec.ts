import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, sheetsSettled, test, type Page } from './test';

// [DEV-09][D-170] Boards and a board's own page on the redesign (WP-137, the approved mockup), on
// /dev/boards: the made-up family, no database, Thursday 15 October 2026 at 7:42 am. Boards: Paired
// boards as rows that open each board's page, Playroom's Not seen in amber; Every board's Home screen
// and Disconnected as rows that open sheets; + opens Add a board. A board's page (/dev/boards?page=):
// Display (Theme a picker, Text size four segments, both applied as tapped), Sleep and wake (rows that
// open one sheet), What it shows (Calendars, Home screen), Name, and Disconnect, a red row that asks
// first. Each opened by a tap after React has taken the page over (D-110); on a phone and a laptop, in
// Day and Evening. Saving runs on the preview (e2e/tests/devices.spec.ts, board-layout.spec.ts,
// board-sleep.spec.ts, board-calendar.spec.ts, board-fit.spec.ts).

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

async function contrastOk(page: Page) {
  await sheetsSettled(page);
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** The page's width, and the controls in sight under 44 px tall (radios and checkboxes aside). */
const fit = async (page: Page) => {
  await sheetsSettled(page);
  return page.evaluate(() => ({
    wide: document.documentElement.scrollWidth,
    small: [
      ...document.querySelectorAll<HTMLElement>(
        'main a[href], main button, main select, main input:not([type=hidden]):not(.fw-visually-hidden)',
      ),
    ]
      .filter((e) => !(e instanceof HTMLInputElement && ['radio', 'checkbox'].includes(e.type)))
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && r.height < 44;
      })
      .map((e) => e.getAttribute('aria-label') || e.getAttribute('name') || e.textContent?.trim()),
  }));
};

const paired = (page: Page) => page.getByRole('list', { name: 'Paired boards', exact: true });
const row = (page: Page, name: string) =>
  paired(page).getByRole('listitem').filter({ hasText: name });
const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title, exact: true });
/** A row that opens a sheet, by its label: its words start the button's name. */
const valueRow = (page: Page, label: string) =>
  page.locator('main').getByRole('button', { name: new RegExp(`^${label}`) });

/** The next server action the page sends, and the form it sent. */
const nextAction = (page: Page) =>
  page.waitForRequest((r) => r.method() === 'POST' && r.headers()['next-action'] !== undefined, {
    timeout: 5_000,
  });

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`Boards on ${device}`, () => {
    test.use({ viewport: { width, height } });

    for (const theme of ['day', 'evening'] as const) {
      const evening = theme === 'evening' ? '&theme=evening' : '';

      test(`[DEV-09-a][D-170] Boards: each board a row to its page, Home screen and Disconnected rows to sheets, + to Add a board, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/boards?${evening.slice(1)}`);

        await test.step('Paired boards as rows: awake or asleep, seen, Not seen in amber', async () => {
          await expect(page.getByRole('heading', { name: 'Boards', level: 1 })).toBeVisible();
          await expect(
            page
              .getByRole('navigation', { name: 'Boards' })
              .getByRole('link', { name: 'Settings' }),
          ).toHaveAttribute('href', '/admin/settings');
          await expect(paired(page).getByRole('listitem')).toHaveCount(3);
          await expect(row(page, 'Kitchen')).toContainText(
            'Awake · sleeps at 9:30 pm · seen 1 min ago',
          );
          await expect(row(page, 'Hallway tablet')).toContainText(
            'Asleep · wakes at 8:00 am · seen 7 h ago',
          );
          // Home lists Playroom as not seen, so its row says so in amber, in place of when.
          await expect(row(page, 'Playroom')).toContainText('Awake · no set times');
          const warn = row(page, 'Playroom').locator('.fw-boards__warn');
          await expect(warn).toHaveText('Not seen for 2 days');
          expect(await warn.evaluate((e) => getComputedStyle(e).color)).toBe(
            await page.evaluate(() => {
              const probe = document.createElement('span');
              probe.style.color = 'var(--reward-text)';
              document.querySelector('main')!.append(probe);
              const c = getComputedStyle(probe).color;
              probe.remove();
              return c;
            }),
          );
          await expect(row(page, 'Kitchen').getByText(/^Not seen/)).toHaveCount(0);
          // Each row opens its board's page.
          await expect(row(page, 'Kitchen').getByRole('link')).toHaveAttribute(
            'href',
            `/dev/boards?page=kitchen${evening}`,
          );
        });

        await test.step('Every board: Home screen and Disconnected, each with its line', async () => {
          const every = groupOf(page, 'Every board');
          await expect(every.getByRole('button', { name: /^Home screen/ })).toContainText(
            '5 days · meals on · Goals, Waiting, Coming up · weather on',
          );
          await expect(every.getByRole('button', { name: /^Disconnected/ })).toContainText(
            'Old iPad, Test board',
          );
          expect(await fit(page)).toEqual({ wide: width, small: [] });
          await contrastOk(page);
        });

        await test.step('Home screen opens every board’s layout as a sheet, Save on its bar', async () => {
          await groupOf(page, 'Every board')
            .getByRole('button', { name: /^Home screen/ })
            .click();
          const s = sheet(page, 'Home screen');
          await expect(s).toBeVisible();
          await expect(s.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
          await expect(s.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
          const form = s.getByRole('form', { name: 'Home screen for every board' });
          await expect(form.getByRole('radio', { name: '5 days' })).toBeChecked();
          await expect(form.getByRole('radio')).toHaveCount(4);
          await expect(
            form.getByRole('switch', { name: 'Weather beside the clock' }),
          ).toBeChecked();
          await expect(form.getByRole('switch', { name: 'Today’s meals' })).toBeChecked();
          // The three cards in order, each with ↑ ↓ and a switch.
          await expect(form.getByRole('switch', { name: 'Goals', exact: true })).toBeChecked();
          await expect(form.getByRole('button', { name: 'Move Goals up' })).toBeDisabled();
          await expect(form.getByRole('button', { name: 'Move Goals down' })).toBeEnabled();
          await expect(form.getByRole('button', { name: 'Move Coming up down' })).toBeDisabled();
          await expect(s.locator('.fw-boards__card > .fw-cell__title')).toHaveText([
            'Goals',
            'Waiting for a parent',
            'Coming up',
          ]);
          expect(await fit(page)).toEqual({ wide: width, small: [] });
          await contrastOk(page);
          await s.getByRole('button', { name: 'Cancel', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('Disconnected opens the disconnected boards', async () => {
          await groupOf(page, 'Every board')
            .getByRole('button', { name: /^Disconnected/ })
            .click();
          const s = sheet(page, 'Disconnected');
          const gone = s.getByRole('list', { name: 'Disconnected boards' });
          await expect(gone.getByRole('listitem')).toHaveCount(2);
          await expect(gone.getByRole('listitem').first()).toContainText(
            /Old iPad\s*Disconnected Wed, Sep 2 at 6:05 pm/,
          );
          await contrastOk(page);
          await s.getByRole('button', { name: 'Close', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('+ in the page bar and on Paired boards’ heading open Add a board', async () => {
          for (const plus of [
            page.getByRole('navigation', { name: 'Boards' }).getByRole('button', {
              name: 'Add a board',
            }),
            groupOf(page, 'Paired boards').getByRole('button', { name: 'Add a board' }),
          ]) {
            await plus.click();
            const s = sheet(page, 'Add a board');
            await expect(s).toBeVisible();
            const form = s.getByRole('form', { name: 'Add a board' });
            await expect(form.getByRole('textbox', { name: 'Board name' })).toHaveValue('');
            await expect(form.getByRole('button', { name: 'Get a pairing code' })).toBeVisible();
            expect(await fit(page)).toEqual({ wide: width, small: [] });
            await s.getByRole('button', { name: 'Close', exact: true }).click();
            await expect(s).toBeHidden();
          }
        });

        await test.step('the code given: large, with until when it works', async () => {
          await open(page, `/dev/boards?open=code${evening}`);
          const s = sheet(page, 'Add a board');
          const code = s.getByTestId('pairing-code');
          await expect(code).toHaveText('4827 1953');
          expect(
            await code.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
          ).toBeGreaterThanOrEqual(32);
          await expect(s).toContainText('It works once, until 7:57 am.');
          await expect(s.getByRole('button', { name: 'Get a pairing code' })).toHaveCount(0);
          await contrastOk(page);
        });
      });

      test(`[DEV-09-b][D-170] a board's page: Display, Sleep and wake, What it shows, Name and Disconnect, each a row, in ${theme}`, async ({
        page,
      }) => {
        await open(page, `/dev/boards?${evening.slice(1)}`);
        await row(page, 'Kitchen').getByRole('link').click();
        await expect(page).toHaveURL(/[?&]page=kitchen/);
        await expect(page.getByRole('heading', { name: 'Kitchen', level: 1 })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');

        await test.step('its line, ‹ Boards, and the rows in their groups and order', async () => {
          await expect(page.locator('.fw-groc__head p')).toHaveText(
            'Awake · sleeps at 9:30 pm · seen 1 min ago',
          );
          await expect(page.getByRole('link', { name: 'Boards' })).toHaveAttribute(
            'href',
            `/dev/boards${evening ? `?${evening.slice(1)}` : ''}`,
          );
          await expect(
            page.locator('main .fw-sidecols > div > section > .fw-group__title'),
          ).toHaveText(['Display', 'Sleep and wake', 'What it shows']);
          await expect(valueRow(page, 'Theme')).toContainText('Automatic, by time of day');
          await expect(page.getByRole('radio', { name: 'Standard' })).toBeChecked();
          await expect(
            page.getByRole('group', { name: 'Text size for Kitchen' }).getByRole('radio'),
          ).toHaveCount(4);
          await expect(valueRow(page, 'Asleep')).toContainText('9:30 pm–6:30 am');
          await expect(valueRow(page, 'Warn me if unseen')).toContainText('While awake');
          await expect(valueRow(page, 'Idle sleep')).toContainText('15 min');
          await expect(valueRow(page, 'Calendars')).toContainText('Family, School calendar');
          await expect(valueRow(page, 'Home screen')).toContainText('The family’s');
          await expect(valueRow(page, 'Name')).toContainText('Kitchen');
          await expect(page.getByRole('button', { name: 'Disconnect Kitchen' })).toBeVisible();
          expect(await fit(page)).toEqual({ wide: width, small: [] });
          await contrastOk(page);
        });

        await test.step('Theme opens a picker of the three', async () => {
          await valueRow(page, 'Theme').click();
          const s = sheet(page, 'Theme');
          await expect(s.getByRole('radio', { name: 'Automatic, by time of day' })).toBeChecked();
          await expect(s.getByRole('radio')).toHaveCount(3);
          // No Save: a tap applies it.
          await expect(s.getByRole('button', { name: 'Save' })).toHaveCount(0);
          await contrastOk(page);
          await s.getByRole('button', { name: 'Close', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('the three Sleep and wake rows open one sheet, Save on its bar', async () => {
          for (const label of ['Asleep', 'Warn me if unseen', 'Idle sleep']) {
            await valueRow(page, label).click();
            const s = sheet(page, 'Sleep and wake');
            await expect(s.getByRole('form', { name: 'Sleep and wake for Kitchen' })).toBeVisible();
            await expect(s.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
            await s.getByRole('button', { name: 'Cancel', exact: true }).click();
            await expect(s).toBeHidden();
          }
        });

        await test.step('Calendars: a check per calendar and Save', async () => {
          await valueRow(page, 'Calendars').click();
          const s = sheet(page, 'Calendars');
          const form = s.getByRole('form', { name: 'Calendars on Kitchen' });
          await expect(form.getByRole('checkbox', { name: 'Family' })).toBeChecked();
          await expect(form.getByRole('checkbox', { name: 'School calendar' })).toBeChecked();
          await expect(form.getByRole('checkbox', { name: 'Maya’s soccer' })).not.toBeChecked();
          await expect(s.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
          expect(await fit(page)).toEqual({ wide: width, small: [] });
          await contrastOk(page);
          await s.getByRole('button', { name: 'Cancel', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('Home screen: Give Kitchen its own layout, off; no layout to save yet', async () => {
          await valueRow(page, 'Home screen').click();
          const s = sheet(page, 'Home screen');
          await expect(
            s.getByRole('switch', { name: 'Give Kitchen its own layout' }),
          ).not.toBeChecked();
          await expect(s.getByRole('form', { name: 'Home screen on Kitchen' })).toHaveCount(0);
          await s.getByRole('button', { name: 'Cancel', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('Name: a rename sheet with Save', async () => {
          await valueRow(page, 'Name').click();
          const s = sheet(page, 'Name');
          await expect(s.getByRole('textbox', { name: 'New name for Kitchen' })).toHaveValue(
            'Kitchen',
          );
          await expect(s.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
          await s.getByRole('button', { name: 'Cancel', exact: true }).click();
          await expect(s).toBeHidden();
        });

        await test.step('Disconnect asks first: a sheet says what happens; Cancel sends nothing', async () => {
          const sent: string[] = [];
          page.on('request', (r) => {
            if (r.method() === 'POST' && r.headers()['next-action']) sent.push(r.url());
          });
          await page.getByRole('button', { name: 'Disconnect Kitchen' }).click();
          const s = sheet(page, 'Disconnect Kitchen?');
          await expect(s).toContainText('Kitchen stops showing the family’s board straight away.');
          await expect(s.getByRole('button', { name: 'Disconnect Kitchen' })).toBeVisible();
          expect(await fit(page)).toEqual({ wide: width, small: [] });
          await contrastOk(page);
          await s.getByRole('button', { name: 'Cancel', exact: true }).click();
          await expect(s).toBeHidden();
          // To show Cancel sent nothing: the page is still here, its rows live.
          await expect(valueRow(page, 'Theme')).toBeEnabled();
          expect(sent).toEqual([]);
        });
      });
    }
  });
}

test.describe('a board’s page, applied as tapped', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[DEV-09-b][D-170] a theme tapped in the picker is sent at once, with no Save', async ({
    page,
  }) => {
    await open(page, '/dev/boards?page=kitchen');
    await valueRow(page, 'Theme').click();
    const s = sheet(page, 'Theme');
    await sheetsSettled(page);
    const sent = nextAction(page);
    await s.locator('label.fw-checkrow', { hasText: 'Always Evening' }).click();
    const form = (await sent).postData() ?? '';
    expect(form).toMatch(/name="[^"]*theme"\r\n\r\nevening\r\n/);
    expect(form).toMatch(/name="[^"]*id"\r\n\r\nkitchen\r\n/);
  });

  test('[DEV-09-b][D-170] a text size tapped is sent at once', async ({ page }) => {
    await open(page, '/dev/boards?page=kitchen');
    const sent = nextAction(page);
    await page
      .getByRole('group', { name: 'Text size for Kitchen' })
      .locator('label', { hasText: 'Larger' })
      .click();
    const form = (await sent).postData() ?? '';
    expect(form).toMatch(/name="[^"]*text_size"\r\n\r\nlarger\r\n/);
    expect(form).toMatch(/name="[^"]*id"\r\n\r\nkitchen\r\n/);
  });

  test('[DEV-09-b][D-170] Give Hallway tablet its own layout: switched, it is sent at once; with one, the layout and Save', async ({
    page,
  }) => {
    await open(page, '/dev/boards?page=hallway');
    await expect(valueRow(page, 'Home screen')).toContainText('Its own');
    await valueRow(page, 'Home screen').click();
    const s = sheet(page, 'Home screen');
    const own = s.getByRole('switch', { name: 'Give Hallway tablet its own layout' });
    await expect(own).toBeChecked();
    const form = s.getByRole('form', { name: 'Home screen on Hallway tablet' });
    await expect(form.getByRole('radio', { name: '7 days' })).toBeChecked();
    await expect(form.getByRole('switch', { name: 'Waiting for a parent' })).not.toBeChecked();
    await expect(s.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
    await sheetsSettled(page);
    const sent = nextAction(page);
    await s.locator('label.fw-toggle', { hasText: 'Give Hallway tablet its own layout' }).click();
    const body = (await sent).postData() ?? '';
    expect(body).toMatch(/name="[^"]*id"\r\n\r\nhallway\r\n/);
    expect(body).not.toMatch(/name="[^"]*own"/);
  });
});

test('[DEV-09][D-120][D-170] after a save the board’s page says so; a sleep and wake not saved opens on itself', async ({
  page,
}) => {
  await open(page, '/dev/boards?page=kitchen&notice=saved');
  await expect(page.getByRole('status')).toHaveText(
    'Saved sleep and wake for Kitchen. It follows them in a moment.',
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await open(page, '/dev/boards?page=kitchen&notice=calendars');
  await expect(page.getByRole('status')).toHaveText(
    'Saved the calendars on Kitchen. It shows them in a moment.',
  );
  await open(page, '/dev/boards?page=kitchen&notice=error');
  const s = sheet(page, 'Sleep and wake');
  await expect(s.getByRole('status')).toHaveText(
    'That wasn’t saved. Give each night a sleep time and a different wake time.',
  );
  // Boards: every board's layout saved, said on the page; Disconnected opens after a disconnect.
  await open(page, '/dev/boards?saved=layout');
  await expect(page.locator('main > .fw-banner')).toHaveText(
    'Saved the home screen for every board. It shows the change in a moment.',
  );
  await open(page, '/dev/boards?open=disconnected');
  await expect(sheet(page, 'Disconnected')).toBeVisible();
});
