import AxeBuilder from '@axe-core/playwright';
import { expect, groupOf, pickRow, sheetsSettled, test, type Locator, type Page } from './test';

// [CHR-15][CHR-16][CHR-17][CHR-20] A person's reminders (WP-40, WP-63) on /dev/reminders: made-up devices, no
// database. The page's words, buttons and layout on a phone and a laptop, in Day and Evening, and the
// bell on My tasks (/dev/admin?view=my). [CHR-15-a][D-170 (9)] On the redesign (WP-137): on or off a
// switch, each device a row with its switch and ⋯, Add this device a row, When to remind me a row
// that opens its sheet. The same page runs signed in on the preview in e2e/tests/reminders.spec.ts.

async function open(page: Page, url: string) {
  await page.goto(url);
  // [D-110] "Add this device" is disabled until React has hydrated the page (it can't tell the
  // browser's push support before then), then fades in: axe read it mid-fade at 2.13:1.
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
}

/**
 * [CHR-15-a] This browser's own row: a button where it can take push reminders; where it can't, the
 * same row saying why (an iPhone's Safari outside the Home Screen app: add it there first).
 */
async function addRow(page: Page, label: string) {
  const push = await page.evaluate(
    () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  );
  const ios = await page.evaluate(() => /iPhone|iPad/.test(navigator.userAgent));
  const row = page.locator('li.fw-reminders__add');
  await expect(row.locator('.fw-cell__title')).toHaveText(label);
  if (push) {
    await expect(row.getByRole('button', { name: label })).toBeEnabled();
  } else {
    await expect(row.locator('.fw-cell__sub')).toHaveText(
      ios
        ? 'On an iPhone or iPad, add FamilyWise to your Home Screen first: tap Share, then Add to Home Screen, and open it from there.'
        : 'This browser can’t show reminders.',
    );
  }
}

async function contrastOk(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** Buttons and fields shorter than 44 px, on the page and in an open sheet. */
const small = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main button, main input, main select, main a.fw-cell__hit')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        const type = (b as HTMLInputElement).type;
        return r.height > 0 && r.height < 44 && type !== 'checkbox' && type !== 'radio';
      })
      .map((b) => b.getAttribute('aria-label') ?? b.getAttribute('name') ?? b.textContent),
  );

/** The label a switch's hidden input sits in: what a person taps. */
const labelOf = (input: Locator) => input.locator('xpath=ancestor::label[1]');

for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      test(`[CHR-15][CHR-15-a][NFR-11] fits ${name} in ${theme}: no sideways scroll, 44 px buttons, AA contrast, its sheets too`, async ({
        page,
      }) => {
        for (const url of [
          '/dev/reminders?x=1',
          '/dev/reminders?open=when',
          '/dev/reminders?menu=1',
          '/dev/reminders?menu=remove',
          '/dev/reminders?state=off',
        ]) {
          await test.step(url, async () => {
            await open(page, `${url}&theme=${theme}`);
            await sheetsSettled(page);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            expect(await small(page)).toEqual([]);
            await contrastOk(page);
          });
        }
      });
    }
  });
}

test('[CHR-15-a][CHR-15][US-317] on: the switch, the devices each with its switch and ⋯, Add this device, and When a row', async ({
  page,
}) => {
  await open(page, '/dev/reminders');
  await expect(page.getByRole('heading', { name: 'Reminders', level: 1 })).toBeVisible();
  // On or off is a switch (Turn off reminders and Turn reminders back on, before).
  const onOff = page.getByRole('switch', { name: 'Reminders', exact: true });
  await expect(onOff).toHaveAttribute('aria-checked', 'true');
  await expect(onOff).toHaveAccessibleDescription('On. They come to the devices below.');
  await expect(page.getByRole('button', { name: 'Turn off reminders' })).toHaveCount(0);

  // Each device a row with its switch and ⋯; Add this device the last row.
  const devices = page.getByRole('list', { name: 'My devices' });
  await expect(devices.locator('[data-device]')).toHaveCount(2);
  await expect(devices.getByRole('listitem').first()).toContainText('iPhone · Safari');
  await expect(devices.getByRole('listitem').first()).toContainText('On · last reached');
  await expect(devices.getByRole('listitem').nth(1)).toContainText('Off · added');
  await expect(devices.getByRole('switch', { name: 'iPhone · Safari' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(devices.getByRole('switch', { name: 'Mac · Chrome' })).toHaveAttribute(
    'aria-checked',
    'false',
  );
  await expect(devices.getByRole('listitem').last()).toHaveClass(/fw-reminders__add/);
  await addRow(page, 'Add this device');

  // When to remind me: a row with its line, on a laptop beside the devices.
  const when = groupOf(page, 'When to remind me').getByRole('link', { name: /^When/ });
  await expect(when).toContainText(
    '15 minutes before · no due time at 8:00 am · digest at 7:00 am · quiet 9:00 pm to 7:00 am · approvals on',
  );
  await expect(when).toHaveAttribute('href', '/dev/reminders?open=when');
  await when.click();
  await expect(page.getByRole('dialog', { name: 'When to remind me' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'When to remind me' })).toBeVisible();
});

test('[CHR-15-a] a device’s ⋯: how it stands, Send a test, and Remove, which asks first', async ({
  page,
}) => {
  await open(page, '/dev/reminders');
  await page.getByRole('button', { name: 'More for iPhone · Safari' }).click();
  const menu = page.getByRole('dialog', { name: 'iPhone · Safari' });
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('On · added');
  await expect(menu).toContainText('last reached');
  await expect(menu.getByRole('button', { name: 'Send a test to iPhone · Safari' })).toBeEnabled();
  await expect(menu.getByRole('button', { name: 'Close' })).toBeVisible();
  // Remove is red and asks first, on a page of the sheet with Back.
  const removeRow = menu.getByRole('button', { name: 'Remove this device' });
  await expect(removeRow.locator('xpath=ancestor::li[1]')).toHaveClass(/fw-cell--danger/);
  await removeRow.click();
  const ask = page.getByRole('dialog', { name: 'Remove iPhone · Safari?' });
  await expect(ask).toContainText('iPhone · Safari gets nothing more.');
  await expect(ask.getByRole('button', { name: 'Remove iPhone · Safari' })).toBeVisible();
  await ask.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('dialog', { name: 'iPhone · Safari' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // A device switched off can't be sent a test.
  await page.getByRole('button', { name: 'More for Mac · Chrome' }).click();
  await expect(
    page
      .getByRole('dialog', { name: 'Mac · Chrome' })
      .getByRole('button', { name: 'Send a test to Mac · Chrome' }),
  ).toBeDisabled();
});

test('[CHR-15-a][CHR-16][CHR-17][US-319] When to remind me: its row opens the sheet, Save on its bar; the digest and quiet hours show their times when on', async ({
  page,
}) => {
  await open(page, '/dev/reminders?state=off');
  await expect(page.getByText('Off. Nothing is sent to you.')).toBeVisible();
  // Off with no device: no switch yet, Turn on reminders a row.
  await expect(page.getByRole('switch', { name: 'Reminders', exact: true })).toHaveCount(0);
  await addRow(page, 'Turn on reminders');
  await expect(groupOf(page, 'My devices')).toContainText('None yet.');

  // Its row opens the sheet by the address (the dev page's own state is not in it, so it is
  // opened here with the state off as well).
  await expect(page.getByRole('link', { name: /^When/ })).toHaveAttribute(
    'href',
    '/dev/reminders?open=when',
  );
  await open(page, '/dev/reminders?state=off&open=when');
  const sheet = page.getByRole('dialog', { name: 'When to remind me' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Save' })).toHaveAttribute(
    'form',
    'when-to-remind',
  );
  const form = page.getByRole('form', { name: 'When to remind me' });
  await expect(form.getByRole('switch', { name: /^New items remind me/ })).toBeChecked();
  await expect(pickRow(form, 'Remind me')).toContainText('15 minutes before');
  await expect(form.locator('input[name="morningTime"]')).toHaveValue('08:00');
  const digest = form.getByRole('switch', { name: 'A summary of my day' });
  await expect(digest).not.toBeChecked();
  await expect(form.locator('input[name="digestTime"]')).toHaveCount(0);
  await labelOf(digest).click();
  await expect(form.locator('input[name="digestTime"]')).toHaveValue('07:00');
  const quiet = form.getByRole('switch', { name: 'Hold reminders' });
  await expect(form.locator('input[name="quietStart"]')).toHaveCount(0);
  await labelOf(quiet).click();
  await expect(form.locator('input[name="quietStart"]')).toHaveValue('21:00');
  await expect(form.locator('input[name="quietEnd"]')).toHaveValue('07:00');
  await expect(
    form.getByRole('switch', { name: 'Hide private names on my lock screen' }),
  ).toBeChecked();
  // Cancel goes back to the page without it.
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(/\/dev\/reminders$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test("[CHR-20][US-322] Approvals: on by default, under the person's other choices", async ({
  page,
}) => {
  await open(page, '/dev/reminders?state=off&open=when');
  const form = page.getByRole('form', { name: 'When to remind me' });
  await expect(form.getByRole('switch', { name: /^Approvals/ })).toBeChecked();
  await expect(form).toContainText('When a check-off or a reward request waits for me');
  await expect(form).toContainText('A newer one replaces the older.');
});

test('[CHR-15][CHR-15-a] without web push keys, or without a linked sign-in, the page says so', async ({
  page,
}) => {
  await open(page, '/dev/reminders?state=off&keys=none');
  await expect(page.getByText('Reminders aren’t set up on this site yet.')).toBeVisible();
  await expect(page.locator('li.fw-reminders__add .fw-cell__sub')).toHaveText(
    'Reminders aren’t set up on this site yet.',
  );
  await expect(page.getByRole('button', { name: 'Turn on reminders' })).toHaveCount(0);
  await open(page, '/dev/reminders?state=unlinked');
  await expect(
    page.getByText('Reminders are for someone in the family with a sign-in.'),
  ).toBeVisible();
  // Which one is you? A row per adult.
  const choose = page.getByRole('region', { name: 'Which one is you?' });
  await expect(choose.getByRole('listitem')).toHaveCount(2);
  await expect(choose.getByRole('button')).toHaveText(['I’m Alex', 'I’m Sam']);
});

test('[CHR-16][US-318] My tasks: a bell on each of my items, following my default unless I say', async ({
  page,
}) => {
  await page.goto('/dev/admin?view=my');
  const bells = page.locator('[data-bell]');
  expect(await bells.count()).toBeGreaterThan(1);
  await expect(bells.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(bells.nth(0)).toHaveText('Bell on');
  await expect(bells.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await expect(bells.nth(1)).toHaveText('Bell off');
  await expect(bells.nth(0)).toHaveAccessibleName(/^Remind me about /);
  await expect(page.getByRole('link', { name: 'Reminders' }).last()).toHaveAttribute(
    'href',
    '/admin/reminders',
  );
});
