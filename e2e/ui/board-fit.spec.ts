import { boardZoom, TEXT_SIZES } from '../../packages/ui/src/board-fit';
import { expect, test, type Page, measure, boxOf, pageWidth } from './test';

// [BRD-08] The board fits the screen it is on (WP-47, D-73), on /dev/board with the made-up family:
// laid out on the 1920×1080 canvas and zoomed to the screen, so a 4K panel shows it twice as large
// (sharper, the same layout), a laptop smaller, and a wider or taller screen gives it more room. Each
// text size zooms it further; with larger text the dashboard puts the list under the calendar, with
// today's meals and the cards beside it (WP-139, D-172), and scrolls inside the screen (D-74), never
// the page. The
// zoom follows the window, swipes are measured in the board's own px, and the board starts at the
// text size it last had before it has read anything. The preview's done-when is in
// e2e/tests/board-fit.spec.ts.

const zoom = (page: Page) =>
  measure(page, () =>
    Number(getComputedStyle(document.querySelector('.board')!).getPropertyValue('--fw-zoom')),
  );

for (const [width, height, scale, screen] of [
  [1470, 830, 2, 'a 13" laptop’s browser'],
  [1920, 1080, 1, 'a 1080p screen'],
  [3840, 2160, 1, 'a 4K panel at device scale 1'],
  [2560, 1080, 1, 'an ultrawide screen'],
  [1920, 1200, 1, 'a 16:10 screen'],
] as const) {
  test.describe(`on ${screen}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale });
    test(`[BRD-08][BRD-03] fits ${width}×${height}: zoomed to the canvas, no sideways scroll, everything in proportion`, async ({
      page,
    }) => {
      await page.goto('/dev/board');
      await expect(page.locator('.fw-dash')).toBeVisible();
      const z = boardZoom(width, height);
      expect(await zoom(page)).toBe(z);
      expect(await pageWidth(page)).toBe(width);
      const m = await measure(page, () => {
        const board = document.querySelector<HTMLElement>('.fw-board')!;
        const bar = document.querySelector<HTMLElement>('.fw-board__bar')!;
        const people = [...document.querySelectorAll<HTMLElement>('.fw-today__people button')];
        return {
          boardWidth: board.getBoundingClientRect().width,
          bar: bar.offsetHeight,
          barOnScreen: bar.getBoundingClientRect().height,
          // [D-74] One screen: the page itself never scrolls.
          pageScroll: document.documentElement.scrollHeight - innerHeight,
          smallest: Math.min(...people.map((b) => b.offsetHeight)),
          smallestOnScreen: Math.min(...people.map((b) => b.getBoundingClientRect().height)),
        };
      });
      // The board uses the whole width of the screen, at the zoom.
      expect(m.boardWidth).toBeCloseTo(width, 0);
      // offsetHeight is whole px; on screen it is within one board px of that times the zoom.
      expect(Math.abs(m.barOnScreen - m.bar * z)).toBeLessThanOrEqual(z);
      expect(m.pageScroll).toBeLessThanOrEqual(0);
      // Touch targets keep their 56 px in the board's own px, and grow or shrink with it on screen.
      expect(m.smallest).toBeGreaterThanOrEqual(56);
      expect(Math.abs(m.smallestOnScreen - m.smallest * z)).toBeLessThanOrEqual(z);
    });
  });
}

test.describe('text sizes on a 1080p screen', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  for (const size of TEXT_SIZES) {
    test(`[BRD-08][US-1007] ${size.label}: zoomed ${size.scale}×, ${size.scale > 1 ? 'the list under the calendar' : 'the list beside the calendar'}, no sideways scroll`, async ({
      page,
    }) => {
      await page.goto(`/dev/board?text=${size.value}`);
      await expect(page.locator('html')).toHaveAttribute('data-text-size', size.value);
      expect(await zoom(page)).toBe(size.scale);
      expect(await pageWidth(page)).toBe(1920);
      const [cal, list] = await Promise.all([
        boxOf(page.locator('.fw-dash__cal')),
        boxOf(page.locator('.fw-dash__list')),
      ]);
      if (size.scale > 1) expect(list!.y).toBeGreaterThanOrEqual(cal!.y + cal!.height);
      else expect(list!.x).toBeGreaterThanOrEqual(cal!.x + cal!.width);
    });
  }

  for (const size of ['larger', 'largest'] as const) {
    test(`[BRD-08-b] ${size}: the calendar on top; Today’s list on the left under it, Today’s meals and the cards on the right; the rail’s people are rows and it ends with Groceries in sight`, async ({
      page,
    }) => {
      await page.goto(`/dev/board?text=${size}&groceries=1`);
      await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
      await expect(page.locator('.fw-dash__row').first()).toBeVisible();
      expect(await pageWidth(page)).toBe(1920);
      const [cal, list, meals, cards] = await Promise.all(
        ['.fw-dash__cal', '.fw-dash__list', '.fw-dash__meals', '.fw-dash__cards'].map((s) =>
          boxOf(page.locator(s)),
        ),
      );
      // The list and the meals start under the calendar, side by side; the cards under the meals.
      expect(list!.y).toBeGreaterThanOrEqual(cal!.y + cal!.height);
      expect(Math.abs(list!.x - cal!.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(meals!.y - list!.y)).toBeLessThanOrEqual(1);
      expect(meals!.x).toBeGreaterThanOrEqual(list!.x + list!.width);
      expect(Math.abs(cards!.x - meals!.x)).toBeLessThanOrEqual(1);
      expect(cards!.y).toBeGreaterThanOrEqual(meals!.y + meals!.height);
      expect(Math.abs(cal!.x + cal!.width - (meals!.x + meals!.width))).toBeLessThanOrEqual(1);
      const rail = await measure(page, () => {
        const box = (e: Element) => e.getBoundingClientRect();
        const people = [...document.querySelectorAll('.fw-today__who .fw-today__person')];
        const last = [...document.querySelectorAll('.fw-today__page')].at(-1)!;
        return {
          // A row: the face and the name on one line.
          rows: people.map((p) => {
            const face = box(p.querySelector('.fw-avatar')!);
            const name = box(p.querySelector('.fw-today__person-name')!);
            return name.left >= face.right && name.top < face.bottom && name.bottom > face.top;
          }),
          last: last.textContent,
          lastBottom: box(last.querySelector('button')!).bottom,
          height: innerHeight,
          scrolls: (() => {
            const ul = document.querySelector('.fw-today__people')!;
            return ul.scrollHeight - ul.clientHeight;
          })(),
        };
      });
      expect(rail.rows).toEqual([true, true, true, true]);
      expect(rail.last).toContain('Groceries');
      expect(rail.lastBottom).toBeLessThanOrEqual(rail.height);
      expect(rail.scrolls, 'the rail fits: nothing to scroll').toBeLessThanOrEqual(0);
    });
  }

  test('[BRD-08] at Largest, More info opens whole on the screen', async ({ page }) => {
    await page.goto('/dev/board?text=largest');
    // At Largest the list is below the fold, in the screen that scrolls (D-74): the tap may come
    // before the page has hydrated, so tap until the sheet opens.
    await expect(async () => {
      await page
        .getByRole('button', { name: /More info/ })
        .first()
        .click();
      await expect(page.locator('.fw-details')).toBeVisible({ timeout: 1_000 });
    }).toPass();
    const sheet = (await boxOf(page.locator('.fw-details')))!;
    expect(sheet.x).toBeGreaterThanOrEqual(0);
    expect(sheet.y).toBeGreaterThanOrEqual(0);
    expect(sheet.x + sheet.width).toBeLessThanOrEqual(1920);
    expect(sheet.y + sheet.height).toBeLessThanOrEqual(1080);
  });

  test('[BRD-08] stays fitted when React has to draw the page afresh', async ({ page }) => {
    // A board clock days away from the server's: the first draw doesn't match, and React replaces
    // the page's elements. The zoom lives on <html>, which React keeps, and the board fits again.
    await page.clock.setFixedTime(new Date(Date.now() + 3 * 86_400_000));
    await page.goto('/dev/board?text=largest');
    await expect(page.locator('html')).toHaveAttribute('data-text-size', 'largest');
    await expect.poll(() => zoom(page)).toBe(1.3);
  });

  test('[BRD-08] the board fits again when the window changes size', async ({ page }) => {
    await page.goto('/dev/board');
    expect(await zoom(page)).toBe(1);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect.poll(() => zoom(page)).toBe(boardZoom(1280, 720));
    expect(await pageWidth(page)).toBe(1280);
  });

  // With no service worker: it would serve the app's code from its cache, past the blocked
  // requests below, and the app would set the dev page's own size (Standard) before the check.
  test.describe('before any app code', () => {
    test.use({ serviceWorkers: 'block' });

    test('[BRD-08] the board starts at the text size it last had, before it has read anything', async ({
      page,
    }) => {
      await page.goto('/dev/board?text=larger');
      await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
      // Only the page's own first-paint scripts run: no app code, as before a board's first read.
      await page.route('**/_next/static/chunks/**', (route) => route.abort());
      await page.goto('/dev/board');
      expect(await zoom(page)).toBe(1.15);
      await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
    });
  });
});

test.describe('a swipe on a 4K panel at device scale 1', () => {
  test.use({ viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1 });
  test('[BRD-08][CAL-04] is measured in the board’s own px: the same reach turns the page', async ({
    page,
  }) => {
    await page.goto('/dev/board');
    await page.getByRole('button', { name: 'Calendar', exact: true }).click();
    await page
      .getByRole('group', { name: 'Calendar view' })
      .getByRole('button', { name: 'Day' })
      .click();
    const title = page.locator('#cal-title');
    const first = await title.textContent();
    const box = (await boxOf(page.locator('.fw-bcal__body')))!;
    const swipe = async (dx: number) => {
      await page.mouse.move(box.x + box.width / 2, box.y + 80);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + dx, box.y + 100, { steps: 5 });
      await page.mouse.up();
    };
    // 200 px on screen is 100 of the board's: short of a turn (120).
    await swipe(-200);
    await expect(title).toHaveText(first!);
    // 400 on screen is 200 of the board's: a turn.
    await swipe(-400);
    await expect(title).not.toHaveText(first!);
  });
});

// [BRD-08][NFR-16] The home screen on an iPad and on a 1080p board at large text (WP-71): in its
// stacked layout on the owner's iPad, chores' points chips sat over the next chore's title and the
// rail cut "Calendar" and its icon. Rows were a fixed 104 px with 4 px to spare, and the rail's
// "Calendar" was 7 px wider than its button; a browser that drew either a little larger spilled
// or clipped it. Measured in the board's own px, in Day and Evening, at each text size.
const HOME_SHAPES: readonly (readonly [number, number, string, readonly string[]])[] = [
  [1180, 820, 'an iPad in landscape', TEXT_SIZES.map((t) => t.value)],
  [820, 1180, 'an iPad in portrait', TEXT_SIZES.map((t) => t.value)],
  // Added at the owner's request: the kitchen board (24", 1920×1080) at Larger and Largest, stacked.
  [1920, 1080, 'a 1080p board, stacked', ['larger', 'largest']],
];

for (const [width, height, screen, sizes] of HOME_SHAPES) {
  test.describe(`the home screen on ${screen}`, () => {
    test.use({ viewport: { width, height } });
    for (const size of sizes)
      for (const theme of ['day', 'evening'] as const) {
        test(`[BRD-08][BRD-09][NFR-16] ${width}×${height} at ${size}, ${theme}: nothing over the next chore, nothing cut in the rail, no sideways scroll`, async ({
          page,
        }) => {
          await page.goto(`/dev/board?text=${size}&theme=${theme}`);
          await expect(page.locator('html')).toHaveAttribute('data-text-size', size);
          await expect(page.locator('.fw-dash__row').first()).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          const m = await measure(page, () => {
            const z = Number(
              getComputedStyle(document.documentElement).getPropertyValue('--fw-zoom'),
            );
            const box = (e: Element) => e.getBoundingClientRect();
            const px = (n: number) => Math.round((n / z) * 10) / 10;
            // Each chore's chip: how far above its row's bottom edge, and above the next title.
            const rows = [...document.querySelectorAll('.fw-dash__row')].flatMap((row) => {
              const chip = row.querySelector('.fw-points');
              if (!chip) return [];
              const next = row.nextElementSibling?.querySelector('.fw-dash__title');
              return [
                {
                  title: row.querySelector('.fw-dash__title')!.textContent!,
                  toRowEnd: px(box(row).bottom - box(chip).bottom),
                  toNextTitle: next ? px(box(next).top - box(chip).bottom) : null,
                },
              ];
            });
            // Each rail entry: its icon and words inside the button's padding, and the button
            // inside the rail (which clips both sides).
            const rail = box(document.querySelector('.fw-today__people')!);
            const entries = [...document.querySelectorAll('.fw-today__people button')].map((b) => {
              const cs = getComputedStyle(b);
              const inset =
                (Number.parseFloat(cs.paddingLeft) + Number.parseFloat(cs.borderLeftWidth)) * z;
              const outer = box(b);
              const kids = [...b.children]
                .filter((k) => !k.classList.contains('fw-visually-hidden'))
                .map(box);
              return {
                name: b.textContent!.trim(),
                left: px(Math.min(...kids.map((k) => k.left)) - (outer.left + inset)),
                right: px(outer.right - inset - Math.max(...kids.map((k) => k.right))),
                inRail: outer.left >= rail.left - 0.5 && outer.right <= rail.right + 0.5,
              };
            });
            const screenBox = box(document.querySelector('.fw-today__screen')!);
            return {
              rows,
              entries,
              railBesideScreen: rail.right <= screenBox.left + 0.5,
              scrollWidth: document.documentElement.scrollWidth,
            };
          });
          expect(m.scrollWidth, 'no sideways scroll').toBe(width);
          expect(m.railBesideScreen, 'the rail beside the screen, not over it').toBe(true);
          expect(m.rows.length).toBeGreaterThan(0);
          for (const r of m.rows) {
            // The row's own room below the chip (4 px), so it never reaches the next row.
            expect
              .soft(r.toRowEnd, `${r.title}: chip to its row's edge`)
              .toBeGreaterThanOrEqual(3.5);
            if (r.toNextTitle !== null)
              expect
                .soft(r.toNextTitle, `${r.title}: chip to the next title`)
                .toBeGreaterThanOrEqual(8);
          }
          for (const e of m.entries) {
            expect.soft(e.left, `${e.name}: room left of its icon`).toBeGreaterThanOrEqual(-0.5);
            expect.soft(e.right, `${e.name}: room right of its words`).toBeGreaterThanOrEqual(-0.5);
            expect.soft(e.inRail, `${e.name}: inside the rail`).toBe(true);
          }
        });
      }
  });
}
