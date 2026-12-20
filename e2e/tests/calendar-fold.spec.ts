import { expect, test } from '../support/test';
import { sql as query } from '../support/db';
import { pick, sheetOf } from '../support/forms';
import { openSetting } from '../support/settings';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [NFR-18][D-120][CAL-09-h] Calendars on the preview (WP-93, as rows and sheets since WP-137), as Alex
// of the demo family: every calendar a row, the Family calendar's row read, then its sheet opened, an
// edit saved from its bar, and the sheet open again after the save. The spec's own calendar, connected as Alex (its link
// to Vault) and marked synced 12 minutes ago, with no sync run: the link is made up (.invalid never
// resolves), and saving without a new link syncs nothing. Removed afterwards.
const family = ownHousehold('calendar-fold');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const NAME = 'Family fold e2e';
const LINK = 'https://calendar.familywise.invalid/family-fold-e2e.ics';
const sql = (q: string) => query(db!, q);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

function cleanUp() {
  // Its link goes from Vault with it (trg_calendar_source_secrets).
  sql(
    `delete from public.calendar_source where household_id = '${HOUSEHOLD}' and name = '${NAME}'`,
  );
}

test.beforeAll(() => {
  cleanUp();
  const alex = sql(
    `select user_id from public.member where household_id = '${HOUSEHOLD}' and display_name = 'Alex'`,
  );
  sql(`select set_config('request.jwt.claims', '{"sub":"${alex}","role":"authenticated"}', false);
       select public.save_calendar('${HOUSEHOLD}', null, '${NAME}', '${LINK}', 'member-6',
         array[]::uuid[], true)`);
  // Synced 12 minutes ago by the database's clock, so the header's words don't hang on the runner's.
  sql(`update public.calendar_source
          set status = 'ok', last_synced_at = now() - interval '12 minutes',
              last_success_at = now() - interval '12 minutes', last_error = null
        where household_id = '${HOUSEHOLD}' and name = '${NAME}'`);
});
test.afterAll(() => cleanUp());

test('[NFR-18-j][CAL-06][CAL-09-h][D-120] Alex opens Calendars, reads the Family calendar’s row, saves an edit in its sheet and finds it open', async ({
  page,
}) => {
  // [CAL-09-h] The calendar's row (WP-137): the button that opens its sheet.
  const row = page
    .getByRole('list', { name: 'Calendars', exact: true })
    .locator(':scope > li > button.fw-cell__hit')
    .filter({ hasText: NAME });
  const sheet = sheetOf(page, NAME);

  await test.step('every calendar a row, no sheet open, the row read', async () => {
    await signIn(page);
    await openSetting(page, 'Calendars');
    await expect(page.getByRole('heading', { name: 'Calendars', level: 1 })).toBeVisible();
    await expect(row).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    // Synced 12 minutes ago, or a few more by when the page was drawn; nothing coming up, so no count.
    await expect(row).toHaveText(new RegExp(`^${NAME}The whole family · synced 1\\d min ago$`));
    await expect(row.locator('.fw-calrow__warn')).toHaveCount(0);
  });

  await test.step('opened by a tap, an edit saved from its bar, and the sheet open again after the save', async () => {
    await row.click();
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(/Synced 1\d min ago · nothing coming up/);
    const edit = sheet.getByRole('form', { name: `Edit ${NAME}` });
    await pick(page, edit, 'Color', 'Green');
    await sheet.getByRole('button', { name: `Save ${NAME}`, exact: true }).click();
    await page.waitForURL(/did=saved/);
    await expect(page.getByText(`Saved ${NAME}.`)).toBeVisible();
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Synced');
    await expect
      .poll(() =>
        sql(
          `select color from public.calendar_source where household_id = '${HOUSEHOLD}' and name = '${NAME}'`,
        ),
      )
      .not.toBe('member-6');
  });
});
