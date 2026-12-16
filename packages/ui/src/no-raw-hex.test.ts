// Components use role tokens, never raw hex (06 §4, §11). Colors live only in
// brand/familywise-tokens.css and the files generated from it.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SCANNED = ['packages/ui/src', 'apps/web/app'];
const SKIPPED = new Set(['packages/ui/src/generated']);
const CSS_HEX = /#[0-9a-fA-F]{3,8}\b/;
// [NFR-13-a] A color written as a function (a translucent material, D-164) belongs in the tokens too.
const CSS_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
// In code, only a hex color inside a string literal counts (not an anchor such as '#main').
const CODE_HEX = /['"`]#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})['"`]/;

function files(dir: string): string[] {
  if (SKIPPED.has(relative(root, dir))) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(css|tsx?)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

describe('raw colors', () => {
  it('[NFR-13][NFR-13-a] no raw color, hex or a function, outside the tokens file', () => {
    const offenders: string[] = [];
    for (const file of SCANNED.flatMap((d) => files(join(root, d)))) {
      const css = file.endsWith('.css');
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const code = line.replace(/\/\*.*?\*\/|\/\/.*$/g, '');
          if (css ? CSS_HEX.test(code) || CSS_FN.test(code) : CODE_HEX.test(code)) {
            offenders.push(`${relative(root, file)}:${i + 1}: ${line.trim()}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });

  it('[NFR-13] the guard catches a raw color', () => {
    expect(CSS_HEX.test('color: #0F766E;')).toBe(true);
    expect(CODE_HEX.test("style={{ color: '#fff' }}")).toBe(true);
    expect(CODE_HEX.test("href='#main'")).toBe(false);
  });

  it('[NFR-13-a] the guard catches a raw color written as a function, and lets tokens through', () => {
    expect(CSS_FN.test('background: rgb(0 0 0 / .35);')).toBe(true);
    expect(CSS_FN.test('color: oklch(70% 0.1 180);')).toBe(true);
    expect(CSS_FN.test('background: var(--mat-scrim);')).toBe(false);
    expect(CSS_FN.test('background: color-mix(in srgb, var(--text) 45%, transparent);')).toBe(
      false,
    );
  });
});
