// Reads brand/familywise-tokens.css (the source of truth for colors, 06 §11). Shared by the brand
// build script and the contrast test.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOKENS_FILE = join(
  resolve(dirname(fileURLToPath(import.meta.url)), '../../..'),
  'brand/familywise-tokens.css',
);

/**
 * `--name: value` declarations of the top-level rules whose selector list contains `selector`, later
 * rules winning (`.board` has two). Rules inside an `@media` block are not read here: see mediaBlock.
 */
export function tokenBlock(css, selector) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let found = null;
  for (const [, selectors, body] of plain.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (!selectors.split(',').some((s) => s.trim() === selector)) continue;
    found = {
      ...found,
      ...Object.fromEntries(
        [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]),
      ),
    };
  }
  if (!found) throw new Error(`no rule for ${selector} in the tokens file`);
  return found;
}

/** Day and Evening token maps; Evening inherits everything it does not override. */
export function themes(css = readFileSync(TOKENS_FILE, 'utf8')) {
  const day = tokenBlock(css, ':root');
  return { day, evening: { ...day, ...tokenBlock(css, ':root[data-theme="evening"]') } };
}

/** Resolves var() chains to a #RRGGBB value. */
export function hexOf(tokens, name) {
  let value = tokens[name];
  for (let i = 0; value?.startsWith('var('); i++) {
    if (i > 5) throw new Error(`${name} does not resolve`);
    value = tokens[value.slice(4, -1).trim()];
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(value ?? '')) throw new Error(`${name} is not a #RRGGBB color`);
  return value.toUpperCase();
}

/** [D-164] The custom properties an `@media <query>` block of the tokens file sets (WP-132). */
export function mediaBlock(query, css = readFileSync(TOKENS_FILE, 'utf8')) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const at = plain.indexOf(`@media ${query}`);
  if (at < 0) throw new Error(`no @media ${query} in the tokens file`);
  const body = plain.slice(plain.indexOf('{', plain.indexOf('{', at) + 1) + 1);
  return Object.fromEntries(
    [...body.slice(0, body.indexOf('}')).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [
      k,
      v.trim(),
    ]),
  );
}

/**
 * [D-164] A token's color as #RRGGBB; a translucent `rgb(r g b / a)` is laid over `over` (a #RRGGBB),
 * as it shows on screen over that color (WP-132's materials).
 */
export function colorOf(tokens, name, over) {
  let value = tokens[name];
  for (let i = 0; value?.startsWith('var('); i++) {
    if (i > 5) throw new Error(`${name} does not resolve`);
    value = tokens[value.slice(4, -1).trim()];
  }
  if (/^#[0-9a-fA-F]{6}$/.test(value ?? '')) return value.toUpperCase();
  const m = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/.exec(value ?? '');
  if (!m) throw new Error(`${name} is not a color: ${value}`);
  if (!over) throw new Error(`${name} is translucent: say what it lies over`);
  const alpha = Number(m[4]);
  const base = [1, 3, 5].map((i) => parseInt(over.slice(i, i + 2), 16));
  return `#${[1, 2, 3]
    .map((i, j) => Math.round(Number(m[i]) * alpha + base[j] * (1 - alpha)))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();
}
