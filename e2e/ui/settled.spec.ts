import {
  boxOf,
  contrastOk,
  expect,
  measure,
  pageWidth,
  settled,
  SETTLE_MS,
  test,
  type Page,
} from './test';

// [NFR-11-m][D-110] The UI suite's shared wait (WP-144), on a page of its own: no app, no database.
// Every fit, overlap and contrast check goes through `settled()` (e2e/ui/test.ts), so each reads the
// page at rest; a page that never comes to rest fails, saying what moves. scripts/ui-measure.test.mjs
// keeps the specs on it (NFR-12-y).

const PAGE = `<!doctype html><html lang="en"><head><title>settled</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
  body { margin: 0; background: #fff; color: #111; font: 16px sans-serif; }
  #fade { color: #ccc; transition: color 400ms linear; }
  #fade.on { color: #111; }
  #grow { width: 100px; height: 40px; transition: width 400ms linear; }
  #grow.on { width: 300px; }
  #slow { opacity: 0.2; transition: opacity 600s linear; }
  #slow.on { opacity: 1; }
  @keyframes spin { to { transform: rotate(360deg); } }
  #spin.on { animation: spin 1s linear infinite; }
  #faint { color: #ccc; }
  dialog.fw-bsheet { border: 0; padding: 0; }
  .fw-bsheet__panel { transform: translateY(100%); transition: transform 400ms ease; }
  .fw-bsheet[data-state='open'] .fw-bsheet__panel { transform: none; }
</style></head><body>
  <p id="fade">Words that fade in</p>
  <button id="grow" type="button">Grow</button>
  <p id="slow">Slow</p>
  <div id="spin" class="spinner">Working</div>
  <dialog class="fw-bsheet" aria-label="Pick one"><div class="fw-bsheet__panel">Choices</div></dialog>
</body></html>`;

/** Starts `#id`'s change, and says how many animations are then running: the page is moving. */
async function start(page: Page, id: string) {
  return page.evaluate((id) => {
    const el = document.getElementById(id)!;
    // The style before the change is worked out first, so the change is a transition from it.
    void el.getBoundingClientRect();
    el.classList.add('on');
    void el.getBoundingClientRect();
    return document.getAnimations().filter((a) => a.playState === 'running').length;
  }, id);
}

test.beforeEach(async ({ page }) => {
  await page.setContent(PAGE);
});

test('[NFR-11-m] a size and a place are read once a transition has ended, not on the way', async ({
  page,
}) => {
  expect(await start(page, 'grow')).toBe(1);
  // To a tenth of a pixel: an iPhone's WebKit, at 3 device pixels a pixel, reads 299.99997.
  expect(
    await measure(page.locator('#grow'), (el) => el.getBoundingClientRect().width),
  ).toBeCloseTo(300, 1);
  await page.locator('#grow').evaluate((el) => el.classList.remove('on'));
  expect((await boxOf(page.locator('#grow')))!.width).toBeCloseTo(100, 1);
  expect(await pageWidth(page)).toBe(page.viewportSize()!.width);
});

test('[NFR-11-m] contrast is read once a fade has ended; words that stay faint still fail', async ({
  page,
}) => {
  expect(await start(page, 'fade')).toBe(1);
  // At its start the fade is light grey on white, under AA; at rest the words are near black.
  await contrastOk(page, (axe) => axe.include('#fade'));
  await page.locator('#fade').evaluate((el) => (el.id = 'faint'));
  await expect(contrastOk(page, (axe) => axe.include('#faint'))).rejects.toThrow(/#faint/);
});

test('[NFR-11-m] a sheet that is opening is waited for until its panel is at rest', async ({
  page,
}) => {
  const moving = await page.evaluate(() => {
    const sheet = document.querySelector('dialog')!;
    sheet.showModal();
    sheet.setAttribute('data-state', 'closed');
    void sheet.getBoundingClientRect();
    sheet.setAttribute('data-state', 'open');
    return getComputedStyle(sheet.querySelector('.fw-bsheet__panel')!).transform !== 'none';
  });
  expect(moving).toBe(true);
  expect(
    await measure(
      page,
      () => getComputedStyle(document.querySelector('.fw-bsheet__panel')!).transform,
    ),
  ).toBe('none');
});

test('[NFR-11-m] an animation that never ends fails at once, naming it and its element', async ({
  page,
}) => {
  expect(await start(page, 'spin')).toBe(1);
  await expect(settled(page)).rejects.toThrow(
    'The page never comes to rest, so nothing was measured: the spin animation on div.spinner.on "Working", which never ends.',
  );
});

test(`[NFR-11-m] a page still moving after ${SETTLE_MS / 1000} s fails, naming what moves`, async ({
  page,
}) => {
  expect(await start(page, 'slow')).toBe(1);
  await expect(pageWidth(page)).rejects.toThrow(
    `The page was still moving after ${SETTLE_MS / 1000} s, so nothing was measured: the opacity transition on p.on "Slow".`,
  );
});
