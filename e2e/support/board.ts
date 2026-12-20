import {
  expect,
  type Browser,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from '@playwright/test';
import { sql } from './db';
import { currentHousehold } from './household';
import { noteSignIn, signIn } from './session';

/**
 * Retires a board a spec paired, once the spec is done with it. Its browser context closes, so it
 * stops listening and sending, and its device is removed, so anything it left queued can't reach the
 * spec's household. Files run one after another in one browser, so without this every board stays live
 * for the rest of the run: since WP-20 any of them can take a goal's celebration ("whichever board
 * shows it first"), and any can replay a check-off from its outbox in the middle of another spec.
 */
export async function retireBoard(board: Page | undefined, name: string): Promise<void> {
  await board
    ?.context()
    .close()
    .catch(() => {});
  const db = process.env.SUPABASE_DB_URL;
  if (!db) return;
  sql(
    db,
    `delete from public.device_pairing where household_id = '${currentHousehold().id}' and device_name = '${name}';
     delete from public.device where household_id = '${currentHousehold().id}' and name = '${name}';`,
  );
}

const exactly = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

/**
 * [DEV-01][DEV-09-a][D-170] Boards' "Add a board" form (WP-137): + in the page bar opens it as a sheet.
 * The admin is on Boards.
 */
export async function addBoardForm(admin: Page): Promise<Locator> {
  // [D-110] React has taken the page over: a tap before then opens nothing.
  await expect(admin.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await admin
    .getByRole('navigation', { name: 'Boards', exact: true })
    .getByRole('button', { name: 'Add a board', exact: true })
    .click();
  const form = admin
    .getByRole('dialog', { name: 'Add a board', exact: true })
    .getByRole('form', { name: 'Add a board', exact: true });
  await expect(form).toBeVisible();
  return form;
}

/**
 * [DEV-03][DEV-09-b][D-170] A board's own page (WP-137), opened from its row on Boards: the admin is on
 * Boards, and is on the board's page, its name as the heading, when this returns.
 */
export async function boardPage(admin: Page, name: string): Promise<void> {
  await expect(admin.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await admin
    .getByRole('list', { name: 'Paired boards', exact: true })
    .getByRole('listitem')
    .filter({ has: admin.locator('.fw-cell__title', { hasText: exactly(name) }) })
    .getByRole('link')
    .click();
  await expect(admin).toHaveURL(/\/admin\/devices\/[^/?#]+/);
  await expect(admin.getByRole('heading', { name, level: 1, exact: true })).toBeVisible();
}

/**
 * [DEV-09-b][D-170] Opens the sheet a row of a board's page opens (Theme, Asleep, Calendars, Home
 * screen, Name: its words start the row's name), and returns the sheet, by its title.
 */
export async function boardSheet(admin: Page, row: string, title = row): Promise<Locator> {
  await admin
    .getByRole('main')
    .getByRole('button', { name: new RegExp(`^${row}`) })
    .first()
    .click();
  const sheet = admin.getByRole('dialog', { name: title, exact: true });
  await expect(sheet).toBeVisible();
  return sheet;
}

/**
 * [DEV-01] The pairing code the admin's Boards page shows once "Get a pairing code" was pressed, read
 * when all eight digits are there (a read before the server answers would get an empty code).
 */
export async function pairingCode(admin: Page): Promise<string> {
  const code = admin.getByTestId('pairing-code');
  await expect(code).toHaveText(/\d{4}\D?\d{4}/);
  return ((await code.textContent()) ?? '').replace(/\D/g, '');
}

/**
 * [DEV-01][D-110] A board of the spec's own household (D-137), as the board specs pair it: any board of
 * this name left by an earlier run removed, Alex signed in on Boards, a pairing code asked for and read
 * once all eight digits are there, and a board in a context of its own paired with it and streaming
 * changes ("Live"). Returns the admin page, still on Boards (close it when it is not needed), and the
 * board. The caller retires the board in afterAll (retireBoard).
 *
 * Measured on the preview: sign-in, a cold Boards page, the pairing code's server action and the pair
 * take 10 to 40 s; the beforeAll that calls this gives it 120 s.
 */
export async function pairBoard(
  browser: Browser,
  name: string,
  {
    admin: adminOptions,
    board: boardOptions,
  }: { admin?: BrowserContextOptions; board?: BrowserContextOptions } = {},
): Promise<{ admin: Page; board: Page }> {
  const db = process.env.SUPABASE_DB_URL!;
  sql(
    db,
    `delete from public.device_pairing where household_id = '${currentHousehold().id}' and device_name = '${name}';
     delete from public.device where household_id = '${currentHousehold().id}' and name = '${name}';`,
  );
  const admin = await browser.newPage(adminOptions);
  await signIn(admin);
  await admin.goto('/admin/devices');
  const form = await addBoardForm(admin);
  await form.getByLabel('Board name', { exact: true }).fill(name);
  await form.getByRole('button', { name: 'Get a pairing code', exact: true }).click();
  const code = await pairingCode(admin);

  const board = await (await browser.newContext(boardOptions)).newPage();
  await board.goto('/board');
  await board.getByLabel('Pairing code from the admin app', { exact: true }).fill(code);
  await board.getByRole('button', { name: 'Pair this board', exact: true }).click();
  await expect(board).toHaveURL(/\/board$/);
  // Pairing signs the board's own sign-in in (app/(board)/board/pair/actions.ts).
  noteSignIn(`board ${name}`);
  // Changes stream before the specs rely on the board reading again (devices.spec: up to about 20 s
  // after a quiet spell).
  await expect(board.getByRole('status')).toHaveText('Live', { timeout: 30_000 });
  return { admin, board };
}

/**
 * [DEV-05][WP-128] What the board's status says about its last changes and reads (the marks the
 * board writes for e2e, board.tsx): how many changes it heard and when the last came, whether a read
 * is out and since when, and the last read's span and what it read (1 the snapshot, 2 the grocery
 * list, 3 both). A failure on the board then says whether Realtime, the read or the screen was slow.
 */
export async function boardStages(board: Page): Promise<string> {
  const status = board.locator('[data-events]').first();
  if (!(await status.count())) return 'the board shows no status marks';
  const n = async (name: string) => Number((await status.getAttribute(name)) ?? 0);
  const ago = async (name: string) => {
    const t = await n(name);
    return t ? `${Date.now() - t} ms ago` : 'never';
  };
  const reading = await n('data-reading-since');
  return (
    `board: ${await n('data-events')} change(s) heard, the last ${await ago('data-heard-at')}; ` +
    `${reading ? `a read out for ${Date.now() - reading} ms` : 'no read out'}; ` +
    `the last read ${(await n('data-read-to')) - (await n('data-read-from'))} ms, ended ${await ago('data-read-to')}, ` +
    `of ${['nothing', 'the snapshot', 'the grocery list', 'both'][await n('data-read-what')] ?? '?'}; ` +
    `${await n('data-read-failed')} failed read(s)`
  );
}

/** [WP-128] Runs a check on the board; if it fails, its error says where the board was (boardStages). */
export async function onBoard(board: Page, check: () => Promise<void>): Promise<void> {
  try {
    await check();
  } catch (e) {
    const stages = await boardStages(board).catch(() => 'the board’s marks could not be read');
    if (e instanceof Error) e.message = `${e.message}\n${stages}`;
    throw e;
  }
}
