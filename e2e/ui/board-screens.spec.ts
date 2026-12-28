import { floors } from '../support/floors';
import { cutsOn } from './cuts';
import { boxOf, contrastOk, expect, measure, measureAll, type Page, test } from './test';

// [BRD-07][BRD-08][BRD-09][CAL-04][CAL-10][US-503][US-509][US-1006] The board's Calendar, Chores and a
// person's screen on the redesign (WP-140, D-174), on made-up states from empty to crowded
// (app/dev/board/states.ts), as WP-145 taught: a full demo day alone hides what a real one does.
test.use({ viewport: { width: 1920, height: 1080 } });

const rail = (page: Page, name: string) =>
  page
    .getByRole('list', { name: 'Family', exact: true })
    .getByRole('button', { name, exact: true });

/** A screen on one made-up state, on Thursday, Oct 15 at 11 am in the family's zone (or `at`). */
async function open(page: Page, screen: string, query = '', at = '11:00') {
  await page.clock.setFixedTime(new Date(`2026-10-15T${at}:00-04:00`));
  await page.goto(`/dev/board?${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await rail(page, screen).click();
  await expect(rail(page, screen)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => document.fonts.ready);
}
const view = async (page: Page, name: 'Month' | 'Week' | 'Day') => {
  const button = page
    .getByRole('group', { name: 'Calendar view' })
    .getByRole('button', { name, exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('section.fw-bcal')).toHaveAttribute('aria-busy', 'false');
};
const column = (page: Page, name: string) =>
  page
    .getByRole('region', { name: 'Everyone today' })
    .locator('section.fw-today__col', { has: page.getByRole('heading', { name, level: 2 }) });

const EVERYTHING = 'groceries=1&penalties=payback&home=waiting&goals=many&chores=long';
const STATES: Record<string, [screen: string, query: string][]> = {
  Chores: [
    ['Chores', 'groceries=1'],
    ['Chores', 'people=1'],
    ['Chores', 'day=quiet&penalties=1'],
    ['Chores', 'chores=long&goals=many'],
    ['Chores', 'chores=none&goals=none'],
    ['Chores', 'family=big&people=5&goals=none'],
    ['Chores', 'family=big&people=6'],
    ['Chores', 'family=big&chores=long&goals=many'],
    // An every-child goal, the tallest there is.
    ['Chores', 'perfect=missed'],
  ],
  'a child’s screen': [
    ['Maya', 'groceries=1'],
    ['Leo', 'lunches=1'],
    ['Maya', 'penalties=1'],
    ['Maya', 'home=waiting'],
    ['Maya', EVERYTHING],
    ['Maya', 'goals=none&shop=none&chores=none'],
    ['Maya', 'meals=none'],
    ['Maya', 'perfect=missed'],
    ['Maya', 'steps=weighted'],
    ['Maya', 'repeating=missed'],
    ['Alex', 'groceries=1'],
  ],
};

for (const [name, states] of Object.entries(STATES)) {
  for (const text of ['standard', 'smaller'] as const) {
    test(`[BRD-09-h][BRD-09-i][BRD-03-b][D-174] ${name}, ${text} text: nothing cut, no goal in part, no scroll; 56 px and 28 px kept`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      for (const [screen, query] of states) {
        await open(page, screen, `${query}&text=${text}`);
        expect(await cutsOn(page), `${screen} ?${query}`).toEqual([]);
        if (text === 'standard') {
          const report = await measure(page, floors, {
            buttons: '.fw-today__screen',
            text: '.fw-today__screen',
          });
          expect(report, `${screen} ?${query}`).toEqual({ wide: 1920, small: [], tiny: [] });
        }
      }
    });
  }
}

for (const text of ['standard', 'smaller'] as const) {
  test(`[BRD-09-h][CAL-04-d][D-174] the Calendar, ${text} text: no title cut or ended in “…” in the week, the day or the month, from an empty week to a full one`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    for (const query of ['', 'cal=none', 'cal=long', 'day=packed', 'busy=1&allday=1']) {
      await open(page, 'Calendar', `${query}&text=${text}`);
      for (const v of ['Week', 'Day', 'Month'] as const) {
        await view(page, v);
        expect(await cutsOn(page), `${v} ?${query}`).toEqual([]);
      }
    }
  });
}

test('[CAL-04-d][D-174] in the week a block starts at its hour, overlapping ones are side by side and their day is wider, and an hour grows for a title that needs it', async ({
  page,
}) => {
  await open(page, 'Calendar', 'cal=long');
  const week = await measure(page, () => {
    const slots = [...document.querySelectorAll('.fw-tgrid__slot')].map((s) =>
      s.getBoundingClientRect(),
    );
    const blocks = [...document.querySelectorAll<HTMLElement>('.fw-tgrid__event')].map((b) => ({
      title: b.querySelector('.fw-tgrid__title')!.textContent!,
      from: Number(b.dataset.from),
      box: b.getBoundingClientRect().toJSON() as DOMRect,
    }));
    const days = [...document.querySelectorAll('.fw-tgrid__col')].map(
      (d) => d.getBoundingClientRect().width,
    );
    return { slots: slots.map((s) => ({ top: s.top, height: s.height })), blocks, days };
  });
  // The hours run from the early flight's, 6 am.
  for (const b of week.blocks) {
    const slot = week.slots[Math.floor(b.from) - 6]!;
    expect(b.box.top, b.title).toBeCloseTo(slot.top + (b.from % 1) * slot.height, -0.5);
  }
  const at = (title: string) => week.blocks.find((b) => b.title === title)!.box;
  const [soccer, ortho] = [at('Soccer practice'), at('Orthodontist')];
  expect(ortho.left).toBeGreaterThanOrEqual(soccer.right - 1);
  expect(ortho.top).toBeLessThan(soccer.bottom);
  // Thursday (events side by side) is wider than Monday (one event).
  expect(week.days[4]!).toBeGreaterThan(week.days[1]! * 1.5);
  const tall = week.slots.map((s) => s.height);
  expect(Math.max(...tall)).toBeGreaterThan(Math.min(...tall) * 1.2);
});

test('[CAL-04-d][D-174] a day on its own says each event’s time, place and whose it is on its line', async ({
  page,
}) => {
  await open(page, 'Calendar', 'cal=long');
  await view(page, 'Day');
  const soccer = page.locator('.fw-tgrid__event', { hasText: 'Soccer practice' });
  await expect(soccer).toContainText('4:00 – 5:30');
  await expect(soccer).toContainText('Field 3, Riverside Park');
  await expect(soccer.locator('.fw-avatar')).toHaveCount(2);
});

test('[CAL-04-e][D-174] now’s time touches no hour’s name, through the day', async ({ page }) => {
  test.setTimeout(90_000);
  // Every fifth minute of an hour, and through the day, in a week with even hours and one without.
  const times = [
    ...Array.from({ length: 12 }, (_, i) => `10:${String(i * 5).padStart(2, '0')}`),
    '07:20',
    '12:07',
    '13:31',
    '16:46',
    '18:12',
  ];
  for (const query of ['', 'cal=long']) {
    for (const at of times) {
      await open(page, 'Calendar', query, at);
      const near = await measure(page, () => {
        const now = document.querySelector('.fw-tgrid__now-tag')!.getBoundingClientRect();
        return [...document.querySelectorAll('.fw-tgrid__hour')]
          .filter((h) => h.textContent)
          .filter((h) => {
            const range = document.createRange();
            range.selectNodeContents(h);
            const name = range.getBoundingClientRect();
            return name.top < now.bottom && name.bottom > now.top;
          })
          .map((h) => h.textContent);
      });
      expect(near, `${at} ?${query}`).toEqual([]);
    }
  }
});

test('[CAL-04-f][D-174] a month of five or six weeks is whole on the screen under its weekdays’ names; a day shows whole titles and counts the rest', async ({
  page,
}) => {
  await open(page, 'Calendar', 'cal=long');
  await view(page, 'Month');
  await expect(page.locator('.fw-bcal__weekdays li')).toHaveText([
    'Sun',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ]);
  const cells = page.locator('.fw-bcal__cell');
  await expect(cells).toHaveCount(35);
  // What shows and what is counted is what the day holds.
  for (const day of ['Thu, Oct 15', 'Fri, Oct 16', 'Sun, Oct 11']) {
    const cell = page.getByRole('button', { name: new RegExp(`^${day}: `) });
    const holds = Number((await cell.getAttribute('aria-label'))!.match(/: (\d+) event/)![1]);
    const shows = await cell.locator('.fw-bcal__chip:visible').count();
    const more = await cell.locator('.fw-bcal__more').allTextContents();
    expect(shows + Number(more[0]?.match(/\d+/)?.[0] ?? 0), day).toBe(holds);
  }
  // August 2026 takes six weeks from Sunday.
  await page.getByRole('button', { name: 'Previous month' }).click();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(cells).toHaveCount(42);
  const foot = await measureAll(cells, (all) => {
    const box = document.querySelector('.fw-bcal')!.getBoundingClientRect();
    return Math.max(...all.map((c) => c.getBoundingClientRect().bottom)) - box.bottom;
  });
  expect(foot).toBeLessThanOrEqual(0);
  expect(await cutsOn(page)).toEqual([]);
});

test('[CAL-10-a][US-509][D-174] an event’s details open in the board’s sheet, from the Calendar and from Home; Close and Escape close it', async ({
  page,
}) => {
  await open(page, 'Calendar', 'cal=long');
  await page.getByRole('button', { name: /^Parent-teacher conference/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Parent-teacher conference with Ms. Alvarez' });
  await expect(sheet.locator('dt')).toHaveText(['When', 'Where', 'Calendar', 'Whose']);
  await expect(sheet.locator('dd').nth(1)).toHaveText('Room 12');
  await expect(sheet.getByRole('button', { name: 'Close' })).toBeFocused();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
  await open(page, 'Home');
  await page.getByRole('button', { name: /^Team meeting/ }).click();
  const home = page.getByRole('dialog', { name: 'Team meeting' });
  await expect(home.locator('dt')).toHaveText(['When', 'Calendar', 'Whose']);
  await page.keyboard.press('Escape');
  await expect(home).toHaveCount(0);
});

test('[BRD-07-e][D-174] a to-do overdue from three days is one row on Chores and on their own screen; its days open, each checked off and undone on its own', async ({
  page,
}) => {
  await open(page, 'Chores', 'day=quiet');
  const row = () => page.locator('li.fw-today__tile', { hasText: 'Empty the dishwasher' });
  await expect(row()).toHaveCount(1);
  await expect(row()).toContainText('3 overdue');
  await rail(page, 'Maya').click();
  await expect(row()).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Choose which day: Empty the dishwasher, 3 overdue' })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Empty the dishwasher' });
  await expect(sheet.getByRole('heading', { level: 4 })).toHaveText([
    'Sat, Oct 10',
    'Mon, Oct 12',
    'Wed, Oct 14',
  ]);
  await sheet
    .getByRole('button', { name: 'Check off Empty the dishwasher, Mon, Oct 12', exact: true })
    .click();
  await expect(sheet.getByRole('button', { name: /^Check off/ })).toHaveCount(2);
  await expect(page.locator('.fw-today__me li', { hasText: '2 overdue' })).toHaveCount(1);
  await sheet.getByRole('button', { name: /^Undo Empty the dishwasher, Mon, Oct 12/ }).click();
  await sheet.getByRole('button', { name: /^Tap again to undo/ }).click();
  await expect(sheet.getByRole('button', { name: /^Check off/ })).toHaveCount(3);
});

test('[BRD-07-f][D-174] in a list that doesn’t fit, what is done goes last, under Done; one just checked off keeps its place; a list that fits keeps the day’s order', async ({
  page,
}) => {
  await open(page, 'Chores', 'chores=long&goals=many');
  const maya = column(page, 'Maya');
  await expect(maya.getByRole('heading', { level: 3 }).last()).toHaveText('Done');
  await expect(maya.locator('li.fw-today__tile').last()).toContainText('Pack the school bag');
  await expect(maya.locator('li.fw-today__tile').first()).toContainText('Return library books');
  await maya.getByRole('button', { name: 'Check off Return library books', exact: true }).click();
  await expect(maya.locator('li.fw-today__tile').first()).toContainText('Return library books');
  await expect(
    maya.getByRole('button', { name: 'Undo Return library books', exact: true }),
  ).toBeVisible();
  // Leo's ordinary day fits: Brush teeth, done, stays in the morning.
  await open(page, 'Chores', 'groceries=1');
  const leo = column(page, 'Leo');
  await expect(leo.getByRole('heading', { level: 3 })).toHaveText([
    'Morning',
    'Evening',
    'Anytime',
  ]);
});

test('[BRD-07-g][D-174] one to seven people are all on the screen, their first rows in line, the family’s goals under them or beside the last', async ({
  page,
}) => {
  for (const [people, query] of [
    [1, 'people=1'],
    [3, 'people=3'],
    [4, ''],
    [7, 'family=big&chores=long'],
  ] as const) {
    await open(page, 'Chores', query);
    const columns = page.locator('.fw-today__col');
    await expect(columns).toHaveCount(people);
    const lines = await measureAll(columns, (all) =>
      all.map((c) => {
        const box = c.getBoundingClientRect();
        const first = c.querySelector('.fw-daylist')!.getBoundingClientRect();
        return { top: Math.round(box.top), bottom: box.bottom, first: Math.round(first.top) };
      }),
    );
    for (const l of lines) {
      expect(l.bottom, `${people} people`).toBeLessThanOrEqual(1080);
      // Beside each other, at the same height, points or not.
      const beside = lines.filter((o) => o.top === l.top);
      expect(new Set(beside.map((o) => o.first)).size, `${people} people`).toBe(1);
    }
    const goals = (await boxOf(page.getByRole('region', { name: 'Family goals' })))!;
    expect(goals.y + goals.height, `${people} people`).toBeLessThanOrEqual(1080);
  }
});

test('[BRD-07-h][D-174] the whole row checks it off, its middle too when it has a description; More info is a button beside the circle', async ({
  page,
}) => {
  await open(page, 'Chores');
  const row = column(page, 'Maya').locator('li.fw-today__tile', { hasText: 'Homework' });
  const [all, info] = [
    (await boxOf(row))!,
    (await boxOf(row.getByRole('button', { name: 'More info about Homework' })))!,
  ];
  expect(info.x).toBeGreaterThan(all.x + all.width / 2);
  expect(Math.abs(info.y + info.height / 2 - (all.y + all.height / 2))).toBeLessThan(2);
  await row.getByRole('button', { name: 'More info about Homework' }).click();
  const sheet = page.getByRole('dialog', { name: 'Homework' });
  await expect(sheet).toContainText('Reading log and spelling words, then show a grown-up.');
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(sheet).toHaveCount(0);
  await page.mouse.click(all.x + all.width / 2, all.y + all.height / 2);
  await expect(row).toHaveAttribute('data-state', 'waiting');
});

test('[BRD-09-i][D-174] “N more” brings a list’s and the goals’ next rows into view, whole each time, by mouse', async ({
  page,
}) => {
  await open(page, 'Maya', EVERYTHING);
  const goals = page.getByRole('region', { name: 'Goals' });
  await expect(goals.locator('.fw-today__goal').first()).toBeInViewport();
  for (let n = 0; n < 6; n++) {
    const more = goals.locator('.fw-more');
    const words = await more.textContent();
    if (words?.includes('Back')) break;
    await more.click();
    expect(await cutsOn(page), `goals, page ${n + 2}`).toEqual([]);
  }
  await expect(goals.locator('.fw-more')).toContainText('Back to top');
  await page.getByRole('button', { name: /of Maya’s day$/ }).click();
  expect(await cutsOn(page)).toEqual([]);
});

test('[BRD-09-i][D-174] a child’s goals leave no blank a goal would fill: today’s meals give way to the next one', async ({
  page,
}) => {
  await open(page, 'Maya', 'steps=weighted');
  const goals = page.getByRole('region', { name: 'Goals' });
  const blank = () =>
    measure(goals, (el) => {
      const ends = [...el.querySelectorAll('.fw-today__goal')]
        .map((g) => g.getBoundingClientRect().bottom)
        .filter((y) => y <= el.getBoundingClientRect().bottom + 2);
      return el.getBoundingClientRect().bottom - Math.max(...ends);
    });
  expect(await blank()).toBeLessThan(120);
  // An ordinary day: today's meals are whole, and the goals say what is left.
  await open(page, 'Maya', '');
  await expect(goals.locator('.fw-more')).toHaveText('1 more');
  await expect(page.locator('.fw-dash__meals .fw-more')).toHaveCount(0);
  // With room for both, neither gives way.
  await open(page, 'Leo', '');
  await expect(page.locator('.fw-today__side .fw-more')).toHaveCount(0);
});

test('[BRD-09-j][D-174] under a child’s points no list is short of a row that would fit, and what they asked for always shows', async ({
  page,
}) => {
  for (const query of ['', 'penalties=1', 'home=waiting', EVERYTHING]) {
    await open(page, 'Maya', query);
    const left = await measure(page, () => {
      const col = document.querySelector<HTMLElement>('.fw-me__col')!;
      const last = col.lastElementChild!.getBoundingClientRect();
      const short = [...col.querySelectorAll<HTMLElement>('.fw-dash__scroll')].flatMap((ul) => {
        const box = ul.getBoundingClientRect();
        const next = [...ul.children].find(
          (li) =>
            !li.classList.contains('fw-more__room') &&
            li.getBoundingClientRect().top >= box.bottom - 2,
        );
        return next ? [next.getBoundingClientRect().height] : [];
      });
      return { room: col.getBoundingClientRect().bottom - last.bottom, short };
    });
    expect(left.room, query).toBeGreaterThanOrEqual(-1);
    for (const row of left.short) expect(row, query).toBeGreaterThan(left.room - 2);
    // Rows a few px short of fitting, as in the approved frames: the gap between the cards gives them.
    if (query === 'penalties=1')
      await expect(
        page.getByRole('region', { name: 'Points' }).locator('.fw-more').first(),
      ).toHaveText('2 more');
    if (query === 'home=waiting')
      await expect(page.getByRole('region', { name: 'Asked for' }).locator('.fw-more')).toHaveText(
        '1 more',
      );
    await expect(
      page.getByRole('region', { name: 'Asked for' }).getByRole('listitem').first(),
    ).toBeInViewport();
  }
});

test('[BRD-09-k][D-174] the screens have Home’s type and surfaces: the text font, headings in Nunito 800, solid cards with no edge and no blur', async ({
  page,
}) => {
  for (const screen of ['Calendar', 'Chores', 'Maya']) {
    await open(page, screen);
    const look = await measure(page, () => {
      const root = document.querySelector('.fw-today__screen')!;
      const cards = [
        ...root.querySelectorAll(
          '.fw-bcal, .fw-today__col, .fw-today__family-goals, .fw-me__day, .fw-me__card',
        ),
      ].map((c) => getComputedStyle(c));
      const heads = [...root.querySelectorAll('h2, .fw-dash__card-head h3')].map((h) =>
        getComputedStyle(h),
      );
      const words = [...root.querySelectorAll('.fw-dash__title, .fw-tgrid__title')].map((w) =>
        getComputedStyle(w),
      );
      return {
        cards: cards.length > 0,
        edges: cards.filter((c) => parseFloat(c.borderTopWidth) > 0).length,
        round: [...new Set(cards.map((c) => c.borderRadius))],
        blur: [...root.querySelectorAll('*')].filter(
          (e) => getComputedStyle(e).backdropFilter !== 'none',
        ).length,
        heads: heads.every((h) => /Nunito/.test(h.fontFamily) && h.fontWeight === '800'),
        words: words.length > 0 && words.every((w) => /Inter/.test(w.fontFamily)),
      };
    });
    expect(look, screen).toEqual({
      cards: true,
      edges: 0,
      round: ['28px'],
      blur: 0,
      heads: true,
      words: true,
    });
  }
});

test('[BRD-08-c][D-174] at Larger and Largest the screens scroll, two columns, nothing sideways; the month stays whole and the week shows now', async ({
  page,
}) => {
  test.setTimeout(60_000);
  for (const text of ['larger', 'largest']) {
    for (const [screen, items] of [
      ['Chores', '.fw-today__col'],
      ['Maya', '.fw-me__day, .fw-me__card'],
    ] as const) {
      await open(page, screen, `text=${text}`);
      expect(await cutsOn(page, true), `${screen}, ${text}`).toEqual([]);
      const lefts = await measureAll(
        page.locator(items),
        (all) => [...new Set(all.map((c) => Math.round(c.getBoundingClientRect().left)))].length,
      );
      expect(lefts, `${screen}, ${text}`).toBe(2);
      await expect(page.locator('.fw-more')).toHaveCount(0);
    }
    await open(page, 'Calendar', `text=${text}&cal=long`);
    await expect(page.locator('.fw-tgrid__now-tag')).toBeInViewport();
    await view(page, 'Month');
    expect(await cutsOn(page), `the month, ${text}`).toEqual([]);
  }
});

for (const theme of ['day', 'evening'] as const) {
  test(`[NFR-11-o][BRD-03-b][D-174] the screens and what they open in ${theme}: AA contrast, 56 px and 28 px, whole rows in a sheet`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const q = `theme=${theme}`;
    for (const [screen, query] of [
      ['Chores', 'chores=long&goals=many'],
      ['Maya', EVERYTHING],
      ['Calendar', 'cal=long'],
    ] as const) {
      await open(page, screen, `${query}&${q}`);
      await contrastOk(page);
    }
    await view(page, 'Month');
    await contrastOk(page);
    const sheets: [string, string, () => Promise<void>][] = [
      ['Maya', 'shop=many', () => page.getByRole('button', { name: 'Shop', exact: true }).click()],
      ['Maya', 'shop=many', () => page.getByRole('button', { name: 'Change' }).click()],
      ['Maya', '', () => page.getByRole('button', { name: 'More info about Homework' }).click()],
      [
        'Chores',
        '',
        () => page.getByRole('button', { name: 'Check off Feed the dog' }).first().click(),
      ],
      [
        'Chores',
        'day=quiet',
        () =>
          page
            .getByRole('button', { name: /^Choose which/ })
            .first()
            .click(),
      ],
    ];
    for (const [n, [screen, query, act]] of sheets.entries()) {
      await open(page, screen, `${query}&${q}`);
      await act();
      await expect(page.getByRole('dialog')).toBeVisible();
      const report = await measure(page, floors, { buttons: 'dialog[open]', text: 'dialog[open]' });
      expect(report, `sheet ${n + 1}`).toEqual({ wide: 1920, small: [], tiny: [] });
      expect(await cutsOn(page), `sheet ${n + 1}`).toEqual([]);
      await contrastOk(page);
    }
  });
}
