import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, test as base } from '@playwright/test';
import { answerPrefetches } from '../../scripts/next-prefetch.mjs';

// [NFR-16-u][D-110][D-152] The UI suite's `test`: Playwright's, with Next.js's router prefetches
// answered by the suite (scripts/next-prefetch.mjs, WP-118). A page.goto that cancels a prefetch still
// in flight fails in WebKit ("WebKit encountered an internal error") or never answers; every spec
// imports `test` from here, so no page of the iPhone or Mac projects has one in flight.
// [NFR-16-w] A spec that sets `realPrefetches` keeps the app's own prefetches (prefetch.spec.ts).

export * from '@playwright/test';

export const test = base.extend<{ realPrefetches: boolean }>({
  realPrefetches: [false, { option: true }],
  context: async ({ context, realPrefetches }, use) => {
    if (!realPrefetches) await answerPrefetches(context);
    await use(context);
  },
});

/** What on the page is still moving, in words; `endless` are those that will never stop. */
function moving() {
  const named = (el: Element | null | undefined) => {
    if (!el) return 'an element no longer on the page';
    const classes = typeof el.className === 'string' ? el.className.trim() : '';
    const words = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40);
    return `${el.tagName.toLowerCase()}${classes ? `.${classes.split(/\s+/).join('.')}` : ''}${words ? ` "${words}"` : ''}`;
  };
  const still: string[] = [];
  const endless: string[] = [];
  for (const a of document.getAnimations()) {
    if (a.playState !== 'running') continue;
    const what =
      a instanceof CSSTransition
        ? `the ${a.transitionProperty} transition`
        : a instanceof CSSAnimation
          ? `the ${a.animationName} animation`
          : 'an animation';
    const on = named((a.effect as KeyframeEffect | null)?.target);
    const ends = a.effect?.getComputedTiming().endTime;
    (ends === Infinity ? endless : still).push(`${what} on ${on}`);
  }
  // A sheet opened by a tap is drawn closed for a frame, then springs open; Safari doesn't always
  // list that transition while it starts, so each open sheet's panel must also be at rest: no
  // transform and full opacity, as `.fw-bsheet[data-state='open'] .fw-bsheet__panel` sets (WP-134).
  for (const d of document.querySelectorAll('dialog[open].fw-bsheet')) {
    const state = d.getAttribute('data-state');
    const panel = d.querySelector(':scope > .fw-bsheet__panel');
    const style = panel ? getComputedStyle(panel) : null;
    if (state !== 'open') still.push(`the sheet ${named(d)}, ${state ?? 'not yet open'}`);
    else if (style && (style.transform !== 'none' || style.opacity !== '1'))
      still.push(`the sheet ${named(d)}, its panel not yet at rest`);
  }
  return { still, endless };
}

/** How long `settled()` waits for the page to come to rest: a sheet's close, the longest, is 0.5 s. */
export const SETTLE_MS = 5_000;

/**
 * [NFR-11-m][D-110] Waits until nothing on the page is moving: no transition or animation running,
 * and every open sheet at rest. A size, a place or a colour read while a sheet slides or a button
 * fades is of a frame no one sees, and differs from run to run (WP-134 to WP-137 each met it in one
 * spec). Every check that measures goes through this: `contrastOk()`, `scan()`, `pageWidth()`,
 * `measure()`, `measureAll()` and `boxOf()` call it first, and scripts/ui-measure.test.mjs fails a
 * spec that measures without them. It waits on what the page says, never for a fixed time, and it
 * doesn't hide a fault: an animation that never ends fails at once, and anything still moving after
 * `SETTLE_MS` fails, each naming what moves and on which element.
 */
export async function settled(page: Page) {
  let seen: { still: string[]; endless: string[] } = { still: [], endless: [] };
  const atRest = async () => {
    seen = await page.evaluate(moving);
    return seen.endless.length > 0 || seen.still.length === 0;
  };
  try {
    await expect.poll(atRest, { timeout: SETTLE_MS }).toBe(true);
  } catch (e) {
    if (seen.still.length === 0) throw e;
    throw new Error(
      `The page was still moving after ${SETTLE_MS / 1000} s, so nothing was measured: ${seen.still.join('; ')}.`,
    );
  }
  if (seen.endless.length > 0) {
    throw new Error(
      `The page never comes to rest, so nothing was measured: ${seen.endless.join('; ')}, which never ends.`,
    );
  }
}

/**
 * [NFR-11-m] axe's scan of the page once it has settled. `set` narrows it (`.include()`,
 * `.exclude()`, `.withRules()`); specs never make an `AxeBuilder` of their own.
 */
export async function scan(page: Page, set: (axe: AxeBuilder) => AxeBuilder = (axe) => axe) {
  await settled(page);
  return set(new AxeBuilder({ page })).analyze();
}

/** [NFR-11-m] AA contrast on the settled page; `set` narrows the scan as `scan()`'s does. */
export async function contrastOk(page: Page, set: (axe: AxeBuilder) => AxeBuilder = (axe) => axe) {
  const { violations } = await scan(page, (axe) => set(axe.withRules(['color-contrast'])));
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

/** [NFR-11-m] The settled page's width as it scrolls: the screen's own when nothing runs sideways. */
export async function pageWidth(page: Page) {
  await settled(page);
  return page.evaluate(() => document.documentElement.scrollWidth);
}

/**
 * [NFR-11-m] `page.evaluate()` or `locator.evaluate()` once the page has settled: for anything that
 * reads a size, a place or a computed style.
 */
export async function measure<R, Arg = undefined>(
  target: Page,
  fn: (arg: Arg) => R | Promise<R>,
  arg?: Arg,
): Promise<R>;
export async function measure<
  R,
  Arg = undefined,
  E extends SVGElement | HTMLElement = SVGElement | HTMLElement,
>(target: Locator, fn: (el: E, arg: Arg) => R | Promise<R>, arg?: Arg): Promise<R>;
export async function measure(
  target: Page | Locator,
  fn: (...args: never[]) => unknown,
  arg?: unknown,
): Promise<unknown> {
  if ('goto' in target) {
    await settled(target);
    return target.evaluate(fn as (arg: unknown) => unknown, arg);
  }
  await settled(target.page());
  return target.evaluate(fn as (el: Element, arg: unknown) => unknown, arg);
}

/**
 * [NFR-11-m] `locator.evaluate()` at once, while the page moves: only for a test of the movement
 * itself (a sheet following a finger), which says so by calling this.
 */
export function whileMoving<R, E extends SVGElement | HTMLElement = SVGElement | HTMLElement>(
  target: Locator,
  fn: (el: E) => R | Promise<R>,
): Promise<R> {
  return target.evaluate(fn as (el: Element) => unknown) as Promise<R>;
}

/** [NFR-11-m] `locator.evaluateAll()` once the page has settled. */
export async function measureAll<
  R,
  Arg = undefined,
  E extends SVGElement | HTMLElement = SVGElement | HTMLElement,
>(target: Locator, fn: (els: E[], arg: Arg) => R | Promise<R>, arg?: Arg): Promise<R> {
  await settled(target.page());
  return target.evaluateAll(fn as (els: Element[], arg: unknown) => unknown, arg) as Promise<R>;
}

/** [NFR-11-m] `locator.boundingBox()` once the page has settled: where a thing is, for overlap and fit. */
export async function boxOf(target: Locator) {
  await settled(target.page());
  return target.boundingBox();
}

const exactly = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const startsWith = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/** [NFR-13-z] A grouped list by its heading's words (WP-135's forms): `section.fw-group`. */
export function groupOf(scope: Page | Locator, title: string) {
  const page = 'page' in scope && typeof scope.page === 'function' ? scope.page() : (scope as Page);
  return scope
    .locator('section.fw-group')
    .filter({
      has: page.locator(':scope > .fw-group__title > span:first-child', {
        hasText: exactly(title),
      }),
    })
    .first();
}

/** [CHR-01-a] A row that opens a sheet of choices, by its label (its words start the button's name). */
export function pickRow(scope: Page | Locator, label: string) {
  return scope.getByRole('button', { name: startsWith(label) }).first();
}

/**
 * [CHR-01-a] Picks a choice in a row's sheet (WP-135): taps the row, taps the choice by its words,
 * then Done. `page` finds the sheet, which sits in the top layer.
 */
export async function pick(page: Page, scope: Page | Locator, label: string, choice: string) {
  await pickRow(scope, label).click();
  const sheet = page.getByRole('dialog', { name: label, exact: true });
  await sheet.locator('label.fw-checkrow', { hasText: exactly(choice) }).click();
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();
}
