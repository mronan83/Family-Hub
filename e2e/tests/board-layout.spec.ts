import { appendFileSync } from 'node:fs';
import { expect, test, type Page } from '../support/test';
import { boardFold, pairBoard, retireBoard } from '../support/board';
import { unfold } from '../support/fold';
import { sql as query } from '../support/db';
import { ownHousehold } from '../support/household';

// [BRD-01][BRD-05][US-1004] The board's home screen on the preview (WP-35, D-66, D-67). A board paired
// here opens on the family dashboard: the calendar (five days unless set), today's list, then the
// cards. The done-when: Alex moves a card on Boards, and the board shows the new order within 3
// seconds, 10 times in 11. Alex then gives this board its own layout (the month, without Goals); the household's
// stays as it was. The household's layout and the board are put back at the end.
const family = ownHousehold('board-layout');
const db = process.env.SUPABASE_DB_URL;
const HOUSEHOLD = family.id;
const BOARD = 'Layout e2e';
const sql = (q: string) => query(db!, q);

test.skip(!db || !process.env.VERCEL_AUTOMATION_BYPASS_SECRET, 'runs in the e2e workflow');

let admin: Page;
let board: Page;

/** A line for the run's report: the e2e workflow prints it to the log and the run summary. */
function report(line: string) {
  console.log(line);
  if (process.env.E2E_REPORT) appendFileSync(process.env.E2E_REPORT, `${line}\n`);
}

/** The household's layout as the seed left it: none saved, so the defaults. */
const putBack = () =>
  sql(
    `update public.household_settings set board_layout = '{}' where household_id = '${HOUSEHOLD}'`,
  );

const cards = () => board.locator('.fw-dash__cards > section h2');
const everyBoard = () =>
  admin.getByRole('form', { name: 'Home screen for every board', exact: true });

/**
 * [D-110] Waits for the server's answer to the save a click starts, and says when it came: a latency
 * budget runs from that answer, and the save's own time is reported apart.
 */
async function saved(click: () => Promise<void>) {
  const answer = admin.waitForResponse(
    (r) => r.request().method() === 'POST' && r.request().headers()['next-action'] !== undefined,
  );
  const pressed = Date.now();
  await click();
  await answer;
  return { pressed, saved: Date.now() };
}

/** The board's home screen, opened again if something left it elsewhere. */
async function home() {
  const button = board
    .getByRole('list', { name: 'Family', exact: true })
    .getByRole('button', { name: 'Home', exact: true });
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
  await expect(board.locator('.fw-dash')).toBeVisible();
}

test.beforeAll(async ({ browser }, testInfo) => {
  // Signing in and pairing a board takes 10 to 40 s on a cold preview (pairBoard).
  testInfo.setTimeout(120_000);
  putBack();
  ({ admin, board } = await pairBoard(browser, BOARD));
});

test.afterAll(async () => {
  putBack();
  await retireBoard(board, BOARD);
});

test('[BRD-01][BRD-05][D-66] a new board opens on the dashboard: five days, today’s list, then the cards', async () => {
  await home();
  await expect(board.locator('.fw-dash')).toHaveAttribute('data-span', '5');
  await expect(board.locator('.fw-dash .fw-tgrid__head')).toHaveCount(5);
  await expect(board.getByRole('heading', { name: 'Today’s list', level: 2 })).toBeVisible();
  // [D-80] Today's meals sit above Today's list (WP-28), not among the cards.
  await expect(cards()).toHaveText(['Goals', 'Waiting for a parent', 'Coming up']);
});

test('[BRD-05][US-1004] the done-when: Alex moves a card on Boards, and the board shows the new order within 3 seconds (p90 of 11)', async () => {
  // One sample judged a typical-latency budget on its own, and a moment's Realtime delay on the
  // shared database failed it (3.2 s once, while DEV-05 saw 4.7 s in the same run). Measured like
  // DEV-05 instead: Coming up moves up, down, up … eleven times, and 10 of the 11 must be in time.
  // Each move is a fresh Boards page, a save and the board's change: 4 to 10 s on the preview. 3× the
  // slow end for each of the 11.
  test.setTimeout(11 * 30_000);
  await home();
  const ORDERS = ['Goals|Coming up|Waiting for a parent', 'Goals|Waiting for a parent|Coming up'];
  const samples: number[] = [];
  const saves: number[] = [];
  // [WP-128] Each sample's board read (its last read's span), so a slow p90 says whether the
  // database's read or the rest was slow (#168).
  const reads: number[] = [];
  const lastRead = () =>
    board.evaluate(() => {
      const s = document.querySelector('[data-events]');
      const n = (a: string) => Number(s?.getAttribute(a) ?? 0);
      return n('data-read-to') - n('data-read-from');
    });
  for (let i = 0; i < 11; i++) {
    // Each sample starts from a known order: the one the last move left (or the household's default).
    await expect(cards(), `the order before move ${i + 1}`).toHaveText(
      ORDERS[(i + 1) % 2]!.split('|'),
    );
    await admin.goto('/admin/devices');
    // [DEV-09][D-118] The household's Home screen, folded at first to one line (WP-91).
    await unfold(admin.locator('#layout-household > details'));
    const up = i % 2 === 0;
    const move = everyBoard().getByRole('button', {
      name: `Move Coming up ${up ? 'up' : 'down'}`,
      exact: true,
    });
    await expect(move).toBeEnabled();
    // Timed in the board's own page, checked every 50 ms, from the moment the server answered the
    // save (the save's own time is reported apart). A sample that never shows counts as 15 s, and
    // measuring goes on, so a slow run still reports.
    const shown = board
      .waitForFunction(
        (want) =>
          [...document.querySelectorAll('.fw-dash__cards > section h2')]
            .map((h) => h.textContent?.trim())
            .join('|') === want && Date.now(),
        ORDERS[i % 2],
        { polling: 50, timeout: 15_000 },
      )
      .then(
        async (handle) => (await handle.jsonValue()) as number,
        () => null,
      );
    const save = await saved(() => move.click());
    const at = await shown;
    saves.push(save.saved - save.pressed);
    samples.push(at === null ? 15_000 : Math.max(0, at - save.saved));
    reads.push(await lastRead());
    // Saved, said beside the form it came from, before the next move.
    await expect(admin.locator('#layout-household').getByRole('status')).toHaveText(
      'Saved the home screen for every board. It shows the change in a moment.',
    );
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const p90 = sorted[Math.ceil(0.9 * sorted.length) - 1]!;
  report(
    `BRD-05 layout change reached the board: p50 ${sorted[5]} ms, p90 ${p90} ms, max ${sorted[10]} ms after the save's answer (budget 3000 ms); samples ${samples.join(', ')}; the saves took ${saves.join(', ')} ms; the board's reads took ${reads.join(', ')} ms`,
  );
  expect(
    p90,
    `BRD-05 p90 over 3 s: samples ${samples.join(', ')} ms; the saves took ${saves.join(', ')} ms; the board's reads took ${reads.join(', ')} ms`,
  ).toBeLessThanOrEqual(3_000);
  // An odd number of moves leaves Coming up a place higher than the seed had it.
  await expect(cards()).toHaveText(['Goals', 'Coming up', 'Waiting for a parent']);
  expect(
    sql(
      `select board_layout -> 'cards' -> 2 ->> 'id' from public.household_settings where household_id = '${HOUSEHOLD}'`,
    ),
  ).toBe('coming');
});

test('[BRD-05][D-67][NFR-14-d] a board with its own layout: the month and no Goals here; every other board keeps the household’s', async () => {
  // [D-110] Own data: the household's default layout, whatever the test before left (its odd number of
  // moves when it passed, the seed's order when it failed and a re-run made the household afresh).
  putBack();
  // The household's layout as it is before this board gets its own.
  const household = () =>
    sql(
      `select coalesce(board_layout::text, '') from public.household_settings where household_id = '${HOUSEHOLD}'`,
    );
  const householdBefore = household();
  await admin.goto('/admin/devices');
  // [DEV-09][D-118] The board's fold opened (WP-91), its Home screen inside.
  const fold = await boardFold(admin, BOARD);
  await expect(fold.locator(':scope > summary')).toContainText('household layout');
  const own = fold.getByRole('form', { name: `Layout for ${BOARD}`, exact: true });
  await own.getByLabel(`Give ${BOARD} its own layout`).check();
  await own.getByRole('button', { name: 'Save', exact: true }).click();
  // It starts as a copy of the household's, the board opened where it was saved.
  const mine = admin.getByRole('form', { name: `Home screen on ${BOARD}`, exact: true });
  await expect(mine).toBeVisible();
  await expect(fold.locator(':scope > summary')).toContainText('its own layout');
  await mine.getByRole('radio', { name: 'Month', exact: true }).check();
  await mine.getByRole('checkbox', { name: /^Goals/ }).uncheck();
  await mine.getByRole('button', { name: 'Save layout', exact: true }).click();
  const id = sql(
    `select id from public.device where household_id = '${HOUSEHOLD}' and name = '${BOARD}' and status = 'active'`,
  );
  await expect(admin.locator(`#layout-${id}`).getByRole('status')).toHaveText(
    `Saved the home screen for ${BOARD}. It shows the change in a moment.`,
  );

  await home();
  await expect(board.locator('.fw-dash')).toHaveAttribute('data-span', 'month');
  // The default's cards less Goals, in the default's order.
  await expect(cards()).toHaveText(['Waiting for a parent', 'Coming up']);
  expect(
    sql(`select board_config -> 'layout' ->> 'calendar' from public.device
          where household_id = '${HOUSEHOLD}' and name = '${BOARD}'`),
  ).toBe('month');
  // The household's is as it was.
  expect(household(), 'the household’s layout').toBe(householdBefore);

  // Save again with "its own layout" still ticked: the board keeps the layout it has, rather than
  // starting again from the household's (found while writing the user guide).
  // The status from the first save is still shown, so wait for this save's own answer.
  await saved(() =>
    admin
      .locator(`#layout-${id}`)
      .getByRole('form', { name: `Layout for ${BOARD}`, exact: true })
      .getByRole('button', { name: 'Save', exact: true })
      .click(),
  );
  await expect(admin.locator(`#layout-${id}`).getByRole('status')).toBeVisible();
  expect(
    sql(`select board_config -> 'layout' ->> 'calendar' from public.device
          where household_id = '${HOUSEHOLD}' and name = '${BOARD}'`),
  ).toBe('month');
  await expect(board.locator('.fw-dash')).toHaveAttribute('data-span', 'month');
});
