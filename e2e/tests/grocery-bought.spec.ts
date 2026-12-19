import { appendFileSync } from 'node:fs';
import { itemKey } from '../../apps/web/lib/grocery-merge';
import { expect, test, type Page } from '../support/test';
import { sql as query } from '../support/db';
import { ownHousehold } from '../support/household';
import { signIn } from '../support/session';

// [MEAL-32] Bought before on the preview (WP-131, D-163), as Alex of the spec's own made-up household
// (D-137). Two made-up things were ticked as got five weeks ago, out of Got recently: one is found
// under Bought before by its search and put back with Add, with last time's amount and store; the
// other is picked from the add field's recall. What the spec made is taken away again.
const family = ownHousehold('grocery-bought');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const sql = (q: string) => query(db!, q);
const SUFFIX = `e2e ${Math.random()
  .toString(36)
  .replace(/[^a-z]/g, '')
  .slice(0, 5)}b`;
const PAPRIKA = `Paprika ${SUFFIX}`;
const TEA = `Mint tea ${SUFFIX}`;
const q = (s: string) => s.replace(/'/g, "''");

function report(line: string) {
  console.log(line);
  if (process.env.E2E_REPORT) appendFileSync(process.env.E2E_REPORT, `${line}\n`);
}

/**
 * A thing's open item on the list: its amount and store, or '' when it has none. An added amount is
 * its reason's; `grocery_item.amount` is only the admin's own, from Edit (02 §3.8, WP-142: the spec
 * read that column alone and never saw the amount Add put back).
 */
const onList = (name: string) =>
  sql(`select coalesce(string_agg(concat_ws(' + ', i.amount,
                                            (select string_agg(r.amount, ' + ' order by r.created_at)
                                               from public.grocery_item_reason r
                                              where r.item_id = i.id and r.amount is not null))
                                  || '@' || coalesce(s.name, ''), ','), '')
         from public.grocery_item i left join public.grocery_store s on s.id = i.store_id
        where i.household_id = '${HOUSEHOLD}' and i.name_key = '${q(itemKey(name))}'
          and i.status = 'open'`);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
let store = '';
test.beforeAll(async ({ browser }) => {
  // Ticked five weeks ago, at the household's first store: bought, and out of Got recently.
  for (const [name, amount] of [
    [PAPRIKA, '×2'],
    [TEA, null],
  ] as const) {
    sql(`with i as (
           insert into public.grocery_item (household_id, list_id, name, name_key, amount, category_id,
                                            store_id, status, ticked_at)
           select l.household_id, l.id, '${q(name)}', '${q(itemKey(name))}', ${amount ? `'${amount}'` : 'null'},
                  c.id, (select s.id from public.grocery_store s where s.household_id = l.household_id
                          order by s.sort_order limit 1),
                  'ticked', now() - interval '35 days'
             from public.grocery_list l
             join public.grocery_category c on c.household_id = l.household_id and c.is_other
            where l.household_id = '${HOUSEHOLD}'
           returning id, household_id)
         insert into public.grocery_item_event (household_id, item_id, kind, at)
         select household_id, id, 'ticked', now() - interval '35 days' from i`);
  }
  store = sql(`select s.name from public.grocery_store s where s.household_id = '${HOUSEHOLD}'
                order by s.sort_order limit 1`);
  admin = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await signIn(admin, 'Alex');
});
test.afterAll(async () => {
  sql(`with mine as (select id from public.grocery_item
                      where household_id = '${HOUSEHOLD}' and name like '%${SUFFIX}'),
            r as (delete from public.grocery_item_reason where item_id in (select id from mine)),
            e as (delete from public.grocery_item_event where item_id in (select id from mine))
       select 1`);
  sql(
    `delete from public.grocery_item where household_id = '${HOUSEHOLD}' and name like '%${SUFFIX}'`,
  );
  await admin?.close();
});

test('[MEAL-32-g][US-725] Bought before: found by its search and added back, and picked from the add field', async () => {
  test.setTimeout(90_000);
  await admin.goto('/admin/groceries?open=bought');

  await test.step('Bought before finds it and Add puts it on the list as last time', async () => {
    // [NFR-13-t] Bought before opens as a sheet by its address (WP-134, D-166 (5)).
    const bought = admin.getByRole('dialog', { name: 'Bought before' });
    await bought.getByRole('searchbox', { name: 'Find something bought before' }).fill(SUFFIX);
    await expect(bought.getByRole('listitem').filter({ hasText: PAPRIKA })).toContainText(
      /Last got [45] weeks ago · 1 time/,
    );
    await bought.getByRole('button', { name: `Add ${PAPRIKA} to the list` }).click();
    await expect(admin.getByRole('status').filter({ hasText: 'as last time' })).toBeVisible();
    // The sheet closes as its Add goes, so the notice and its Undo are in view.
    await expect(bought).toBeHidden();
    await expect.poll(() => onList(PAPRIKA)).toBe(`×2@${store}`);
  });

  await test.step('the add field recalls the other and adds it as last time', async () => {
    await admin.locator('#add textarea').fill(TEA);
    await admin
      .locator('#add')
      .getByRole('button', { name: `Add ${TEA} as last time` })
      .click();
    await expect.poll(() => onList(TEA)).toBe(`@${store}`);
  });
  report(`grocery-bought: added ${PAPRIKA} and ${TEA} back in ${HOUSEHOLD}`);
});
