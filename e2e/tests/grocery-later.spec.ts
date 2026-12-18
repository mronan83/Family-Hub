import { appendFileSync } from 'node:fs';
import { itemKey } from '../../apps/web/lib/grocery-merge';
import { expect, test, type Page } from '../support/test';
import { sql as query } from '../support/db';
import { ownHousehold } from '../support/household';
import { signIn } from '../support/session';

// [MEAL-31] Not this week and For later on the preview (WP-127, D-160), as Alex of the spec's own
// made-up household (D-137). A made-up thing on the list goes under For later from its ⋯, keeping its
// amount and store; Add back puts it on the list as it was; Not this week again and Clear take it
// out, with Clear's Undo putting it back under For later. What the spec made is taken away again.
const family = ownHousehold('grocery-later');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const sql = (q: string) => query(db!, q);
const SUFFIX = `e2e ${Math.random()
  .toString(36)
  .replace(/[^a-z]/g, '')
  .slice(0, 5)}q`;
const NAME = `Coconut water ${SUFFIX}`;
const q = (s: string) => s.replace(/'/g, "''");

function report(line: string) {
  console.log(line);
  if (process.env.E2E_REPORT) appendFileSync(process.env.E2E_REPORT, `${line}\n`);
}

/** How the thing stands: its live item's status, amount and store, or '' when it has none. */
const state = () =>
  sql(`select coalesce(string_agg(i.status || ':' || coalesce(i.amount, '') || ':' || coalesce(s.name, ''), ','), '')
         from public.grocery_item i left join public.grocery_store s on s.id = i.store_id
        where i.household_id = '${HOUSEHOLD}' and i.name_key = '${q(itemKey(NAME))}'
          and i.status in ('open', 'later')`);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
test.beforeAll(async ({ browser }) => {
  sql(`insert into public.grocery_item (household_id, list_id, name, name_key, amount, category_id, store_id)
       select l.household_id, l.id, '${q(NAME)}', '${q(itemKey(NAME))}', '×2', c.id,
              (select s.id from public.grocery_store s where s.household_id = l.household_id
                order by s.sort_order limit 1)
         from public.grocery_list l
         join public.grocery_category c on c.household_id = l.household_id and c.is_other
        where l.household_id = '${HOUSEHOLD}'`);
  admin = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await signIn(admin, 'Alex');
});
test.afterAll(async () => {
  sql(`update public.grocery_item set status = 'removed', removed_at = now()
        where household_id = '${HOUSEHOLD}' and name like '%${SUFFIX}' and status in ('open', 'later')`);
  await admin?.close();
});

test('[MEAL-31-i][US-724] Not this week, Add back, and Clear with its Undo', async () => {
  test.setTimeout(90_000);
  const before = state();
  expect(before).toMatch(/^open:×2:/);
  const store = before.split(':')[2];
  await admin.goto('/admin/groceries');

  // [NFR-13-q][NFR-13-t] An item's ⋯ and For later are sheets on the redesign (WP-134, D-166).
  const laterSheet = admin.getByRole('dialog', { name: 'For later' });
  const openLater = () =>
    admin
      .getByRole('region', { name: 'Not on the list' })
      .getByRole('button', { name: 'For later' })
      .click();
  await test.step('Not this week moves it under For later, as it was', async () => {
    await admin.getByRole('button', { name: `More for ${NAME}` }).click();
    await admin.getByRole('button', { name: /^Not this week/ }).click();
    await expect(admin.getByText(`${NAME} is under For later.`)).toBeVisible();
    await expect.poll(state).toBe(`later:×2:${store}`);
    await expect(admin.getByRole('button', { name: `Got ${NAME}` })).toHaveCount(0);
  });

  await test.step('Add back puts it on the list again', async () => {
    await openLater();
    await laterSheet.getByRole('button', { name: `Add back ${NAME}` }).click();
    await expect(admin.getByText(`${NAME} is back on the list.`)).toBeVisible();
    await expect.poll(state).toBe(`open:×2:${store}`);
    await expect(admin.getByRole('button', { name: `Got ${NAME}` })).toBeVisible();
  });

  await test.step('Clear takes it out, and its Undo puts it back under For later', async () => {
    await admin.getByRole('button', { name: `More for ${NAME}` }).click();
    await admin.getByRole('button', { name: /^Not this week/ }).click();
    await expect.poll(state).toBe(`later:×2:${store}`);
    await openLater();
    await laterSheet.getByRole('button', { name: `More for ${NAME}` }).click();
    await admin.getByRole('button', { name: `Clear ${NAME}` }).click();
    await expect(admin.getByText(`Cleared ${NAME} from For later.`)).toBeVisible();
    await expect.poll(state).toBe('');
    await admin.getByRole('button', { name: /^Undo: Cleared/ }).click();
    await expect(admin.getByText(`${NAME} is under For later again.`)).toBeVisible();
    await expect.poll(state).toBe(`later:×2:${store}`);
  });
  report(`grocery-later: parked, added back and cleared ${NAME} in ${HOUSEHOLD}`);
});
