import { boxOf, expect, measure, type Page, test } from './test';

// [BRD-09][BRD-07][BRD-05][CAL-04][US-1008] The board's Home on days shaped like a real family's
// (WP-145, D-173). The demo day is always full, which hid what an ordinary day did to the layout: half
// a calendar left blank over cards cut through a line, a sideways scrollbar, the same chore on row
// after row. Each made-up day is /dev/board?day=… (withDay in app/dev/board/fixture.ts).
test.use({ viewport: { width: 1920, height: 1080 } });

const SHAPES = {
  quiet: 'day=quiet',
  'quiet, with meals': 'day=quiet&meals=1',
  packed: 'day=packed&meals=1',
  'packed, seven days': 'day=packed&meals=1&span=7',
  'no goals': 'day=nogoals',
  'nothing coming up': 'day=nocoming',
  'the demo day': 'groceries=1',
  'a crowded moment': 'groceries=full&penalties=1&allday=1&stale=1&jobs=1&home=waiting',
} as const;

/** Home on one made-up day, on Thursday, Oct 15 at 11 am in the family's zone. */
async function open(page: Page, query: string) {
  await page.clock.setFixedTime(new Date('2026-10-15T11:00:00-04:00'));
  await page.goto(`/dev/board?${query}`);
  // [D-110] The server draws the page for the real day; the made-up one is there once React has it.
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  await expect(page.locator('.fw-dash__cal .fw-tgrid__head').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * What Home cuts: lines of text with a part of them out of sight (`sliced`), and parts that could
 * scroll sideways (`sideways`), which draw a bar on the kiosk (a headless browser draws none). A line
 * is judged against everything that clips it: a scrolling part's box and its own clip.
 */
const cuts = (page: Page) =>
  measure(page, () => {
    const root = document.querySelector<HTMLElement>('.fw-dash')!;
    // What of an element shows, top to bottom: its box less its clip. Where now's time stands beside
    // the hours, its column (left of `x`) shows from `head` to `tab`, the hours from their top to `cut`.
    const clips = (el: Element) => {
      const s = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      // The clip is in the board's own px, the box in the screen's (--fw-zoom).
      const zoom = box.height / ((el as HTMLElement).offsetHeight || box.height);
      const px = [...s.clipPath.matchAll(/([\d.]+)px/g)].map((m) => Number(m[1]) * zoom);
      if (s.clipPath.startsWith('polygon')) {
        const points = s.clipPath
          .split(',')
          .map((p) => parseFloat(p.trim().split(' ').at(-1)!) * zoom);
        const [, , cut, , tab, , head] = points as number[];
        return {
          top: box.top,
          bottom: box.top + cut!,
          aside: { right: box.left + px[0]!, top: box.top + head!, bottom: box.top + tab! },
        };
      }
      if (s.overflowY === 'visible' && s.clipPath === 'none') return null;
      const bottom = box.bottom - (s.clipPath.startsWith('inset') ? (px.at(-1) ?? 0) : 0);
      return { top: box.top, bottom, aside: { right: -1, top: box.top, bottom } };
    };
    const sliced: string[] = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const words = n.textContent!.trim();
      if (!words || n.parentElement!.closest('.fw-visually-hidden, dialog')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      let top = 0;
      let bottom = innerHeight;
      for (let el = n.parentElement; el && el !== root; el = el.parentElement) {
        const c = clips(el);
        if (!c) continue;
        const show = range.getBoundingClientRect().right <= c.aside.right + 1 ? c.aside : c;
        [top, bottom] = [Math.max(top, show.top), Math.min(bottom, show.bottom)];
      }
      for (const line of range.getClientRects()) {
        const seen = Math.min(line.bottom, bottom) - Math.max(line.top, top);
        // The box of a line is a few px taller than its letters.
        if (seen > 5 && seen < line.height - 5) sliced.push(words);
      }
    }
    // An event's block is whole or out of sight, never a sliver under another.
    for (const block of root.querySelectorAll('.fw-hgrid__body .fw-tgrid__event')) {
      const c = clips(block.closest('.fw-hgrid__body')!)!;
      const box = block.getBoundingClientRect();
      const seen = Math.min(box.bottom, c.bottom) - Math.max(box.top, c.top);
      if (seen > 1.5 && seen < box.height - 1.5) sliced.push(`the block of ${block.textContent}`);
    }
    const sideways = [root, ...root.querySelectorAll<HTMLElement>('*')]
      .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowX))
      .filter((el) => el.scrollWidth > el.clientWidth)
      .map((el) => el.className);
    return { sliced, sideways };
  });

for (const [name, query] of Object.entries(SHAPES)) {
  for (const text of ['standard', 'smaller'] as const) {
    test(`[BRD-09-c][D-173] ${name}, ${text} text: no line is cut through and nothing scrolls sideways`, async ({
      page,
    }) => {
      await open(page, `${query}&text=${text}`);
      await expect(page.locator('html')).toHaveAttribute('data-text-size', text);
      expect(await cuts(page)).toEqual({ sliced: [], sideways: [] });
      expect(await measure(page, () => document.documentElement.scrollHeight)).toBe(1080);
    });
  }

  test(`[BRD-09-d][D-173] ${name}: the calendar leaves no blank room while a card under it is short of any`, async ({
    page,
  }) => {
    await open(page, query);
    const m = await measure(page, () => {
      const cal = document.querySelector('.fw-dash__cal')!.getBoundingClientRect();
      const held = [
        ...document.querySelectorAll('.fw-dash__cal :is(.fw-tgrid__event, .fw-hgrid__hour)'),
      ].map((e) => e.getBoundingClientRect().bottom);
      // Rows of Goals or Coming up that end below what their part shows.
      const short = [...document.querySelectorAll('.fw-dash__card')].some((card) => {
        const foot = document.querySelector('.fw-dash__cards')!.getBoundingClientRect().bottom;
        const rows = card.querySelectorAll('.fw-today__goal, .fw-dash__coming');
        return [...rows].some((r) => r.getBoundingClientRect().bottom > foot + 1);
      });
      return { short, blank: Math.round(cal.bottom - Math.max(...held)) };
    });
    // The card's own room at its foot is 20 px; an hour's row can hold a little more than its event.
    if (m.short) expect(m.blank).toBeLessThanOrEqual(48);
  });
}

test('[BRD-09-e][D-173] “N more” brings a part’s next rows into view, by mouse, whole rows each time, and goes back from the last', async ({
  page,
}) => {
  // Eight goals, some taller than their part, are about 25 presses: 5.4 s measured, so 60 s leaves room for a slow runner.
  test.setTimeout(60_000);
  await open(page, SHAPES.packed);
  const goals = page.locator('.fw-dash__card[data-card="goals"]');
  await expect(goals.getByRole('button', { name: 'Show 7 more of Goals' })).toHaveText('7 more');
  await expect(goals.getByText('Bike ride', { exact: true })).toBeInViewport();
  // Part by part: the goals, what is coming up, the list and the calendar's hours.
  for (const [what, part] of [
    ['Goals', '.fw-dash__card[data-card="goals"] ul.fw-dash__scroll'],
    ['Coming up', '.fw-dash__card[data-card="coming"] ul.fw-dash__scroll'],
    ['Today’s list', '.fw-dash__list-body'],
    ['the calendar', '.fw-hgrid__body'],
  ] as const) {
    const more = page.getByRole('button', { name: new RegExp(`(more|rest|first) of ${what}$`) });
    const at = () => page.locator(part).evaluate((el) => el.scrollTop);
    const back = page.getByRole('button', { name: `Back to the first of ${what}` });
    const first = await more.getAttribute('aria-label');
    // Each press shows more, so the last row comes within a bounded number of them.
    for (let n = 0; n < 40 && !(await back.isVisible()); n++) {
      const was = await at();
      await more.click();
      await expect.poll(at, { message: `${what}, press ${n + 1}` }).toBeGreaterThan(was);
      await expect.poll(async () => (await cuts(page)).sliced, { message: what }).toEqual([]);
    }
    await back.click();
    await expect(more).toHaveAttribute('aria-label', /^Show \d+ more/);
    if (what !== 'the calendar') await expect(more).toHaveAttribute('aria-label', first!);
  }
  // A quiet day has nothing out of sight, so no such button anywhere.
  await open(page, SHAPES.quiet);
  await expect(page.locator('.fw-more')).toHaveCount(0);
});

test('[BRD-09-c][D-173] scrolled by a finger or a wheel, a part comes to rest on whole rows', async ({
  page,
}) => {
  await open(page, SHAPES.packed);
  await page.locator('.fw-dash__list-body').hover();
  await page.mouse.wheel(0, 137);
  await expect
    .poll(() => page.locator('.fw-dash__list-body').evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  await expect.poll(async () => (await cuts(page)).sliced).toEqual([]);
});

test('[BRD-05-e][D-173] with no meals planned Goals and Coming up are side by side; one of them alone takes the width', async ({
  page,
}) => {
  await open(page, SHAPES.quiet);
  const card = (id: string) => page.locator(`.fw-dash__card[data-card="${id}"]`);
  const [cal, goals, coming] = await Promise.all([
    boxOf(page.locator('.fw-dash__cal')),
    boxOf(card('goals')),
    boxOf(card('coming')),
  ]);
  expect(Math.abs(goals!.y - coming!.y)).toBeLessThanOrEqual(1);
  expect(coming!.x).toBeGreaterThanOrEqual(goals!.x + goals!.width);
  expect(coming!.width).toBeGreaterThan(cal!.width * 0.4);
  // All five things coming up are in view.
  await expect(card('coming').locator('.fw-dash__coming')).toHaveCount(5);
  for (const row of await card('coming').locator('.fw-dash__coming').all()) {
    await expect(row).toBeInViewport({ ratio: 1 });
  }
  for (const [day, id] of [
    ['nogoals', 'coming'],
    ['nocoming', 'goals'],
  ] as const) {
    await open(page, `day=${day}`);
    await expect(page.locator('.fw-dash__card')).toHaveCount(1);
    expect((await boxOf(card(id)))!.width).toBeGreaterThan(cal!.width * 0.9);
  }
});

test('[BRD-09-d][D-173] with room to spare Today’s meals and the card beside it end together; a crowded calendar shows every event that fits', async ({
  page,
}) => {
  for (const query of ['span=3', 'text=smaller', 'day=quiet&meals=1']) {
    await open(page, query);
    const [meals, cards] = await Promise.all([
      boxOf(page.locator('.fw-dash__meals')),
      boxOf(page.locator('.fw-dash__cards')),
    ]);
    expect(Math.abs(meals!.y + meals!.height - (cards!.y + cards!.height)), query).toBeLessThan(1);
    // (A goal has 8 px of its own under its words.) Height that no further goal would fit is the calendar's, not a gap under the last one.
    const gap = await measure(page.locator('.fw-dash__card[data-card="goals"] ul'), (ul) => {
      const feet = [...ul.querySelectorAll('.fw-today__goal')].map((g) =>
        g.getBoundingClientRect(),
      );
      const foot = ul.getBoundingClientRect().bottom;
      return foot - Math.max(...feet.map((g) => g.bottom - 8).filter((y) => y <= foot + 1));
    });
    expect(gap, query).toBeLessThan(12);
  }
  // Two events at 2 pm where only the first fits: it shows, and the button leads to the other.
  await open(page, SHAPES['a crowded moment']);
  const event = (t: string) => page.locator('.fw-dash .fw-tgrid__event', { hasText: t });
  const inView = (t: string) =>
    measure(event(t), (el) => {
      const body = el.closest<HTMLElement>('.fw-hgrid__body')!;
      // The hours' foot is the third point of their clip (see `cuts`).
      const part = body.getBoundingClientRect();
      const third = body.style.clipPath.split(',')[2];
      const foot = third ? part.top + parseFloat(third.trim().split(' ')[1]!) : part.bottom;
      const box = el.getBoundingClientRect();
      return box.top >= part.top - 1 && box.bottom <= foot + 1;
    });
  await expect(page.locator('.fw-hgrid .fw-tgrid__now-tag')).toBeInViewport();
  expect(await inView('Dentist'), 'it opens at the hour before now').toBe(true);
  expect(await inView('Team meeting')).toBe(true);
  expect(await inView('Orthodontist')).toBe(false);
  await page.getByRole('button', { name: / of the calendar$/ }).click();
  await expect.poll(() => inView('Orthodontist')).toBe(true);
});

test('[BRD-09-f][D-173] a school menu’s arrow is at the card’s edge, with the card wide or beside another', async ({
  page,
}) => {
  for (const query of ['home=new', 'groceries=1']) {
    await open(page, query);
    const card = (await boxOf(page.locator('.fw-dash__meals')))!;
    const arrow = (await boxOf(page.locator('.fw-dash__meals .fw-meals__menu > svg')))!;
    // The card's own 24 px of room, and no more than a few beside it.
    expect(card.x + card.width - (arrow.x + arrow.width), query).toBeLessThan(32);
  }
});

test('[CAL-04-c][D-173] every all-day event shows while there is room; with a full week, two rows and “+N” on the day', async ({
  page,
}) => {
  await open(page, SHAPES.quiet);
  const today = page.locator('.fw-dash .fw-tgrid__head[data-today]');
  await expect(page.locator('.fw-dash .fw-tgrid__bar')).toHaveText([
    'Autumn break',
    'Cousins stay over',
    'Wear a green shirt',
    'Garden bins out',
  ]);
  await expect(page.locator('.fw-dash .fw-tgrid__more')).toHaveCount(0);
  await open(page, SHAPES.packed);
  await expect(today.locator('.fw-tgrid__more')).toHaveText('+2');
  await expect(page.locator('.fw-dash .fw-tgrid__bar')).toHaveCount(4);
});

test('[BRD-07-c][D-173] the same to-do overdue from three days is one row that says so; its face opens the days, each checked off and undone on its own', async ({
  page,
}) => {
  await open(page, SHAPES.quiet);
  const list = page.locator('.fw-dash__list');
  const overdue = list.getByRole('list', { name: 'Overdue' }).locator('li[data-row]');
  await expect(overdue).toHaveCount(3);
  const dishes = overdue.filter({ hasText: 'Empty the dishwasher' });
  await expect(dishes).toContainText('3 overdue');
  await dishes
    .getByRole('button', { name: 'Choose which day: Empty the dishwasher for Maya, 3 overdue' })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Empty the dishwasher' });
  const days = sheet
    .getByRole('list', { name: 'Days: Empty the dishwasher' })
    .locator(':scope > li');
  await expect(days).toHaveText([/^Sat, Oct 10/, /^Mon, Oct 12/, /^Wed, Oct 14/]);
  // The middle day: that one, no other, and its own points.
  const monday = days.nth(1).getByRole('button');
  await monday.click();
  const posts = () =>
    page.evaluate(() =>
      (
        (
          window as unknown as {
            __fwPosts?: { occurrence_id: string; event_type: string }[][];
          }
        ).__fwPosts ?? []
      )
        .flat()
        .map((e) => [e.occurrence_id, e.event_type]),
    );
  await expect.poll(posts).toEqual([['dishes-3', 'complete']]);
  await expect(page.locator('[data-pill-balance="47"]')).toHaveCount(1);
  await expect(dishes).toContainText('2 overdue');
  await expect(days).toHaveCount(3);
  // Undone the way any check-off is: a tap, then a tap again.
  await monday.click();
  await expect(monday).toHaveAccessibleName(/^Tap again to undo/);
  await monday.click();
  await expect(monday).toHaveAccessibleName(/^Check off/);
  await expect(dishes).toContainText('3 overdue');
  await expect(page.locator('[data-pill-balance="42"]')).toHaveCount(1);
  await sheet.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(sheet).toHaveCount(0);
  // One day alone is a row as ever, checked off by its face.
  await expect(
    list.getByRole('button', { name: 'Check off Fix the bike tire for Alex' }),
  ).toBeVisible();
});

test('[BRD-07-d][D-173] points are always under the title, so they line up down the list', async ({
  page,
}) => {
  for (const query of [SHAPES.quiet, SHAPES['the demo day']]) {
    await open(page, query);
    const chips = await measure(page, () =>
      [...document.querySelectorAll('.fw-dash__list .fw-dash__row')].flatMap((row) => {
        const chip = row.querySelector('.fw-points')?.getBoundingClientRect();
        const title = row.querySelector('.fw-dash__title')!.getBoundingClientRect();
        return chip
          ? [{ x: Math.round(chip.left - title.left), under: chip.top >= title.bottom - 1 }]
          : [];
      }),
    );
    expect(chips.length).toBeGreaterThan(4);
    expect(chips).toEqual(chips.map(() => ({ x: 0, under: true })));
  }
});

for (const theme of ['day', 'evening'] as const) {
  test(`[BRD-09-f][D-173] Home’s type, sizes and colours are the approved mockup’s, in ${theme}`, async ({
    page,
  }) => {
    await open(page, `groceries=1&home=waiting&theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const m = await measure(page, () => {
      const style = (s: string) => {
        const c = getComputedStyle(document.querySelector(s)!);
        return `${c.fontFamily.split(',')[0]!.replace(/"/g, '')} ${c.fontWeight} ${c.fontSize}`;
      };
      const size = (s: string) => {
        const r = document.querySelector(s)!.getBoundingClientRect();
        return `${Math.round(r.width)}×${Math.round(r.height)}`;
      };
      const token = (name: string) => {
        const probe = document.createElement('i');
        probe.style.color = `var(${name})`;
        document.querySelector('.fw-board')!.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      };
      const waits = document.querySelector('.fw-face[data-state="waiting"]')!;
      return {
        type: {
          heading: style('.fw-dash__head'),
          card: style('.fw-dash__card h2'),
          event: style('.fw-tgrid__event .fw-tgrid__title'),
          part: style('.fw-dash__part h3'),
          title: style('.fw-dash__title'),
          points: style('.fw-dash__under .fw-points'),
          meal: style('.fw-meals__name'),
          goal: style('.fw-dash__card .fw-today__goal-title'),
          line: style('.fw-dash__coming .fw-dash__line-text'),
          clock: style('.fw-board__clock'),
        },
        size: {
          railFace: size('.fw-today__who .fw-avatar'),
          asks: size('.fw-today__railcount'),
          face: size('.fw-dash__faces .fw-avatar'),
          tick: size('.fw-face[data-state="done"] .fw-face__badge'),
          goal: size('.fw-dash__card .fw-today__goal-head > svg'),
        },
        done:
          getComputedStyle(document.querySelector('.fw-face[data-state="done"]')!)
            .borderTopColor === token('--success'),
        waiting: getComputedStyle(waits).borderTopStyle,
        struck: getComputedStyle(waits.closest('.fw-dash__row')!.querySelector('.fw-dash__title')!)
          .textDecorationLine,
      };
    });
    // The faces in the sheet for what waits: 56 px.
    await page.getByRole('button', { name: '2 waiting for a parent' }).click();
    const face = page.getByRole('dialog').locator('.fw-avatar').first();
    await expect(face).toBeVisible();
    expect((await boxOf(face))!.width).toBe(56);
    expect(m).toEqual({
      type: {
        heading: 'Nunito 800 40px',
        card: 'Nunito 800 30px',
        event: 'Inter 500 24px',
        part: 'Inter 700 28px',
        title: 'Inter 600 28px',
        points: 'Inter 700 28px',
        meal: 'Inter 500 28px',
        goal: 'Inter 700 28px',
        line: 'Inter 500 28px',
        clock: 'Nunito 800 96px',
      },
      size: { railFace: '56×56', asks: '40×40', face: '52×52', tick: '28×28', goal: '44×44' },
      done: true,
      waiting: 'solid',
      struck: 'none',
    });
  });
}

test('[BRD-09-g][D-173] a month of six weeks is whole in its card: no day over the next, none cut', async ({
  page,
}) => {
  // August 2026 starts on a Saturday: six rows of weeks, the most a month takes.
  await page.clock.setFixedTime(new Date('2026-08-12T11:00:00-04:00'));
  await page.goto('/dev/board?groceries=1&span=month');
  await expect(page.locator('.fw-dash__cells > li')).toHaveCount(42);
  const m = await measure(page, () => {
    const cells = [...document.querySelectorAll('.fw-dash__cell')].map((c) =>
      c.getBoundingClientRect(),
    );
    const card = document.querySelector('.fw-dash__cal')!.getBoundingClientRect();
    return {
      over: cells.filter((c, i) => cells[i + 7] && c.bottom > cells[i + 7]!.top + 0.5).length,
      out: cells.filter((c) => c.bottom > card.bottom).length,
      least: Math.round(Math.min(...cells.map((c) => c.height))),
    };
  });
  expect(m).toMatchObject({ over: 0, out: 0 });
  expect(m.least).toBeGreaterThanOrEqual(56);
});
