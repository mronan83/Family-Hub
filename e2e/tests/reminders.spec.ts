import { expect, test, type Page } from '../support/test';
import { foldOf, unfold } from '../support/fold';
import { chosenIn, pick, pickRow, saveOf } from '../support/forms';
import { sql as query } from '../support/db';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [CHR-15][CHR-16][CHR-17] A parent's own reminders on the preview (WP-40, D-58), as Alex of the demo
// family: his settings saved and read back, a device switched off, tested and removed, the bell on
// an item in My tasks, and an item's reminder lead time in the editor. Sending is tested on the
// runner against a mocked push service (reminders-job.spec.ts); a preview holds no VAPID private key,
// so a test notification says it works on the live app. Everything it changes it puts back.
const family = ownHousehold('reminders');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const TRIP_FEE = family.own('0de00000-0000-4000-8000-0000000c0007');
const sql = (q: string) => query(db!, q);
const ENDPOINT = 'https://push.familywise.invalid/rmd-ui-e2e';
const ALEX_SIGN_IN = family.own('0de00000-0000-4000-8000-0000000000a1');

test.describe.configure({ mode: 'serial' });
test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let page: Page;
const alex = () =>
  sql(`select id from public.member where household_id = '${HOUSEHOLD}' and display_name = 'Alex'`);

function putBack() {
  sql(`delete from public.reminder_preference where member_id = '${alex()}';
       delete from public.push_subscription where endpoint = '${ENDPOINT}';
       update public.chore_assignee set remind = null where chore_id = '${TRIP_FEE}';
       update public.chore set remind_lead_minutes = null where id = '${TRIP_FEE}';`);
}

test.beforeAll(async ({ browser }) => {
  // Reminders and My tasks are Alex's own, so their sign-in must be on their record (link-me.spec
  // unlinks it and puts it back); say so plainly if it isn't, rather than fail on "Which one is you?".
  expect(
    sql(`select coalesce(user_id::text, 'none') from public.member where id = '${alex()}'`),
    'Alex’s sign-in is linked to their member record',
  ).toBe(ALEX_SIGN_IN);
  putBack();
  page = await browser.newPage();
  await signIn(page);
});

test.afterAll(() => putBack());

test('[CHR-15][CHR-16][CHR-17][US-319] Alex’s own settings: off until he turns them on; saved and read back', async () => {
  await page.goto('/admin/reminders');
  await expect(page.getByRole('heading', { name: 'Reminders', level: 1 })).toBeVisible();
  await expect(page.getByText('Off. Nothing is sent to you.')).toBeVisible();
  // Turning on asks the browser for permission only after the tap; without web push keys on this
  // deployment, the page says so instead.
  await expect(
    page
      .getByRole('button', { name: 'Turn on reminders' })
      .or(page.getByText('Reminders aren’t set up on this site yet.')),
  ).toBeVisible();

  // [NFR-18] Folded to its settings in one line (WP-94); open again after the save.
  await unfold(foldOf(page, 'When to remind me'));
  const form = page.getByRole('form', { name: 'When to remind me' });
  await form.getByRole('combobox', { name: /^Remind me/ }).selectOption('60');
  await form.getByLabel(/no due time/).fill('07:30');
  await form.getByRole('checkbox', { name: 'Send me a summary of my day' }).check();
  await form.getByLabel(/^At/).fill('06:45');
  await form.getByRole('checkbox', { name: 'Hold reminders during quiet hours' }).check();
  await form.getByLabel('From', { exact: true }).fill('22:00');
  await form.getByLabel('To', { exact: true }).fill('06:30');
  await form.getByRole('checkbox', { name: /Hide the names of private items/ }).uncheck();
  // [CHR-20] Approvals, on by default, switched off.
  await form.getByRole('checkbox', { name: /a check-off or a reward request waits/ }).uncheck();
  await form.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved.');
  expect(
    sql(`select concat_ws('|', enabled, default_lead_minutes, morning_time, digest_time, quiet_start, quiet_end,
                          hide_private_titles, approval_alerts)
           from public.reminder_preference where member_id = '${alex()}'`),
  ).toBe('f|60|07:30:00|06:45:00|22:00:00|06:30:00|f|f');

  await page.reload();
  await expect(form.getByRole('combobox', { name: /^Remind me/ })).toHaveValue('60');
  await expect(form.getByLabel('From', { exact: true })).toHaveValue('22:00');
  await expect(form.getByRole('checkbox', { name: /Hide the names/ })).not.toBeChecked();
  await expect(
    form.getByRole('checkbox', { name: /a check-off or a reward request waits/ }),
  ).not.toBeChecked();
});

test('[CHR-15][US-317] a device: switched off and on, a test (live app only), removed', async () => {
  const user = sql(`select user_id from public.member where id = '${alex()}'`);
  sql(`insert into public.push_subscription (household_id, member_id, user_id, endpoint, p256dh, auth_secret, device_label)
       values ('${HOUSEHOLD}', '${alex()}', '${user}', '${ENDPOINT}', '${'B'.repeat(87)}', '${'a'.repeat(22)}', 'E2E phone')`);
  await page.goto('/admin/reminders');
  // [NFR-18] Folded to how many devices (WP-94); open again after each device's action.
  await unfold(foldOf(page, 'My devices'));
  const devices = page.getByRole('list', { name: 'My devices' });
  // Only the device this test added: Alex may have others (reminders-job.spec adds its own).
  await expect(devices.getByRole('listitem').filter({ hasText: 'E2E phone' })).toHaveCount(1);

  await devices.getByRole('button', { name: 'Switch off E2E phone' }).click();
  await expect(page.getByRole('status')).toHaveText('That device is switched off.');
  await expect(devices.getByRole('button', { name: 'Send a test to E2E phone' })).toBeDisabled();
  expect(sql(`select enabled from public.push_subscription where endpoint = '${ENDPOINT}'`)).toBe(
    'f',
  );
  await devices.getByRole('button', { name: 'Switch on E2E phone' }).click();
  await expect(page.getByRole('status')).toHaveText('That device is switched on.');

  await devices.getByRole('button', { name: 'Send a test to E2E phone' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Test notifications work on the live app once reminders are set up there.',
  );

  await devices.getByRole('button', { name: 'Remove E2E phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Removed. That device gets nothing more.');
  expect(sql(`select count(*) from public.push_subscription where endpoint = '${ENDPOINT}'`)).toBe(
    '0',
  );
});

test('[CHR-16][US-318][CHR-16-a] the bell on an item in My tasks: off for this item only, then on again', async () => {
  await page.goto('/admin/my');
  // [CHR-16-a] The trip fee is due in 3 days, so it is under Coming up, folded (WP-97); after each
  // tap on its bell the page comes back with Coming up open (NFR-18, CHR-14-c), so it is not opened
  // again.
  const comingUp = foldOf(page, 'Coming up');
  await expect(comingUp).not.toHaveAttribute('open');
  await unfold(comingUp);
  const bell = page.getByRole('button', { name: 'Remind me about Pay the school trip fee' });
  // His default is "remind me", so the bell is on until he says otherwise.
  await expect(bell).toHaveAttribute('aria-pressed', 'true');
  await bell.click();
  await expect(page.getByRole('status')).toHaveText('Pay the school trip fee won’t remind you.');
  await expect(comingUp).toHaveAttribute('open', '');
  await expect(bell).toHaveAttribute('aria-pressed', 'false');
  expect(
    sql(
      `select remind from public.chore_assignee where chore_id = '${TRIP_FEE}' and member_id = '${alex()}'`,
    ),
  ).toBe('f');
  await bell.click();
  await expect(page.getByRole('status')).toHaveText('Pay the school trip fee reminds you.');
  await expect(comingUp).toHaveAttribute('open', '');
  await expect(bell).toHaveAttribute('aria-pressed', 'true');
});

test('[CHR-16] an item’s reminder lead time, in the editor', async () => {
  await page.goto(`/admin/chores/${TRIP_FEE}`);
  // [CHR-01-a] Reminders is a row that opens a sheet of choices (WP-135).
  const form = page.getByRole('form', { name: 'Edit item' });
  await expect(chosenIn(form, 'remindLeadMinutes')).toHaveValue('');
  await expect(pickRow(form, 'Reminders')).toContainText('As each person chose');
  await pick(page, form, 'Reminders', '1 day before');
  await expect(chosenIn(form, 'remindLeadMinutes')).toHaveValue('1440');
  await saveOf(page, 'chore-form').click();
  await expect(page.getByRole('status')).toContainText('Pay the school trip fee');
  expect(sql(`select remind_lead_minutes from public.chore where id = '${TRIP_FEE}'`)).toBe('1440');
});
