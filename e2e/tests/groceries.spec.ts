import { appendFileSync } from 'node:fs';
import { expect, test, type Page } from '../support/test';
import { sql as query } from '../support/db';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';
import { nameTag } from '../support/names';

// [MEAL-18][MEAL-23] Groceries on the preview (WP-104, D-138), as Alex of the spec's own made-up
// household (D-137). The done-when: an admin adds an item, ticks it, finds it under Got recently and
// unticks it back onto the list; then selects several items and moves them to another category at
// once. Each item has a name of its own; what the spec added is taken off the list again.
const family = ownHousehold('groceries');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const sql = (q: string) => query(db!, q);
// [MEAL-27-f] Letters only (nameTag()), so no name ends in what reads as an amount (#190).
const SUFFIX = `e2e ${nameTag()}`;
const names = { quince: `Quince ${SUFFIX}`, kale: `Kale ${SUFFIX}`, leek: `Leek ${SUFFIX}` };

function report(line: string) {
  console.log(line);
  if (process.env.E2E_REPORT) appendFileSync(process.env.E2E_REPORT, `${line}\n`);
}

/** An item's status and category as the database has it: "open Produce". */
const stored = (name: string) =>
  sql(`select i.status || ' ' || c.name from public.grocery_item i
         join public.grocery_category c on c.id = i.category_id
        where i.household_id = '${HOUSEHOLD}' and i.name = '${name.replace(/'/g, "''")}'
        order by i.created_at desc limit 1`);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
test.beforeAll(async ({ browser }) => {
  admin = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await signIn(admin, 'Alex');
});
test.afterAll(async () => {
  sql(`update public.grocery_item set status = 'removed', removed_at = now(), ticked_at = null
        where household_id = '${HOUSEHOLD}' and name like '%${SUFFIX}'`);
  await admin?.close();
});

async function openGroceries() {
  await admin.goto('/admin/groceries');
  await expect(admin.getByRole('heading', { name: 'Groceries', level: 1 })).toBeVisible();
}

async function add(text: string, name: string, category?: string) {
  const form = admin.getByRole('form', { name: 'Add to the list' });
  await form.getByRole('textbox', { name: 'Add an item' }).fill(text);
  if (category) {
    const goesIn = form.getByRole('group', { name: 'Goes in' });
    await expect(goesIn).toBeVisible();
    const chip = goesIn.getByText(category, { exact: true });
    if (!(await chip.isVisible())) await goesIn.getByText('Other…').click();
    await chip.click();
  }
  await form.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(admin.getByText(`Added ${name}.`)).toBeVisible();
}

test('[MEAL-18-f][MEAL-23-e] done-when: add, tick, untick; then move several at once', async () => {
  test.setTimeout(120_000);
  await openGroceries();

  await test.step('[MEAL-18-f] add an item, tick it, untick it from Got recently', async () => {
    await add(`2 lb ${names.quince}`, names.quince);
    const row = admin.getByRole('listitem').filter({ hasText: names.quince });
    await expect(row).toContainText('2 lb');
    // The starter list (D-140) puts a quince in Produce.
    await expect.poll(() => stored(names.quince)).toBe('open Produce');
    await row.getByRole('button', { name: `Got ${names.quince}` }).click();
    await expect(admin.getByText('Got it. It’s under Got recently for a week.')).toBeVisible();
    await expect(admin.getByRole('button', { name: `Got ${names.quince}` })).toHaveCount(0);
    await expect.poll(() => stored(names.quince)).toBe('ticked Produce');
    // [NFR-13-t] Got recently: a row at the list's end that opens its sheet (WP-134, D-166 (5)).
    await admin
      .getByRole('region', { name: 'Not on the list' })
      .getByRole('button', { name: 'Got recently' })
      .click();
    const got = admin.getByRole('dialog', { name: 'Got recently' });
    // Untick on the tick's own household day; Add again if the run has just crossed midnight there.
    await got
      .getByRole('button', {
        name: new RegExp(`^(Untick ${names.quince}|Add ${names.quince} again)$`),
      })
      .click();
    // [MEAL-18-f] The sheet closes as its Untick is sent, so the notice is in view (D-166 (5),
    // WP-142: the spec tapped a Close no longer there).
    await expect(got).toBeHidden();
    // The notice itself: Got recently's own line ("…puts it back on the list.") stays in its
    // closed sheet (WP-142, on the PR's first e2e run).
    await expect(admin.getByText('Back on the list.', { exact: true })).toBeVisible();
    await expect.poll(() => stored(names.quince)).toBe('open Produce');
    await expect(admin.getByRole('button', { name: `Got ${names.quince}` })).toBeVisible();
  });

  await test.step('[MEAL-23-e] select several and move them to another category at once', async () => {
    await add(names.kale, names.kale, 'Snacks');
    await add(names.leek, names.leek, 'Snacks');
    await expect.poll(() => stored(names.leek)).toBe('open Snacks');
    // [NFR-13-r] Select sits above the title; its tools in the bar at the foot (D-166 (6)).
    await admin
      .getByRole('navigation', { name: 'Groceries' })
      .getByRole('link', { name: 'Select' })
      .click();
    await expect(admin.getByRole('region', { name: 'Selected' })).toBeVisible();
    for (const n of [names.quince, names.kale, names.leek])
      await admin.getByRole('checkbox', { name: `Select ${n}` }).check();
    const bar = admin.getByRole('region', { name: 'Selected' });
    await expect(bar).toContainText('3 selected');
    await bar.getByRole('button', { name: 'Move to' }).click();
    const sheet = admin.getByRole('dialog', { name: 'Move 3 items to' });
    const move = sheet.getByRole('form', { name: 'Move 3 items to' });
    await move.getByText('Pantry', { exact: true }).click();
    await expect(move.getByRole('radio', { name: /^Pantry/ })).toBeChecked();
    await sheet.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(admin.getByText('Done: 3 items moved.')).toBeVisible();
    for (const n of Object.values(names)) await expect.poll(() => stored(n)).toBe('open Pantry');
    const pantry = admin.getByRole('region', { name: 'Pantry', exact: true });
    for (const n of Object.values(names)) await expect(pantry).toContainText(n);
  });
  report(`groceries: added, ticked, unticked and moved 3 items in ${HOUSEHOLD}`);
});
