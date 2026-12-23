// [NFR-12-y][WP-144] No UI spec measures a page that may still be moving: every size, place, computed
// style, bounding box and axe scan in e2e/ui/*.spec.ts goes through e2e/ui/test.ts, whose helpers
// wait for the page to settle first (`settled()`, NFR-11-m). A new spec can't forget the wait: this
// fails it, naming the line and what to call instead.
//
//   node --test scripts/ui-measure.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unsettled } from './ui-measure.mjs';

const UI = join(dirname(fileURLToPath(import.meta.url)), '../e2e/ui');
const whats = (source) => unsettled(source).map((f) => `${f.line}: ${f.what}`);

test('[NFR-12-y] no UI spec measures, scans or waits for animations outside e2e/ui/test.ts', () => {
  // settled.spec.ts is the wait's own test: it starts the movement and reads the page while it moves.
  const specs = readdirSync(UI).filter((f) => f.endsWith('.spec.ts') && f !== 'settled.spec.ts');
  assert.ok(specs.length > 50, 'the UI specs are read');
  const wrong = specs.flatMap((spec) =>
    unsettled(readFileSync(join(UI, spec), 'utf8'), spec).map(
      (f) => `e2e/ui/${spec}:${f.line} ${f.what}: use ${f.instead} from './test'`,
    ),
  );
  assert.deepEqual(wrong, [], 'each of these may read a page that is still moving');
});

test('[NFR-12-y] what counts as measuring: a size, place or style read in the page, a script passed by name, a bounding box, an axe scan, a spec’s own animation wait', () => {
  assert.deepEqual(
    whats(`
      await page.evaluate(() => document.documentElement.scrollWidth);
      await row.evaluate((el) => el.getBoundingClientRect().height);
      await rows.evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
      await page.evaluate(floors, { buttons: '.fw-board' });
      await button.boundingBox();
      await new AxeBuilder({ page }).analyze();
      await page.waitForFunction(() => document.getAnimations().length === 0);
    `),
    [
      '2: .evaluate() that measures',
      '3: .evaluate() that measures',
      '4: .evaluateAll() that measures',
      '5: .evaluate() that measures',
      '6: .boundingBox()',
      '7: new AxeBuilder',
      '8: getAnimations()',
    ],
  );
});

test('[NFR-12-y] what does not: a script that reads no size, the shared helpers, Playwright’s own waits', () => {
  assert.deepEqual(
    whats(`
      await page.evaluate(() => localStorage.setItem('theme', 'evening'));
      await row.evaluate((el) => el.textContent);
      await measure(page, () => document.documentElement.scrollWidth);
      await measureAll(rows, (els) => els.map((el) => el.getBoundingClientRect().top));
      await boxOf(button);
      await contrastOk(page);
      await expect(sheet).toBeVisible();
    `),
    [],
  );
});
