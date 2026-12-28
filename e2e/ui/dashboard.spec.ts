import { expect, test, type Page, measure, measureAll, boxOf, contrastOk } from './test';
import { floors } from '../support/floors';

// [BRD-01][BRD-05][BRD-07][US-1001][US-1004][US-1006] The family dashboard (WP-35, D-66) on
// /dev/board: the board's home screen, its calendar (?span=3|5|7|month), today's list with a face per
// person, the cards in the layout's order (?cards=…), "More info", tiles of one height, and (D-74)
// one screen with the rail, the calendar's view chosen on the board, the cards' rows opening what
// they are about, and the idle return. On the redesign (WP-139, D-172): the top bar and its lines,
// what waits for a parent in a sheet, Today's meals under the calendar, the rail's pages always in
// sight, no title cut short, and the now line off red. At the board's 1920×1080. Saving a layout on Boards and seeing it on a
// real board within 3 seconds runs in e2e/tests/board-layout.spec.ts.
test.use({ viewport: { width: 1920, height: 1080 } });

const MAYA = 'f1000000-0000-4000-8000-000000000001';
const ALEX = 'f1000000-0000-4000-8000-000000000003';

const people = (page: Page) => page.getByRole('list', { name: 'Family', exact: true });
const list = (page: Page) => page.locator('.fw-dash__list');
const posts = (page: Page) =>
  page.evaluate(() =>
    (
      (
        window as unknown as {
          __fwPosts?: { occurrence_id: string; event_type: string; done_by?: string[] }[][];
        }
      ).__fwPosts ?? []
    ).flat(),
  );

/** Buttons under 56 px, text under 28 px (the calendar's own floors in it, D-82) and the page's width, for BRD-03 and NFR-11. */
const fit = (page: Page) => measure(page, floors, { buttons: '.fw-board', text: '.fw-today' });

/**
 * [CAL-04-a] Text in the dashboard that runs out of its box or is cut short: a long title in the
 * list; in the calendar, a title whose words reach past its block's edges or that is cut with "…"
 * (WP-139: a long title takes a second line inside its block, at D-82's sizes).
 */
const spills = (page: Page) =>
  measure(page, () => [
    ...[...document.querySelectorAll('.fw-dash .fw-dash__title')]
      .filter((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const box = (el.closest('li') ?? el).getBoundingClientRect();
        return range.getBoundingClientRect().right > box.right + 1;
      })
      .map((el) => el.textContent),
    ...[...document.querySelectorAll<HTMLElement>('.fw-dash .fw-tgrid__title')]
      .filter((el) => {
        const block = el.closest('button')!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const words = range.getBoundingClientRect();
        const style = getComputedStyle(el);
        const cut =
          style.textOverflow === 'ellipsis' &&
          style.overflow !== 'visible' &&
          el.scrollWidth > el.clientWidth + 1;
        return cut || words.right > block.right + 1 || words.bottom > block.bottom + 1;
      })
      .map((el) => el.textContent),
  ]);

for (const theme of ['day', 'evening'] as const) {
  for (const span of ['5', 'month'] as const) {
    test(`[BRD-03][NFR-11] the dashboard with ${span === 'month' ? 'the month' : 'five days'} fits the board in ${theme}: 56 px targets, 28 px text, AA contrast`, async ({
      page,
    }) => {
      await page.goto(`/dev/board?theme=${theme}&span=${span}`);
      await expect(page.locator('.fw-dash')).toHaveAttribute('data-span', span);
      expect(await fit(page)).toEqual({ wide: 1920, small: [], tiny: [] });
      expect(await spills(page)).toEqual([]);
      await contrastOk(page);
    });
  }
}

test('[BRD-01][D-66] home is the dashboard: the calendar first, today’s list beside it, then the cards', async ({
  page,
}) => {
  await page.goto('/dev/board');
  await expect(people(page).getByRole('button', { name: 'Home', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('heading', { name: /^Next 5 days/, level: 2 })).toBeVisible();
  await expect(page.locator('.fw-dash .fw-tgrid__head')).toHaveCount(5);
  await expect(page.locator('.fw-dash .fw-tgrid__head').first()).toHaveAttribute('data-today', '');
  await expect(list(page).getByRole('heading', { level: 3 })).toHaveText([
    'Overdue',
    'Morning',
    'After school',
    'Evening',
    'Anytime',
  ]);
  // [BRD-05][D-172] The cards with something to show, in the default order (WP-139); nothing waits
  // for a parent, which is a line in the top bar, not a card.
  await expect(page.locator('.fw-dash')).toHaveAttribute('data-cards', 'goals waiting coming');
  await expect(page.locator('.fw-dash__cards > section h2')).toHaveText(['Goals', 'Coming up']);
  await expect(page.locator('.fw-board__line')).toHaveText(['Nothing waiting for a parent']);
  // [PTS-02] Each child's points in their button; adults have none.
  await expect(people(page).locator('[data-pill-balance]')).toHaveCount(2);
  await expect(
    people(page).getByRole('button', { name: 'Maya', exact: true }).locator('[data-pill-balance]'),
  ).toHaveAttribute('data-pill-balance', '42');
});

test('[BRD-07][D-66] an item everyone does their own is one row with a face each; a tap checks it off for that person', async ({
  page,
}) => {
  await page.goto('/dev/board');
  const bed = list(page).locator('li[data-row]', { hasText: 'Make bed' });
  await expect(bed).toHaveCount(1);
  await expect(bed.locator('.fw-face')).toHaveCount(2);
  await bed.getByRole('button', { name: 'Check off Make bed for Maya', exact: true }).click();
  await expect(
    bed.getByRole('button', { name: 'Undo Make bed for Maya', exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => posts(page))
    .toEqual([
      expect.objectContaining({
        occurrence_id: 'bed-maya',
        event_type: 'complete',
        done_by: [MAYA],
      }),
    ]);
  // [PTS-02] Maya's points in the top bar move at once.
  await expect(
    people(page).getByRole('button', { name: 'Maya', exact: true }).locator('[data-pill-balance]'),
  ).toHaveAttribute('data-pill-balance', '47');
});

test('[US-305] a done face undoes with a second tap', async ({ page }) => {
  await page.goto('/dev/board');
  await page.getByRole('button', { name: 'Check off Make bed for Maya', exact: true }).click();
  await page.getByRole('button', { name: 'Undo Make bed for Maya', exact: true }).click();
  await page
    .getByRole('button', { name: 'Tap again to undo Make bed for Maya', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Check off Make bed for Maya', exact: true }),
  ).toBeVisible();
  await expect
    .poll(async () => (await posts(page)).map((e) => e.event_type))
    .toEqual(['complete', 'undo']);
});

test('[CHR-04][D-30] a shared item: the face tapped is who did it, and the others are covered', async ({
  page,
}) => {
  await page.goto('/dev/board');
  const dog = list(page).locator('li[data-row]', { hasText: 'Feed the dog' });
  await dog.getByRole('button', { name: 'Check off Feed the dog for Alex', exact: true }).click();
  await expect(dog.locator('.fw-face[data-state="covered"]')).toHaveCount(1);
  await expect(
    dog.getByRole('button', { name: 'Feed the dog: done by someone else for Maya', exact: true }),
  ).toBeDisabled();
  await expect
    .poll(() => posts(page))
    .toEqual([expect.objectContaining({ occurrence_id: 'dog', done_by: [ALEX] })]);
});

test('[CAL-04][D-66] the month: a dot per calendar on a day with events; a tap opens that day', async ({
  page,
}) => {
  await page.goto('/dev/board?span=month');
  const cells = page.locator('.fw-dash__cells li');
  expect(await cells.count()).toBeGreaterThanOrEqual(35);
  const today = page.locator('.fw-dash__cells li[data-today]');
  // Today: Spelling test (School) and Swim (Family), two calendars, two dots.
  await expect(today.locator('.fw-dash__dots i')).toHaveCount(2);
  const label = await today.getByRole('button').getAttribute('aria-label');
  expect(label).toMatch(/: 2 events$/);
  await today.getByRole('button').click();
  await expect(
    page.getByRole('group', { name: 'Calendar view' }).getByRole('button', { name: 'Day' }),
  ).toHaveAttribute('aria-pressed', 'true');
  // Its all-day test across the top, its swim in the hours.
  await expect(page.locator('.fw-tgrid__bar')).toHaveText([/Spelling test/]);
  await expect(page.locator('.fw-bcal__event')).toHaveText([/Swim/]);
});

test('[CAL-04][D-82] home: all-day events across the top, a row for each hour something starts in, lined up; now a line across today', async ({
  page,
}) => {
  // Monday at 3:10 pm, New York.
  await page.clock.install({ time: new Date('2026-10-12T15:10:00-04:00') });
  await page.goto('/dev/board?allday=1');
  const card = page.locator('.fw-dash__cal');
  await expect(card.getByRole('heading', { level: 2 })).toContainText('Oct 12 – 16');
  // Today: four all-day events, two lanes, "+2" on its head.
  await expect(card.locator('.fw-tgrid__head[data-today]')).toContainText('+2');
  await expect(card.locator('.fw-tgrid__head[data-today]')).toHaveAccessibleName(
    'Open Mon, Oct 12, 2 more all-day',
  );
  // The hours with something starting: 9 am (the dentist), 2 pm (the meeting and the orthodontist,
  // one under the other), 5 pm (the swim), 7 pm (book club). Now, 3:10, falls among the skipped
  // hours before 5 pm: its line is on their band, and every hour keeps its name (WP-145).
  await expect(card.locator('.fw-hgrid__rule')).toHaveCount(4);
  await expect(card.locator('.fw-hgrid__hour')).toHaveText(['9 am', '2 pm', '5 pm', '7 pm']);
  await expect(card.locator('.fw-tgrid__now-tag')).toHaveText('3:10');
  const [meeting, ortho] = await Promise.all(
    ['Team meeting', 'Orthodontist'].map((t) =>
      boxOf(card.locator('.fw-tgrid__event', { hasText: t })),
    ),
  );
  expect(ortho!.x).toBeCloseTo(meeting!.x, 0);
  expect(ortho!.y).toBeGreaterThanOrEqual(meeting!.y + meeting!.height - 1);
  // An event's start leads its block; a tap shows it in full.
  await expect(card.locator('.fw-tgrid__event', { hasText: 'Dentist' })).toHaveText(
    /^9:30\s*Dentist$/,
  );
  await card.locator('.fw-tgrid__event', { hasText: 'Dentist' }).click();
  await expect(page.getByRole('dialog', { name: 'Dentist' })).toContainText('12 Made-up Street');
});

test('[CAL-04-a][D-172] no title ends in “…”: one too long for its day takes a second line inside its block, in three, five and seven days', async ({
  page,
}) => {
  for (const span of ['3', '5', '7']) {
    await page.goto(`/dev/board?span=${span}&allday=1`);
    await expect(page.locator('.fw-tgrid__bar', { hasText: 'Grandparents' })).toBeVisible();
    expect(await spills(page), `${span} days`).toEqual([]);
    // Every title in whole, never "…".
    const titles = await measure(page, () =>
      [...document.querySelectorAll<HTMLElement>('.fw-dash .fw-tgrid__title')].map((el) => ({
        text: el.textContent,
        ellipsis:
          getComputedStyle(el).textOverflow === 'ellipsis' &&
          getComputedStyle(el).whiteSpace === 'nowrap',
      })),
    );
    expect(
      titles.filter((t) => t.ellipsis).map((t) => t.text),
      `${span} days`,
    ).toEqual([]);
  }
  // Five days: Team meeting is on two lines, Dentist on one, each inside its block.
  await page.goto('/dev/board?span=5');
  const [meeting, dentist] = await Promise.all(
    ['Team meeting', 'Dentist'].map((t) =>
      boxOf(page.locator('.fw-dash .fw-tgrid__event', { hasText: t })),
    ),
  );
  expect(meeting!.height).toBeGreaterThan(dentist!.height * 1.5);
});

for (const theme of ['day', 'evening'] as const) {
  test(`[CAL-04-b][D-172] the now line and its time are the text’s colour, not red, on Home and on the Calendar in ${theme}`, async ({
    page,
  }) => {
    await page.goto(`/dev/board?theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const colours = (grid: string, line: string) =>
      measure(
        page,
        ([g, l]) => {
          const bg = (el: Element, pseudo?: string) => getComputedStyle(el, pseudo).backgroundColor;
          const root = document.querySelector(g)!;
          const mark = root.querySelector(l)!;
          return {
            text: getComputedStyle(document.querySelector('.fw-board')!).color,
            // The line is the mark itself (the Calendar) or drawn before it (Home).
            line: [bg(mark), bg(mark, '::before')],
            tag: bg(root.querySelector('.fw-tgrid__now-tag')!),
          };
        },
        [grid, line] as const,
      );
    const home = await colours('.fw-hgrid', '.fw-tgrid__now');
    expect(home.tag).toBe(home.text);
    expect(home.line).toContain(home.text);
    await people(page).getByRole('button', { name: 'Calendar', exact: true }).click();
    await expect(page.locator('.fw-tgrid__col > .fw-tgrid__now')).toBeVisible();
    const week = await colours('.fw-tgrid', '.fw-tgrid__col > .fw-tgrid__now');
    expect(week.tag).toBe(week.text);
    expect(week.line).toContain(week.text);
  });
}

test('[CAL-04][D-66] a day’s head in the columns opens that day too', async ({ page }) => {
  await page.goto('/dev/board?span=3');
  await expect(page.locator('.fw-dash .fw-tgrid__head')).toHaveCount(3);
  await page.locator('.fw-dash .fw-tgrid__head').nth(1).click();
  await expect(
    page.getByRole('group', { name: 'Calendar view' }).getByRole('button', { name: 'Day' }),
  ).toHaveAttribute('aria-pressed', 'true');
  // Tomorrow: the dentist and Alex's meeting.
  await expect(page.locator('.fw-bcal__event')).toHaveText([/Dentist/, /Team meeting/]);
});

test('[BRD-05][US-1004] the cards show in the layout’s order, and only those shown', async ({
  page,
}) => {
  await page.goto('/dev/board?cards=coming,goals');
  await expect(page.locator('.fw-dash')).toHaveAttribute('data-cards', 'coming goals');
  await expect(page.locator('.fw-dash__cards > section h2')).toHaveText(['Coming up', 'Goals']);
  // What waits for a parent is hidden by this layout: no card, and no line in the bar either.
  await expect(page.locator('.fw-board__line')).toHaveCount(0);
  await expect(page.locator('.fw-dash__coming')).toContainText([
    'Grandparents visit',
    'Picture day',
  ]);
});

test('[CAL-09-b][US-508] Coming up shows each of an event’s calendar’s people', async ({
  page,
}) => {
  await page.goto('/dev/board?cards=coming');
  // Picture day is School's, Maya's and Leo's: both faces; the family's visit has none.
  const picture = page.locator('.fw-dash__coming', { hasText: 'Picture day' });
  await expect(picture.locator('.fw-dash__who > *')).toHaveCount(2);
  const visit = page.locator('.fw-dash__coming', { hasText: 'Grandparents visit' });
  await expect(visit.locator('.fw-dash__who')).toHaveCount(0);
});

test('[D-66] "More info" opens an item in full; Escape closes it', async ({ page }) => {
  await page.goto('/dev/board');
  await page.getByRole('button', { name: 'More info about Feed the dog', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Feed the dog' });
  await expect(dialog).toContainText('One scoop of dry food, and fresh water in the blue bowl.');
  await expect(dialog).toContainText('By 5:00 pm (evening)');
  await expect(dialog).toContainText('Maya:');
  await expect(dialog).toContainText('Alex:');
  await contrastOk(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  // No "More info" where there is nothing more.
  await expect(page.getByRole('button', { name: 'More info about Set the table' })).toHaveCount(0);
  // A tile has it too, on a person's screen.
  await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
  await page.getByRole('button', { name: 'More info about Homework', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Homework' })).toContainText(
    'Reading log and spelling words',
  );
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('[D-66][D-174] a row on Chores and on a person’s screen is as tall as its words: no title is cut short', async ({
  page,
}) => {
  await page.goto('/dev/board?chores=long');
  for (const view of ['Chores', 'Maya']) {
    await people(page).getByRole('button', { name: view, exact: true }).click();
    const cut = await measureAll(page.locator('.fw-today__tile'), (rows) =>
      rows
        .filter((r) => {
          const title = r.querySelector('.fw-dash__title')!;
          const [words, row] = [title.getBoundingClientRect(), r.getBoundingClientRect()];
          return title.scrollHeight > title.clientHeight + 2 || words.bottom > row.bottom;
        })
        .map((r) => r.textContent),
    );
    expect(cut, view).toEqual([]);
  }
});

const screen = (page: Page) => page.locator('.fw-today__screen');
const scrolled = (page: Page) => screen(page).evaluate((el) => el.scrollTop);
const view = (page: Page) => page.getByRole('group', { name: 'Calendar view' });

test('[BRD-01][BRD-09][BRD-09-a][US-1008][D-74] one screen: the page never scrolls; the rail to Groceries, the bar, the meals, every card and all of today’s list are in sight', async ({
  page,
}) => {
  // The grocery list has 2 asks waiting, and Maya owes $3 (penalties on): the rail's fullest.
  await page.goto('/dev/board?groceries=1&penalties=1');
  await expect(page.locator('.fw-dash')).toBeVisible();
  expect(await measure(page, () => document.documentElement.scrollHeight)).toBe(1080);
  await expect(people(page).locator('[data-owes]')).toHaveText('Owes $3');
  for (const part of [
    people(page).getByRole('button', { name: 'Home', exact: true }),
    people(page).getByRole('button', { name: 'Calendar', exact: true }),
    people(page).getByRole('button', { name: /^Groceries/ }),
    people(page).locator('.fw-today__railcount'),
    page.locator('.fw-board__bar'),
    page.locator('.fw-dash__cal'),
    list(page),
    page.getByRole('region', { name: 'Today’s meals', exact: true }),
    ...['Goals', 'Coming up'].map((name) =>
      page.locator('.fw-dash__card').filter({ has: page.getByRole('heading', { name }) }),
    ),
  ]) {
    const box = (await boxOf(part))!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(1080);
  }
  // The rail runs down the left, beside everything else.
  const rail = (await boxOf(people(page)))!;
  const bar = (await boxOf(page.locator('.fw-board__bar')))!;
  expect(rail.x).toBe(0);
  expect(bar.x).toBeGreaterThanOrEqual(rail.x + rail.width);
  // [BRD-09-a] Nothing to scroll to: the rail, today's meals, the calendar's hours and today's
  // list each hold all they have, and all 8 rows of the list are inside it.
  const inside = await measure(page, () => {
    const over = (s: string) => {
      const el = document.querySelector(s)!;
      // Heights are whole numbers of a fraction: one px over is nothing to scroll to.
      return Math.max(0, el.scrollHeight - el.clientHeight - 1);
    };
    const body = document.querySelector('.fw-dash__list-body')!.getBoundingClientRect();
    const rows = [...document.querySelectorAll('.fw-dash__list li[data-row]')].map((r) =>
      r.getBoundingClientRect(),
    );
    return {
      rail: over('.fw-today__people'),
      meals: over('.fw-dash__meals .fw-meals'),
      hours: over('.fw-hgrid__body'),
      list: over('.fw-dash__list-body'),
      rows: rows.length,
      rowsInView: rows.filter((r) => r.top >= body.top - 1 && r.bottom <= body.bottom + 1).length,
    };
  });
  expect(inside).toEqual({ rail: 0, meals: 0, hours: 0, list: 0, rows: 8, rowsInView: 8 });
  // The lunch menu is whole, on its own lines beside Buys.
  await expect(page.locator('.fw-dash__meals .fw-meals__menu-text')).toHaveText(
    'Cheese Pizza or Turkey sandwich with Pretzels',
  );
  expect(
    await measure(page.locator('.fw-dash__meals .fw-meals__menu-text'), (el) => ({
      cut: el.scrollWidth > el.clientWidth + 1,
      ellipsis: getComputedStyle(el).whiteSpace === 'nowrap',
    })),
  ).toEqual({ cut: false, ellipsis: false });
});

test('[CAL-04][BRD-09][US-1008][D-74] the calendar’s view is chosen on the board: Month, 7, 5 or 3 days', async ({
  page,
}) => {
  await page.goto('/dev/board');
  await expect(view(page).getByRole('button')).toHaveText(['Month', '7 days', '5 days', '3 days']);
  await expect(view(page).getByRole('button', { name: '5 days' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  for (const [label, span, days] of [
    ['3 days', '3', 3],
    ['7 days', '7', 7],
  ] as const) {
    await view(page).getByRole('button', { name: label }).click();
    await expect(page.locator('.fw-dash')).toHaveAttribute('data-span', span);
    await expect(page.locator('.fw-dash .fw-tgrid__head')).toHaveCount(days);
  }
  await view(page).getByRole('button', { name: 'Month' }).click();
  await expect(page.locator('.fw-dash')).toHaveAttribute('data-span', 'month');
  await expect(page.locator('.fw-dash__cells [data-today]')).toHaveCount(1);
  expect(await fit(page)).toEqual({ wide: 1920, small: [], tiny: [] });
});

test('[BRD-06][BRD-09][D-74] a screen scrolls inside itself, the rail and bar still; untouched, home, the top, and the board’s own view', async ({
  page,
}) => {
  await page.clock.install();
  // At Largest text, where Chores holds more than the screen (it fits at Standard since WP-140).
  await page.goto('/dev/board?text=largest');
  await view(page).getByRole('button', { name: 'Month' }).click();
  await people(page).getByRole('button', { name: 'Chores', exact: true }).click();
  const railBefore = (await boxOf(people(page)))!;
  await screen(page).hover();
  await page.mouse.wheel(0, 800);
  await expect.poll(() => scrolled(page)).toBeGreaterThan(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect((await boxOf(people(page)))!.y).toBe(railBefore.y);
  expect((await boxOf(page.locator('.fw-board__bar')))!.y).toBe(0);
  await page.clock.runFor(91_000);
  await expect(people(page).getByRole('button', { name: 'Home', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(() => scrolled(page)).toBe(0);
  // The month was chosen on the board: back to the board's own five days.
  await expect(page.locator('.fw-dash')).toHaveAttribute('data-span', '5');
});

test('[BRD-09][US-1008][D-74] a goal, a request and an event on the cards open what they are about', async ({
  page,
}) => {
  await page.goto('/dev/board');
  // A child's goal opens their screen.
  await page.getByRole('button', { name: 'Open Leo’s goals' }).first().click();
  await expect(page.getByRole('heading', { name: 'Leo', level: 2 })).toBeVisible();
  // An event coming up opens the calendar on its day.
  await people(page).getByRole('button', { name: 'Home', exact: true }).click();
  await page.locator('.fw-dash__coming .fw-dash__open').first().click();
  await expect(people(page).getByRole('button', { name: 'Calendar', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // A request waiting for a parent opens the child who asked.
  await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const late = page
    .getByRole('dialog', { name: 'Maya’s shop' })
    .getByRole('listitem')
    .filter({ hasText: 'Stay up 30 minutes late' });
  await late.getByRole('button', { name: 'Ask for this: Stay up 30 minutes late' }).click();
  await page.getByRole('button', { name: 'Yes, ask' }).click();
  await people(page).getByRole('button', { name: 'Home', exact: true }).click();
  // [BRD-05-c][D-172] It waits as a count in the top bar, which opens it in a sheet (WP-139).
  await page.getByRole('button', { name: '1 waiting for a parent', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Waiting for a parent' })
    .getByRole('button', { name: 'Open Maya: Asked for Stay up 30 minutes late', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Waiting for a parent' })).toHaveCount(0);
});

// ---- WP-139: the top bar, its lines, what waits, the cards' place, the rail (D-172) ----

test('[BRD-01-a][D-172] the top bar: the date leads; the family’s and the board’s names under it; the clock’s digits 96 px with am or pm smaller', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-10-15T11:00:00-04:00'));
  await page.goto('/dev/board');
  const bar = page.locator('.fw-board__bar');
  await expect(bar.locator('.fw-board__date')).toHaveText('Thu, Oct 15');
  await expect(bar.getByRole('heading', { name: 'Demo family', level: 1 })).toBeVisible();
  await expect(bar.locator('.fw-board__sub')).toHaveText(/^Demo family · Kitchen\s*Live$/);
  // The clock reads as it always did; its digits are large and am or pm smaller.
  await expect(bar.locator('.fw-board__clock')).toHaveText('11:00 am');
  const m = await measure(page, () => {
    const px = (s: string) => parseFloat(getComputedStyle(document.querySelector(s)!).fontSize);
    const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    return {
      date: px('.fw-board__date'),
      sub: px('.fw-board__sub'),
      name: px('.fw-board__title h1'),
      clock: px('.fw-board__clock'),
      ampm: px('.fw-board__clock small'),
      dateOverSub: box('.fw-board__date').bottom <= box('.fw-board__sub').top + 1,
      // Left to right: the title, the bar's line, the weather, the clock.
      order: ['.fw-board__title', '.fw-board__line', '.fw-weather', '.fw-board__clock'].map((s) =>
        Math.round(box(s).left),
      ),
    };
  });
  expect(m).toMatchObject({ date: 56, sub: 28, name: 28, clock: 96, ampm: 40, dateOverSub: true });
  expect(m.order).toEqual([...m.order].sort((a, b) => a - b));
});

test('[BRD-05-b][BRD-05-d][D-172] an empty card is a line in the top bar: one beside the weather, more on a row of their own; no card stays to say it is empty', async ({
  page,
}) => {
  const rowsOf = () =>
    measure(page, () => {
      const box = (el: Element) => el.getBoundingClientRect();
      const title = box(document.querySelector('.fw-board__title')!);
      const lines = [...document.querySelectorAll('.fw-board__lines > *, .fw-board__health > *')]
        .filter((el) => el.getClientRects().length)
        .map(box);
      return {
        beside: lines.filter((l) => l.top < title.bottom && l.left >= title.right).length,
        under: lines.filter((l) => l.top >= title.bottom - 1).length,
        dash: Math.round(box(document.querySelector('.fw-dash')!).top),
        barEnd: Math.round(box(document.querySelector('.fw-board__bar')!).bottom),
      };
    });
  // The demo family: goals and things coming up, nothing waiting. One line, in the bar.
  await page.goto('/dev/board');
  await expect(page.locator('.fw-board__line')).toHaveText(['Nothing waiting for a parent']);
  const one = await rowsOf();
  expect(one).toMatchObject({ beside: 1, under: 0 });
  expect(one.dash).toBeGreaterThanOrEqual(one.barEnd);

  // A new family: each card is a line, in Boards' order, on a row of their own under the bar.
  await page.goto('/dev/board?home=new');
  await expect(page.locator('.fw-board__line')).toHaveText([
    'No goals yet',
    'Nothing waiting for a parent',
    'Nothing coming up in the next three weeks',
  ]);
  const three = await rowsOf();
  expect(three).toMatchObject({ beside: 0, under: 3 });
  expect(three.dash).toBeGreaterThanOrEqual(three.barEnd);
  // No card is left on Home, and nothing there says it is empty; Today's meals takes the width.
  await expect(page.locator('.fw-dash__card')).toHaveCount(0);
  await expect(page.locator('.fw-dash')).not.toContainText('No goals yet');
  const [cal, meals] = await Promise.all(
    ['.fw-dash__cal', '.fw-dash__meals'].map((s) => boxOf(page.locator(s))),
  );
  expect(Math.abs(meals!.x - cal!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(meals!.width - cal!.width)).toBeLessThanOrEqual(1);
  expect(await measure(page, () => document.documentElement.scrollHeight)).toBe(1080);

  // Old data too: two lines, so they take the row under the bar.
  await page.goto('/dev/board?stale=1');
  await expect(page.locator('[data-health="stale"]')).toBeVisible();
  expect(await rowsOf()).toMatchObject({ beside: 0, under: 2 });
});

test('[BRD-05-d][D-172] Goals and Coming up share the place beside Today’s meals, each scrolling inside itself; with no meals today they take the width', async ({
  page,
}) => {
  // A school-day Thursday: what the made-up meals hold depends on the day (the test standard, D-110).
  await page.clock.setFixedTime(new Date('2026-10-15T11:00:00-04:00'));
  await page.goto('/dev/board');
  const boxes = () =>
    Promise.all(
      ['.fw-dash__cal', '.fw-dash__meals', '.fw-dash__cards'].map((s) =>
        page
          .locator(s)
          .count()
          .then((n) => (n ? boxOf(page.locator(s)) : null)),
      ),
    );
  const [cal, meals, cards] = await boxes();
  // Under the calendar: the meals on the left, the cards beside them, to the calendar's edge.
  expect(meals!.y).toBeGreaterThanOrEqual(cal!.y + cal!.height);
  expect(Math.abs(cards!.y - meals!.y)).toBeLessThanOrEqual(1);
  expect(cards!.x).toBeGreaterThanOrEqual(meals!.x + meals!.width);
  expect(Math.abs(cards!.x + cards!.width - (cal!.x + cal!.width))).toBeLessThanOrEqual(1);
  expect(Math.abs(cards!.height - meals!.height)).toBeLessThanOrEqual(1);
  // Each part keeps its name in sight and scrolls inside itself; Coming up is in view whole.
  const parts = await measure(page, () =>
    [...document.querySelectorAll<HTMLElement>('.fw-dash__card')].map((c) => {
      const box = c.getBoundingClientRect();
      const card = c.parentElement!.getBoundingClientRect();
      return {
        card: c.dataset.card,
        inside: box.top >= card.top && box.bottom <= card.bottom + 1,
        scrolls: getComputedStyle(c.querySelector('ul')!).overflowY,
        more: !!c.querySelector('.fw-more'),
      };
    }),
  );
  expect(parts).toEqual([
    { card: 'goals', inside: true, scrolls: 'auto', more: true },
    { card: 'coming', inside: true, scrolls: 'auto', more: false },
  ]);
  const goals = page.locator('.fw-dash__card[data-card="goals"]');
  await measure(goals.getByRole('list').first(), (el) => el.scrollTo({ top: el.scrollHeight }));
  await expect(goals.getByText('Pizza night')).toBeInViewport();
  await expect(goals.getByRole('heading', { name: 'Goals', level: 2 })).toBeInViewport();

  // No meals planned today: the cards take the width under the calendar.
  await page.goto('/dev/board?meals=none');
  await expect(page.locator('.fw-dash__meals')).toHaveCount(0);
  const [cal2, , cards2] = await boxes();
  expect(Math.abs(cards2!.x - cal2!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(cards2!.width - cal2!.width)).toBeLessThanOrEqual(1);
});

for (const theme of ['day', 'evening'] as const) {
  test(`[BRD-05-c][BRD-03-a][D-172] “2 waiting for a parent” opens each thing waiting in a sheet; a tap opens that person; Close and Escape close it, in ${theme}`, async ({
    page,
  }) => {
    await page.goto(`/dev/board?home=waiting&theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const count = page.getByRole('button', { name: '2 waiting for a parent', exact: true });
    await expect(count).toBeVisible();
    // The bar's line and its count keep the board's sizes, closed and open.
    expect(await fit(page)).toEqual({ wide: 1920, small: [], tiny: [] });
    await count.click();
    const sheet = page.getByRole('dialog', { name: 'Waiting for a parent' });
    const rows = sheet.getByRole('list', { name: 'Waiting for a parent' }).getByRole('listitem');
    await expect(rows).toHaveText([
      /Asked for Movie night.*Maya · a parent says yes or no in the app.*30/,
      /Homework: check it’s done.*Maya · a parent checks it in the app/,
    ]);
    expect(await fit(page)).toEqual({ wide: 1920, small: [], tiny: [] });
    const box = (await boxOf(sheet.locator('.fw-bsheet__panel')))!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(1080);
    await contrastOk(page, (axe) => axe.include('.fw-bsheet__panel'));

    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await count.click();
    await sheet.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(sheet).toHaveCount(0);

    await count.click();
    await sheet
      .getByRole('button', { name: 'Open Maya: Homework: check it’s done', exact: true })
      .click();
    await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
    await expect(sheet).toHaveCount(0);
  });
}

test('[BRD-09-b][BRD-03-a][D-172] the rail: with seven people each is a row; Home and the pages stay while the people scroll between them', async ({
  page,
}) => {
  const rail = () =>
    measure(page, () => {
      const box = (el: Element) => el.getBoundingClientRect();
      const ul = document.querySelector('.fw-today__people')!;
      const button = (li: Element) => li.querySelector('button')!;
      return {
        rows: [...ul.querySelectorAll('.fw-today__who .fw-today__person')].map((p) => {
          const face = box(p.querySelector('.fw-avatar')!);
          const name = box(p.querySelector('.fw-today__person-name')!);
          return name.left >= face.right && name.top < face.bottom && name.bottom > face.top;
        }),
        home: Math.round(box(button(ul.querySelector('.fw-today__home')!)).top),
        pages: [...ul.querySelectorAll('.fw-today__page')].map((li) => [
          button(li).textContent!.trim().replace(/\d.*$/, ''),
          Math.round(box(button(li)).bottom),
        ]),
        first: Math.round(box(ul.querySelector('.fw-today__who')!).top),
        scrolls: ul.scrollHeight - ul.clientHeight,
        height: innerHeight,
      };
    });
  // Standard text: seven people as rows, and the whole rail on the screen.
  await page.goto('/dev/board?family=big&groceries=1');
  await expect(people(page).getByRole('button', { name: 'Gran', exact: true })).toBeVisible();
  const standard = await rail();
  expect(standard.rows).toEqual(Array(7).fill(true));
  expect(standard.pages.map(([name]) => name)).toEqual([
    'Chores',
    'Calendar',
    'Meals',
    'Groceries',
  ]);
  expect(standard.scrolls).toBeLessThanOrEqual(0);
  expect(standard.pages.at(-1)![1]).toBeLessThanOrEqual(standard.height);
  expect(await fit(page)).toEqual({ wide: 1920, small: [], tiny: [] });
  // Four people are cards: the face over the name.
  await page.goto('/dev/board?groceries=1');
  expect((await rail()).rows).toEqual(Array(4).fill(false));

  // Largest text: less of the canvas, so seven people don't all fit. They scroll between Home and
  // the pages, which stay where they are.
  await page.goto('/dev/board?family=big&groceries=1&text=largest');
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
  const before = await rail();
  expect(before.scrolls).toBeGreaterThan(0);
  expect(before.pages.at(-1)![1]).toBeLessThanOrEqual(before.height);
  await measure(people(page), (ul) => ul.scrollTo({ top: ul.scrollHeight }));
  const after = await rail();
  // To the px: where a row sticks is a fraction of one at this zoom.
  expect(Math.abs(after.home - before.home)).toBeLessThanOrEqual(1);
  expect(after.pages.map(([name]) => name)).toEqual(before.pages.map(([name]) => name));
  for (const [i, [, bottom]] of after.pages.entries()) {
    expect(Math.abs(Number(bottom) - Number(before.pages[i]![1]))).toBeLessThanOrEqual(1);
  }
  expect(after.first).toBeLessThan(before.first);
  await expect(people(page).getByRole('button', { name: 'Gran', exact: true })).toBeInViewport();
});

test('[NFR-11-n][D-172] a press on the board eases in and lets go at once: nothing is left moving when the finger is up', async ({
  page,
}) => {
  await page.goto('/dev/board');
  const maya = people(page).getByRole('button', { name: 'Maya', exact: true });
  const state = () =>
    measure(maya, (el) => {
      const style = getComputedStyle(el);
      return {
        pressed: el.hasAttribute('data-pressed'),
        scale: style.transform === 'none' ? 1 : new DOMMatrixReadOnly(style.transform).a,
        // Whether a change of its transform would be eased, as it stands now.
        eased: style.transitionProperty.includes('transform') && style.transitionDuration !== '0s',
      };
    });
  const box = (await boxOf(maya))!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const held = await state();
  expect(held).toMatchObject({ pressed: true, eased: true });
  expect(held.scale).toBeCloseTo(0.97, 2);
  await page.mouse.up();
  await expect(maya).not.toHaveAttribute('data-pressed');
  // Let go: its transform is no longer eased, so there is no way back to wait for.
  expect(await state()).toEqual({ pressed: false, scale: 1, eased: false });
  await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
});
