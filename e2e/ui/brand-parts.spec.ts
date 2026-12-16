import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';

// [NFR-11][NFR-13][D-164] The redesign's foundation on /dev/brand?parts=1 (WP-132): the text styles,
// materials, press feedback, grouped list, row, segmented control, switch and sheet, on the made-up
// demo family, no database. Runs as desktop Chrome, an iPhone in WebKit and Safari on a Mac.

const THEMES = ['day', 'evening'] as const;
const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1280, height: 800 };

async function open(page: Page, query: string) {
  await page.goto(`/dev/brand?parts=1&${query}`);
  await page.locator('html[data-hydrated]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** What doesn't fit: a sideways scroll, a control under its size, text under its size. */
function misfits(page: Page, minControl: number, minText: number) {
  return page.evaluate(
    ({ minControl, minText }) => {
      const wrong: string[] = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > doc.clientWidth + 1) {
        wrong.push(`scrolls sideways: ${doc.scrollWidth} > ${doc.clientWidth}`);
      }
      const shown = (el: Element) => el.getClientRects().length > 0;
      const root = document.querySelector('[data-testid="parts"]')!;
      const targets = root.querySelectorAll(
        '.fw-cell__hit.fw-press, .fw-segmented__opt, .fw-toggle, .fw-bsheet__cancel, .fw-bsheet__action',
      );
      for (const el of [...targets].filter(shown)) {
        const r = el.getBoundingClientRect();
        if (r.height < minControl - 0.5) {
          wrong.push(`${el.className} "${el.textContent?.trim().slice(0, 30)}": ${r.height} px`);
        }
        const box = el.closest('.fw-group__list, .fw-bsheet__panel')?.getBoundingClientRect();
        if (box && (r.right > box.right + 0.5 || r.left < box.left - 0.5)) {
          wrong.push(`${el.className}: outside its group`);
        }
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement!;
        if (!n.textContent?.trim() || !shown(el)) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size < minText) wrong.push(`"${n.textContent.trim().slice(0, 30)}": ${size} px text`);
      }
      return wrong;
    },
    { minControl, minText },
  );
}

async function contrastProblems(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`));
}

for (const theme of THEMES) {
  test(`[NFR-13-b] the foundation's parts fit and read on a phone, a laptop and the board, in ${theme}`, async ({
    page,
  }) => {
    for (const [name, size, query, minControl, minText] of [
      ['phone', PHONE, 'surface=admin', 44, 13],
      ['laptop', LAPTOP, 'surface=admin', 44, 13],
      ['board', LAPTOP, 'surface=board', 56, 28],
    ] as const) {
      await test.step(name, async () => {
        await page.setViewportSize(size);
        await open(page, `${query}&theme=${theme}`);
        expect(await misfits(page, minControl, minText)).toEqual([]);
        expect(await contrastProblems(page)).toEqual([]);
      });
      await test.step(`${name}, the sheet open`, async () => {
        await open(page, `${query}&theme=${theme}&sheet=open`);
        await expect(page.getByRole('dialog', { name: 'New chore' })).toBeVisible();
        expect(await misfits(page, minControl, minText)).toEqual([]);
        expect(await contrastProblems(page)).toEqual([]);
      });
    }
  });
}

test('[NFR-13-b] each text style has its own size, tracking and leading', async ({ page }) => {
  await open(page, 'surface=admin');
  const styles = await page.locator('[data-type]').evaluateAll((els) =>
    Object.fromEntries(
      els.map((el) => {
        const s = getComputedStyle(el);
        // Zero tracking reads `normal` in Chrome and `0px` in WebKit.
        const track = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
        return [el.getAttribute('data-type'), [s.fontSize, s.lineHeight, track, s.fontWeight]];
      }),
    ),
  );
  expect(styles).toEqual({
    large: ['34px', '37.4px', '-0.68px', '800'],
    title: ['22px', '26.4px', '-0.264px', '800'],
    headline: ['17px', '22.1px', '-0.085px', '600'],
    body: ['17px', '24.65px', '0px', '400'],
    subhead: ['15px', '20.25px', '0.045px', '400'],
    footnote: ['14px', '18.9px', '0.14px', '400'],
    section: ['15px', '19.5px', '0.075px', '600'],
    eyebrow: ['13px', '16.9px', '0.13px', '600'],
  });
});

/** The scale an element is drawn at, from its transform. */
const scaleOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const t = getComputedStyle(el).transform;
      return t === 'none' ? 1 : new DOMMatrixReadOnly(t).a;
    });
const opacityOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test('[NFR-11-d] a row answers on pointer-down, before the release; moving away takes it back', async ({
  page,
}) => {
  await open(page, 'surface=admin');
  const row = page.getByRole('link', { name: /Give a penalty/ });
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => scaleOf(page, '.fw-press[data-pressed]')).toBeCloseTo(0.97, 2);
  await page.mouse.move(box.x + 40, box.y + box.height / 2 + 20);
  await expect(page.locator('.fw-press[data-pressed]')).toHaveCount(0);
  await expect.poll(() => scaleOf(page, 'a.fw-cell__hit[href]')).toBe(1);
  await page.mouse.up();
});

test('[NFR-11-d] with reduced motion a press dims instead of scaling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'surface=admin');
  const row = page.getByRole('link', { name: /Give a penalty/ });
  await row.scrollIntoViewIfNeeded();
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => opacityOf(page, '.fw-press[data-pressed]')).toBeCloseTo(0.7, 2);
  expect(await scaleOf(page, '.fw-press[data-pressed]')).toBe(1);
  await page.mouse.up();
});

test('[NFR-11-e] the admin bar is translucent and blurred; the board bar is solid, with no blur', async ({
  page,
}) => {
  const bar = (p: Page) =>
    p.getByTestId('bar').evaluate((el) => {
      const s = getComputedStyle(el);
      const filter =
        s.backdropFilter || (s as unknown as { webkitBackdropFilter: string }).webkitBackdropFilter;
      return {
        background: s.backgroundColor,
        filter,
        page: getComputedStyle(document.body).backgroundColor,
      };
    });
  await open(page, 'surface=admin');
  const admin = await bar(page);
  expect(admin.filter).toContain('blur(20px)');
  expect(admin.background).toMatch(/rgba?\(.*0\.72\)|\/ 0\.72\)/);
  await open(page, 'surface=board');
  const board = await bar(page);
  expect(board.filter).toBe('none');
  expect(board.background).toBe(board.page);
});

test('[NFR-11-e] with more contrast hairlines strengthen and groups trade their shadow for an edge', async ({
  page,
}) => {
  const group = (p: Page) =>
    p
      .locator('.fw-group__list')
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return { edge: s.borderTopWidth, shadow: s.boxShadow };
      });
  await open(page, 'surface=admin');
  expect(await group(page)).toEqual({ edge: '0px', shadow: expect.stringContaining('rgba') });
  await page.emulateMedia({ contrast: 'more' });
  await expect.poll(() => group(page)).toEqual({ edge: '1px', shadow: 'none' });
});

test('[NFR-13-c] the sheet opens from its row, keeps the focus, and closes by Escape, Cancel, the scrim and Save', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await open(page, 'surface=admin');
  const opener = page.getByRole('button', { name: /Open a sheet/ });
  const sheet = page.getByRole('dialog', { name: 'New chore' });

  await test.step('Escape', async () => {
    await opener.click();
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(opener).toBeFocused();
  });
  await test.step('Cancel', async () => {
    await opener.click();
    await sheet.getByRole('button', { name: 'Cancel' }).click();
    await expect(sheet).toBeHidden();
    await expect(opener).toBeFocused();
  });
  await test.step('the scrim', async () => {
    await opener.click();
    await expect(sheet).toHaveAttribute('data-state', 'open');
    await page.mouse.click(PHONE.width / 2, 20);
    await expect(sheet).toBeHidden();
  });
  await test.step('Save', async () => {
    await opener.click();
    await sheet.getByRole('button', { name: 'Save' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText('Saved: Make bed, for Maya, weekly.')).toBeVisible();
  });
});

test('[NFR-13-c] on a phone the sheet follows a drag: a short one settles back, a long one closes it', async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await open(page, 'surface=admin&sheet=open');
  const sheet = page.getByRole('dialog', { name: 'New chore' });
  const panel = page.locator('.fw-bsheet__panel');
  const grab = (await page.locator('.fw-bsheet__grab').boundingBox())!;
  const x = grab.x + grab.width / 2;
  const y = grab.y + grab.height / 2;
  const shownY = () =>
    panel.evaluate((el) => {
      const t = getComputedStyle(el).transform;
      return t === 'none' ? 0 : new DOMMatrixReadOnly(t).m42;
    });

  await test.step('a short drag, held still, settles back open', async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 60, { steps: 6 });
    // The finger follows 1:1.
    expect(await shownY()).toBeCloseTo(60, 0);
    // Held still before letting go: no flick.
    for (let i = 0; i < 8; i++) await page.mouse.move(x, y + 60 + (i % 2));
    await page.mouse.up();
    await expect.poll(shownY).toBe(0);
    await expect(sheet).toHaveAttribute('data-state', 'open');
  });
  await test.step('a long drag closes it', async () => {
    const height = (await panel.boundingBox())!.height;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + height * 0.7, { steps: 10 });
    await page.mouse.up();
    await expect(sheet).toBeHidden();
  });
});

test('[NFR-13-c] on a laptop the sheet sits in the middle, with no grabber', async ({ page }) => {
  await page.setViewportSize(LAPTOP);
  await open(page, 'surface=admin&sheet=open');
  const box = (await page.locator('.fw-bsheet__panel').boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - LAPTOP.width / 2)).toBeLessThan(2);
  expect(box.width).toBeLessThanOrEqual(560);
  await expect(page.locator('.fw-bsheet__grab')).toBeHidden();
});

test('[NFR-13-d] the segmented control and the switch work by touch, mouse and keyboard', async ({
  page,
}) => {
  await open(page, 'surface=admin');
  const repeats = page.getByRole('group', { name: 'Repeats' }).first();
  await expect(repeats.getByRole('radio', { name: 'Weekly' })).toBeChecked();
  await repeats.getByText('Daily').click();
  await expect(repeats.getByRole('radio', { name: 'Daily' })).toBeChecked();
  await repeats.getByRole('radio', { name: 'Daily' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(repeats.getByRole('radio', { name: 'Weekly' })).toBeChecked();

  const priv = page.getByRole('switch', { name: /Private/ });
  await expect(priv).not.toBeChecked();
  await page.getByText('Only grown-ups see it').click();
  await expect(priv).toBeChecked();
  await priv.focus();
  await page.keyboard.press('Space');
  await expect(priv).not.toBeChecked();
});
