import { createHmac, randomBytes } from 'node:crypto';
import { expect, test, type Page } from '../support/test';
import { sql as query } from '../support/db';

// [ACC-01][ACC-02][ACC-03][ACC-05] Admin sign-in, invites and setup on the preview, as the demo
// sign-ins (D-39). scripts/preview-db.sh has just reset the demo family and set their passwords.
// The database is reached with psql for what a person would get by other means: a setup code from
// the workflow, an invite that has run out, and the audit rows. What the spec makes (Jordan as an
// admin of the demo family, Riley's household, the invites to them) is taken away before and after.
const db = process.env.SUPABASE_DB_URL;
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const DEMO = '0de00000-0000-4000-8000-000000000001';
const email = (who: string) => `${who}@demo.familywise.invalid`;

const sql = (q: string) => query(db!, q);

async function oneTap(page: Page, name: string) {
  await page.goto('/sign-in');
  await page.getByRole('button', { name: `Sign in as ${name}` }).click();
  await page.waitForURL(/\/(admin|setup)/);
}

async function newInviteLink(page: Page, to: string): Promise<string> {
  // Invites are in Settings, Family options (WP-57, D-84).
  await page.goto('/admin/settings/family');
  // [ACC-03-a][D-170 (8)] + on Admins opens Invite an admin as a sheet; Create link on its bar (WP-137).
  await page
    .getByRole('region', { name: 'Admins' })
    .getByRole('button', { name: 'Invite an admin' })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Invite an admin' });
  await sheet.getByRole('textbox', { name: 'Their email' }).fill(to);
  await sheet.getByRole('button', { name: 'Create link' }).click();
  await expect(sheet.getByTestId('invite-link')).toHaveText(/\/invite#[0-9a-f]{48}$/);
  const link = ((await sheet.getByTestId('invite-link').textContent()) ?? '').trim();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
  return link;
}

test.skip(
  !db || !secret,
  'needs SUPABASE_DB_URL and the bypass secret (the e2e workflow has both)',
);

/** Takes away what this spec makes: Riley's household, Jordan's and Riley's places in the demo family,
 * and the invites to them. */
const tidy = () =>
  sql(`delete from public.household h where h.id <> '${DEMO}' and exists (
         select from public.household_user hu join auth.users u on u.id = hu.user_id
          where hu.household_id = h.id and u.email = '${email('riley')}');
       delete from public.household_user where household_id = '${DEMO}'
          and user_id in (select id from auth.users where email in ('${email('jordan')}', '${email('riley')}'));
       delete from public.invite where household_id = '${DEMO}'
          and email in ('${email('jordan')}', '${email('riley')}');`);

// A retry starts from the state preview-db.sh left: only demo sign-ins and the demo family.
test.beforeAll(tidy);
test.afterAll(tidy);

test('[ACC-02] signed out, the admin app asks you to sign in', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
});

test('[ACC-02] one tap signs a preview in as Alex, who sees the demo family', async ({ page }) => {
  await oneTap(page, 'Alex');
  await expect(page.getByRole('heading', { name: 'Demo family', level: 1 })).toBeVisible();
  // [ACC-08] The admins are in Settings, Family options (WP-57, D-84).
  await page.goto('/admin/settings/family');
  const admins = page.getByRole('region', { name: 'Admins' });
  await expect(admins).toContainText(email('alex'));
  await expect(admins).toContainText(email('sam'));
});

test('[ACC-02] a refused password gets one neutral line; the right one signs in', async ({
  page,
}) => {
  await page.goto('/sign-in');
  const form = page.getByRole('form', { name: 'Sign in with password' });
  await form.getByLabel('Email').fill(email('sam'));
  await form.getByLabel('Password').fill('not-the-password');
  await form.getByRole('button', { name: 'Sign in' }).click();
  await expect(form.getByRole('status')).toHaveText(
    'That email and password don’t match an account. Check both and try again.',
  );
  const password = createHmac('sha256', secret!)
    .update(`familywise demo sign-in ${email('sam')}`)
    .digest('hex');
  await form.getByLabel('Password').fill(password);
  await form.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Demo family', level: 1 })).toBeVisible();
});

test('[ACC-03] Alex invites Jordan, Jordan joins, and the link works only once', async ({
  browser,
}) => {
  const since = sql('select now()');
  const alex = await browser.newPage();
  const jordan = await browser.newPage();
  try {
    await oneTap(alex, 'Alex');
    const link = await newInviteLink(alex, email('jordan'));
    await expect(alex.getByRole('list', { name: 'Open invites' })).toContainText(email('jordan'));

    await oneTap(jordan, 'Jordan');
    await expect(jordan).toHaveURL(/\/setup$/);
    await jordan.goto(link);
    await expect(jordan.getByRole('heading', { name: 'Join Demo family' })).toBeVisible();
    await jordan.getByRole('button', { name: 'Join household' }).click();
    await expect(jordan.getByRole('heading', { name: 'Demo family', level: 1 })).toBeVisible();
    await jordan.goto('/admin/settings/family');
    await expect(jordan.getByRole('region', { name: 'Admins' })).toContainText(email('jordan'));

    await jordan.goto(link);
    await expect(jordan.getByRole('status')).toContainText('That invite was already used.');

    // ACC-05: the invite and the join were audited, with who did each.
    expect(
      sql(`select string_agg(a.entity_type || ':' || a.action || ':' || u.email, ',' order by a.id)
           from public.audit_log a join auth.users u on u.id = a.actor_id
          where a.household_id = '${DEMO}' and a.entity_type in ('invite', 'household_user')
            and a.action = 'insert' and a.at >= '${since}'`),
    ).toBe(`invite:insert:${email('alex')},household_user:insert:${email('jordan')}`);
    expect(
      sql(
        `select count(*) from public.audit_log where household_id = '${DEMO}' and diff ? 'token_hash'`,
      ),
    ).toBe('0');
  } finally {
    await alex.context().close();
    await jordan.context().close();
  }
});

test('[ACC-03] an expired invite is turned away', async ({ browser }) => {
  const alex = await browser.newPage();
  const riley = await browser.newPage();
  try {
    await oneTap(alex, 'Alex');
    const link = await newInviteLink(alex, email('riley'));
    sql(`update public.invite set created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
        where household_id = '${DEMO}' and email = '${email('riley')}' and accepted_at is null`);

    await oneTap(riley, 'Riley');
    await riley.goto(link);
    await expect(riley.getByRole('status')).toContainText('That invite has expired.');
  } finally {
    await alex.context().close();
    await riley.context().close();
  }
});

test('[ACC-01] Riley starts a household with a setup code and becomes its owner', async ({
  page,
}) => {
  const code = randomBytes(6).toString('hex').toUpperCase();
  sql(`insert into private.household_setup_code (code_hash, expires_at)
       values (private.code_hash('${code}'), now() + interval '1 hour')`);

  await oneTap(page, 'Riley');
  await expect(page).toHaveURL(/\/setup$/);
  // [ACC-01-a] Each field in a group named as it is (WP-137): the field itself by its role.
  await page
    .getByRole('textbox', { name: 'Setup code' })
    .fill(code.toLowerCase().replace(/(.{4})/g, '$1-'));
  await page.getByRole('textbox', { name: 'Household name' }).fill('Riley e2e household');
  await page.getByRole('combobox', { name: 'Timezone' }).selectOption('America/Chicago');
  // [ACC-01-a] Week starts on: three segments (WP-137).
  await page
    .getByRole('group', { name: 'Week starts on' })
    .locator('label', { hasText: 'Monday' })
    .click();
  await page.getByRole('button', { name: 'Create household' }).click();

  await expect(page.getByRole('heading', { name: 'Riley e2e household', level: 1 })).toBeVisible();
  await page.goto('/admin/settings/family');
  await expect(page.getByText('America/Chicago', { exact: false }).first()).toBeVisible();
  // [ACC-08-a] The week, a row with its start day (WP-137).
  await expect(
    page.getByRole('region', { name: 'The week' }).getByRole('button', {
      name: 'The week starts on Monday',
    }),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Admins' })).toContainText('Owner');
  expect(
    sql(`select a.actor_type || ':' || u.email from public.audit_log a
           join public.household h on h.id = a.household_id
           join auth.users u on u.id = a.actor_id
          where h.name = 'Riley e2e household' and a.entity_type = 'household' and a.action = 'insert'`),
  ).toBe(`admin:${email('riley')}`);

  // Now that Riley runs a household, setup sends them home.
  await page.goto('/setup');
  await expect(page).toHaveURL(/\/admin$/);
});

test('[ACC-02] signing out ends the session', async ({ page }) => {
  await oneTap(page, 'Alex');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/sign-in$/);
});
