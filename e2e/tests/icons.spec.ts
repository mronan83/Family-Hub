import { appendFileSync } from 'node:fs';
import { expect, test, type Page } from '../support/test';
import { foldOf, unfold } from '../support/fold';
import { faces, saveOf, setChecked, sheetOf } from '../support/forms';
import { addBoardForm, pairingCode, retireBoard } from '../support/board';
import { sql as query } from '../support/db';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [CHR-01][CHR-10][ACC-04] The larger icon set and the sixteen colors on the preview (WP-46, D-70).
// The done-when: on a phone, Alex finds the fish icon by searching, saves a chore for Leo with it, and
// the paired board shows the chore with that icon. Alex adds a tag in Navy with a Lucide icon, and
// gives Leo initials in the new Magenta, which the board's avatar takes. Everything is put back at
// the end.
const family = ownHousehold('icons');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const BOARD = 'Icons e2e';
const RUN = Math.random().toString(36).slice(2, 6);
const CHORE = `Feed the fish ${RUN}`;
const TAG = `Aquarium ${RUN}`;
const sql = (q: string) => query(db!, q);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
let board: Page;
let leo = { color: 'member-4', avatar: 'frog' };

function report(line: string) {
  console.log(line);
  if (process.env.E2E_REPORT) appendFileSync(process.env.E2E_REPORT, `${line}\n`);
}

/** Takes away what a run of this spec made; history it gathered stays, archived (D-46). */
function tidy() {
  sql(`delete from public.chore c where c.household_id = '${HOUSEHOLD}' and c.title = '${CHORE}'
          and not exists (select from public.chore_occurrence o
                            join public.chore_completion_event e on e.occurrence_id = o.id
                           where o.chore_id = c.id);
       update public.chore set archived_at = now(), title = title || ' (old)'
        where household_id = '${HOUSEHOLD}' and title = '${CHORE}';
       delete from public.chore_tag ct using public.tag t
        where ct.tag_id = t.id and t.household_id = '${HOUSEHOLD}' and t.name = '${TAG}';
       delete from public.tag where household_id = '${HOUSEHOLD}' and name = '${TAG}';`);
}

test.beforeAll(async ({ browser }) => {
  const [color, avatar] = sql(
    `select color || '|' || coalesce(avatar_key, '') from public.member
      where household_id = '${HOUSEHOLD}' and display_name = 'Leo'`,
  ).split('|');
  leo = { color: color!, avatar: avatar! };
  sql(`delete from public.device_pairing where household_id = '${HOUSEHOLD}' and device_name = '${BOARD}';
       delete from public.device where household_id = '${HOUSEHOLD}' and name = '${BOARD}';`);
  admin = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await signIn(admin);
  await admin.goto('/admin/devices');
  const form = await addBoardForm(admin);
  await form.getByLabel('Board name', { exact: true }).fill(BOARD);
  await form.getByRole('button', { name: 'Get a pairing code', exact: true }).click();
  const code = await pairingCode(admin);
  board = await (await browser.newContext()).newPage();
  await board.goto('/board');
  await board.getByLabel('Pairing code from the admin app', { exact: true }).fill(code);
  await board.getByRole('button', { name: 'Pair this board', exact: true }).click();
  await expect(board).toHaveURL(/\/board$/);
  await expect(board.getByRole('status')).toHaveText('Live', { timeout: 30_000 });
});

test.afterAll(async () => {
  tidy();
  sql(
    `update public.member set color = '${leo.color}', avatar_key = nullif('${leo.avatar}', '')
      where household_id = '${HOUSEHOLD}' and display_name = 'Leo'`,
  );
  await retireBoard(board, BOARD);
  await admin?.context().close();
});

test('[CHR-01][D-70] done-when: a chore saved with an icon found by search shows on the board with it', async () => {
  await admin.goto('/admin/chores');
  await admin.getByRole('link', { name: 'Add a chore or a task' }).click();
  const form = admin.getByRole('form', { name: 'Add an item' });
  await form.getByLabel('Name', { exact: true }).fill(CHORE);
  await faces(form, { Leo: true });
  // [CHR-01-c] The icon is a row that opens a sheet (WP-135): found there by searching.
  await form.getByRole('button', { name: /^Icon/ }).click();
  const icons = sheetOf(admin, 'Icon');
  await expect(icons).toBeVisible();
  await icons.getByRole('searchbox', { name: 'Find an icon' }).fill('fish');
  await setChecked(icons.getByRole('radio', { name: 'fish', exact: true }));
  await expect(icons.getByRole('group', { name: 'Icon', exact: true })).toContainText(
    'Chosen: fish',
  );
  await icons.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(icons).toBeHidden();
  // The row shows the icon chosen.
  await expect(form.getByRole('button', { name: /^Icon/ })).toContainText('fish');
  const clicked = Date.now();
  await saveOf(admin, 'chore-form').click();
  await expect(admin.getByRole('status')).toHaveText(`Saved ${CHORE}.`);
  // The board's time is counted from the server's confirmation, so a slow save reads as one.
  const saved = Date.now();
  report(`WP-46: the chore's save took ${saved - clicked} ms`);
  expect(
    sql(`select icon from public.chore where household_id = '${HOUSEHOLD}' and title = '${CHORE}'`),
  ).toBe('fish');

  const row = board.locator('.fw-dash__row').filter({ hasText: CHORE });
  await expect(row).toBeVisible();
  await expect(row.locator('svg[data-icon="fish"]')).toBeVisible();
  report(`WP-46: a chore with a Lucide icon reached the board in ${Date.now() - saved} ms`);
});

test('[CHR-10][D-70] a tag takes a new color and a Lucide icon', async () => {
  await admin.goto('/admin/tags');
  // [NFR-18] Folded to its button (WP-94).
  await unfold(foldOf(admin, 'Add a tag'));
  const form = admin.getByRole('form', { name: 'Add a tag' });
  await form.getByLabel('Name', { exact: true }).fill(TAG);
  await form
    .locator('label', { has: admin.getByRole('radio', { name: 'Navy', exact: true }) })
    .click();
  await form
    .locator('details', { has: admin.locator('.fw-iconpick') })
    .locator('summary')
    .click();
  const icons = form.getByRole('group', { name: 'Icon (optional)' });
  await icons
    .getByRole('group', { name: 'Icon groups' })
    .getByRole('button', { name: 'Pets and garden' })
    .click();
  await icons
    .locator('label', { has: admin.getByRole('radio', { name: 'turtle', exact: true }) })
    .click();
  await form.getByRole('button', { name: 'Add tag', exact: true }).click();
  await expect(admin.getByRole('status').filter({ hasText: `Saved ${TAG}.` })).toBeVisible();
  expect(
    sql(
      `select color || ':' || icon from public.tag where household_id = '${HOUSEHOLD}' and name = '${TAG}'`,
    ),
  ).toBe('member-11:turtle');
});

test('[ACC-04][D-70] a member takes one of the new colors, and the board shows it', async () => {
  await admin.goto('/admin/members');
  await admin.getByRole('link', { name: 'Edit Leo', exact: true }).click();
  // [ACC-04-c] Avatars and colors as circles; Save changes in the form's bar (WP-135).
  await setChecked(admin.getByRole('radio', { name: 'Initials', exact: true }));
  await setChecked(admin.getByRole('radio', { name: 'Magenta', exact: true }));
  await saveOf(admin, 'member-form').click();
  await expect
    .poll(() =>
      sql(`select color || ':' || coalesce(avatar_key, 'initials') from public.member
            where household_id = '${HOUSEHOLD}' and display_name = 'Leo'`),
    )
    .toBe('member-14:initials');
  // Leo's button in the board's people bar now carries "L" on Magenta.
  const avatar = board
    .getByRole('list', { name: 'Family', exact: true })
    .getByRole('button', { name: /Leo/ })
    .locator('.fw-avatar--initials');
  await expect(avatar).toHaveText('L');
  expect(await avatar.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(162, 28, 175)',
  );
});
