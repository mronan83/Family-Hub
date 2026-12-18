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

/**
 * [NFR-16-y] Waits until every sheet on the page has finished moving (WP-134). A sheet opened by a
 * tap is drawn closed for a frame, then springs open; Safari doesn't always list that transition in
 * `getAnimations()` while it starts, so this also waits for each open sheet's panel to be at rest:
 * no transform and full opacity, as `.fw-bsheet[data-state='open'] .fw-bsheet__panel` sets.
 */
export async function sheetsSettled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const atRest = [...document.querySelectorAll('dialog[open].fw-bsheet')].every((d) => {
          if (d.getAttribute('data-state') !== 'open') return false;
          const panel = d.querySelector(':scope > .fw-bsheet__panel');
          if (!panel) return true;
          const style = getComputedStyle(panel);
          return style.transform === 'none' && style.opacity === '1';
        });
        return atRest && document.getAnimations().every((a) => a.playState !== 'running');
      }),
    )
    .toBe(true);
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
