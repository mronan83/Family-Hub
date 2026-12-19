import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '../support/test';
import { addBoardForm, pairingCode, retireBoard } from '../support/board';
import { addDays } from '../support/day';
import { signIn } from '../support/session';
import { ownHousehold } from '../support/household';

// [PTS-05][PTS-06] Bonus rules and the wishlist on the preview (WP-30, D-57), as Alex of the demo
// family with a paired board. Leo's seeded last week (see insights.spec.ts) has runs good 2, bad 1,
// good 3, bad 1: a "3 good days in a row" bonus counting from a week ago pays him once, for the run
// that began 4 days ago, and paying again pays nothing. Those days count from the day the spec's
// household was made (its history is seeded from that day), not from today. On the board Leo chooses a wish and changes
// his mind; Maya's seeded wish shows her balance against its cost. The rule is archived and the
// board removed at the end; the bonus stays in the ledger (it never changes) with the household.
const family = ownHousehold('wishlist');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const BOARD = 'Wish e2e';
const MOVIE_NIGHT = family.own('0de00000-0000-4000-8000-0000000e0001');
const STAY_UP = family.own('0de00000-0000-4000-8000-0000000e0003');
const RULE = '7 points for 3 good days in a row';

function sql(query: string): string {
  return execFileSync('psql', [db!, '-X', '-A', '-t', '-q', '-v', 'ON_ERROR_STOP=1', '-c', query], {
    encoding: 'utf8',
  }).trim();
}
const memberId = (name: string) =>
  sql(
    `select id from public.member where household_id = '${HOUSEHOLD}' and display_name = '${name}'`,
  );
const balance = (member: string) =>
  Number(
    sql(`select coalesce(sum(amount), 0) from public.points_ledger where member_id = '${member}'`),
  );
/** What the wish card counts (WP-20): the balance less requests waiting for a parent. */
const spendable = (member: string) =>
  balance(member) -
  Number(
    sql(`select coalesce(sum(cost_snapshot), 0) from public.redemption
          where member_id = '${member}' and status = 'requested'`),
  );
/** The household's today, as YYYY-MM-DD. */
const householdToday = () =>
  sql(`select to_char((now() at time zone timezone)::date, 'YYYY-MM-DD')
         from public.household where id = '${HOUSEHOLD}'`);
/**
 * [D-110] The day the spec's household was made, which its seeded history counts from: Leo's runs are
 * that many days before it, whatever day it is now.
 */
const seededDay = () =>
  sql(`select to_char((created_at at time zone timezone)::date, 'YYYY-MM-DD')
         from public.household where id = '${HOUSEHOLD}'`);
const pin = (member: string) =>
  sql(`select coalesce((select catalog_item_id || ':' || pinned_by_type from public.wishlist_pin
                         where member_id = '${member}'), 'none')`);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
let board: Page;
let ruleId = '';

test.beforeAll(async ({ browser }, testInfo) => {
  // Signing in and pairing a board can take most of 30 s on a cold preview.
  testInfo.setTimeout(90_000);
  // A rule left by a failed attempt is archived, so a retry adds the only one (what it paid stays in
  // the ledger, which never changes).
  sql(`delete from public.device_pairing where household_id = '${HOUSEHOLD}' and device_name = '${BOARD}';
       delete from public.device where household_id = '${HOUSEHOLD}' and name = '${BOARD}';
       update public.points_rule set active = false, archived_at = now()
        where household_id = '${HOUSEHOLD}' and archived_at is null and streak_days = 3 and bonus_points = 7;`);
  admin = await browser.newPage();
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

/**
 * Taps "Pay bonuses now" and waits for the server action's own answer: where it sends the page,
 * and so how many bonuses it posted. The page shows that number from its address, so a page that
 * never moved on and one sent to the same address again would look the same.
 */
async function payBonuses(): Promise<{ to: string; posted: number | null }> {
  const answer = admin.waitForResponse(
    (r) =>
      r.request().method() === 'POST' &&
      r.request().headers()['next-action'] !== undefined &&
      new URL(r.url()).pathname === '/admin/rewards',
  );
  await admin.getByRole('button', { name: 'Pay bonuses now', exact: true }).click();
  const to = (await (await answer).headerValue('x-action-redirect')) ?? '';
  const posted = /[?&]posted=(\d+)/.exec(to);
  return { to, posted: posted ? Number(posted[1]) : null };
}

test.afterAll(async () => {
  // Leave nothing pinned for Leo and no board behind, and the rule archived (also when the test that
  // archives it failed first), so it pays nothing more.
  sql(`delete from public.wishlist_pin where member_id = '${memberId('Leo')}';`);
  if (ruleId)
    sql(`update public.points_rule set active = false, archived_at = now()
          where id = '${ruleId}' and archived_at is null`);
  await retireBoard(board, BOARD);
});

test('[PTS-05][US-1107] a streak bonus pays once for a run that reaches it, paying again pays nothing; turned off it pays nothing, back on it counts from today, archived its bonuses stay', async () => {
  // [D-110] One story in two steps (the second needs the rule the first adds): four page loads, an
  // add, two payments and three switches, each a server action, and about 15 SQL reads. About 50 s
  // at worst on a preview, so three times that.
  test.setTimeout(150_000);
  const leo = memberId('Leo');
  const seeded = seededDay();
  // Counting from a week before the seeded day.
  const countsFrom = addDays(seeded, -7);
  const rules = admin.getByRole('list', { name: 'Bonus points', exact: true });
  await test.step('[PTS-05][US-1107] a streak bonus pays once for a run that reaches it; paying again pays nothing', async () => {
    // His history as the seed left it (opening Insights brings it up to date).
    await admin.goto(`/admin/insights?member=${leo}&days=7`);
    await expect(admin.getByRole('region', { name: 'Streaks' })).toContainText(
      'Best good run3 days',
    );
    const before = balance(leo);

    await admin.goto('/admin/rewards');
    // [PTS-05-c] Bonus points stands beside the list on a laptop; + opens Add a bonus as a sheet
    // (WP-136, D-168 (4)).
    await admin.getByRole('link', { name: 'Add a bonus', exact: true }).click();
    const sheet = admin.getByRole('dialog', { name: 'Add a bonus' });
    const form = sheet.getByRole('form', { name: 'Add a bonus', exact: true });
    await expect(form.getByRole('radio', { name: 'A streak', exact: true })).toBeChecked();
    await form.getByLabel('Good days in a row', { exact: true }).fill('3');
    await form.getByLabel('Bonus points', { exact: true }).fill('7');
    await form.locator('input[name="countsFrom"]').fill(countsFrom);
    await sheet.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(admin.getByRole('status')).toHaveText(
      'Bonus added. It pays overnight, once a day is over.',
    );
    await expect(rules.getByRole('listitem').filter({ hasText: RULE })).toContainText(
      'Counts from',
    );
    ruleId = sql(`select id from public.points_rule where household_id = '${HOUSEHOLD}'
                    and archived_at is null and streak_days = 3 and bonus_points = 7`);
    expect(
      sql(`select created_by is not null from public.points_rule where id = '${ruleId}'`),
    ).toBe('t');

    // Paying brings each child's history up to date first, then pays every earner's good runs of 3
    // or more that reached 3 on or after the date: Leo's among them.
    const first = await payBonuses();
    await expect(admin.getByRole('status')).toHaveText(/^Paid (one bonus|\d+ bonuses)\.$/);
    const expected = Number(
      sql(`select count(*) from public.streak_segment s
             join public.member m on m.id = s.member_id and m.earns_rewards and m.archived_at is null
            where s.household_id = '${HOUSEHOLD}' and s.kind = 'good' and s.length_days >= 3
              and s.start_date + 2 >= '${countsFrom}'::date`),
    );
    await expect(admin.getByRole('status')).toHaveText(
      expected === 1 ? 'Paid one bonus.' : `Paid ${expected} bonuses.`,
    );
    // Leo's: one, for the run that began 4 days before the seeded day, posted by the system and naming the rule.
    expect(
      sql(`select string_agg(amount || ':' || reason || ':' || created_by_type || ':' || dedupe_key, ',')
             from public.points_ledger where member_id = '${leo}' and points_rule_id = '${ruleId}'`),
    ).toBe(`7:3 good days in a row:system:rule:${ruleId}:${leo}:${addDays(seeded, -4)}`);
    expect(balance(leo)).toBe(before + 7);

    if (first.posted !== null) expect(first.posted).toBe(expected);

    // The done-when: paying again pays nothing. The ledger first, once the action has answered, then
    // what the page says: a second payment and a page still showing the first tap's words look alike.
    const again = await payBonuses();
    expect(
      sql(`select count(*) from public.points_ledger where points_rule_id = '${ruleId}'`),
      `bonuses in the ledger after paying again (the action sent the page to ${again.to || 'nowhere'})`,
    ).toBe(String(expected));
    expect(balance(leo)).toBe(before + 7);
    if (again.posted !== null) expect(again.posted, 'bonuses the second payment posted').toBe(0);
    await expect(
      admin.getByRole('status'),
      `the page after paying again (the action sent it to ${again.to || 'nowhere'})`,
    ).toHaveText('No new bonuses to pay.');
  });

  await test.step('[PTS-05] a bonus turned off pays nothing; back on it counts from today; archived, its bonuses stay', async () => {
    const paid = balance(leo);
    // [PTS-05-b] A bonus's on and off is its switch (WP-136, D-168 (4)).
    await rules.getByRole('switch', { name: RULE, exact: true }).click();
    await expect(admin.getByRole('status')).toHaveText(
      'Turned off. It pays nothing until it’s back on.',
    );
    await expect(rules.getByRole('listitem').filter({ hasText: RULE })).toContainText('· off');
    await expect(admin.getByRole('button', { name: 'Pay bonuses now' })).toHaveCount(0);

    // "Today" is the app's at the tap: the household's day just before or just after it.
    const before = householdToday();
    await rules.getByRole('switch', { name: RULE, exact: true }).click();
    await expect(admin.getByRole('status')).toHaveText('Turned on. It counts from today.');
    expect([before, householdToday()]).toContain(
      sql(`select counts_from from public.points_rule where id = '${ruleId}'`),
    );

    // Archive is under its ⋯, in red (D-168 (3)).
    await rules.getByRole('button', { name: `More for ${RULE}`, exact: true }).click();
    await admin
      .getByRole('dialog', { name: RULE })
      .getByRole('button', { name: `Archive: ${RULE}`, exact: true })
      .click();
    await expect(admin.getByRole('status')).toHaveText('Archived. Bonuses it paid stay.');
    // Archived ones open in their own sheet after an archive (WP-95, WP-136).
    const archived = admin.getByRole('dialog', { name: 'Archived bonuses' });
    await expect(
      archived.getByRole('list', { name: 'Archived bonuses', exact: true }),
    ).toContainText(RULE);
    expect(
      sql(`select archived_at is not null from public.points_rule where id = '${ruleId}'`),
    ).toBe('t');
    expect(balance(leo)).toBe(paid);
  });
});

test('[PTS-06][US-1108] on the board Leo chooses a wish, sees how far he is, and changes his mind', async () => {
  const leo = memberId('Leo');
  const maya = memberId('Maya');
  const people = board.getByRole('list', { name: 'Family', exact: true });

  // Maya's seeded wish: what she can spend against Movie night's 100.
  await people.getByRole('button', { name: 'Maya', exact: true }).click();
  const card = board.getByRole('region', { name: 'Saving for', exact: true });
  await expect(card).toContainText('Movie night');
  const hers = Math.min(Math.max(spendable(maya), 0), 100);
  await expect(card.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    `${hers} of 100, ${hers}%`,
  );

  // Leo has none yet; he picks Stay up 30 minutes late (25).
  await people.getByRole('button', { name: 'Leo', exact: true }).click();
  await expect(card).toContainText('Pick a reward from the shop to save up for.');
  await card.getByRole('button', { name: 'Choose a wish', exact: true }).click();
  const picker = board.getByRole('dialog', { name: 'What is Leo saving for?' });
  await picker.getByRole('button', { name: /Stay up 30 minutes late/ }).click();
  await expect(card).toContainText('Stay up 30 minutes late');
  await expect.poll(() => pin(leo)).toBe(`${STAY_UP}:device`);
  // Points to earn back count as none saved; with enough, the card offers to ask for it (WP-20).
  const his = Math.max(0, spendable(leo));
  await expect(card).toContainText(his >= 25 ? 'You have enough!' : `${25 - his} more`);

  // A parent sees who is saving for what.
  await admin.goto('/admin/rewards');
  const shop = admin.getByRole('list', { name: 'The shop', exact: true });
  await expect(
    shop.getByRole('listitem').filter({ hasText: 'Stay up 30 minutes late' }),
  ).toContainText('Leo is saving for it');
  await expect(shop.getByRole('listitem').filter({ hasText: 'Movie night' })).toContainText(
    'Maya is saving for it',
  );

  // He changes his mind: no wish. (Leo's page again: the parent's look above may have taken the
  // board past its idle return to Home.)
  await people.getByRole('button', { name: 'Leo', exact: true }).click();
  await card.getByRole('button', { name: 'Change', exact: true }).click();
  await picker.getByRole('button', { name: 'No wish', exact: true }).click();
  await expect(card).toContainText('Pick a reward from the shop to save up for.');
  await expect.poll(() => pin(leo)).toBe('none');
  expect(pin(maya)).toBe(`${MOVIE_NIGHT}:admin`);
});

test('[PTS-06] the wishes API: only for a child who earns, only a reward in the shop, JSON only', async () => {
  const wish = (member: string, item: string | null) =>
    board.request.post('/api/wishes', { data: { member_id: member, item_id: item } });
  let res = await wish(memberId('Alex'), STAY_UP);
  expect(res.status()).toBe(409);
  expect(await res.json()).toEqual({ error: 'not_earning' });
  res = await wish(memberId('Leo'), crypto.randomUUID());
  expect(res.status()).toBe(404);
  expect(await res.json()).toEqual({ error: 'not_in_shop' });
  res = await wish('not-a-member', STAY_UP);
  expect(res.status()).toBe(400);
  res = await board.request.post('/api/wishes', {
    form: { member_id: memberId('Leo'), item_id: STAY_UP },
  });
  expect(res.status()).toBe(415);
  // Pinning the same again changes nothing; unpinning leaves nothing.
  const leo = memberId('Leo');
  expect((await wish(leo, STAY_UP)).status()).toBe(200);
  expect((await wish(leo, STAY_UP)).status()).toBe(200);
  expect(sql(`select count(*) from public.wishlist_pin where member_id = '${leo}'`)).toBe('1');
  expect((await wish(leo, null)).status()).toBe(200);
  expect(pin(leo)).toBe('none');
});
