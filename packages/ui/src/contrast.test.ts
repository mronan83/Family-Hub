// Contrast of every role pair the components use, in both themes, straight from the tokens file
// (06 §4.1, §10). Text needs 4.5:1; borders, icons and large fills need 3:1.
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM helper shared with the brand build script
import { colorOf, hexOf, mediaBlock, themes, tokenBlock, TOKENS_FILE } from '../scripts/tokens.mjs';
import { readFileSync } from 'node:fs';

type Tokens = Record<string, string>;
const { day, evening } = themes() as { day: Tokens; evening: Tokens };

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum, where]
const PAIRS: [string, string, number, string][] = [
  ['--text', '--bg', 4.5, 'body text'],
  ['--text', '--surface', 4.5, 'tile titles'],
  ['--text-soft', '--bg', 4.5, 'secondary text'],
  ['--text-soft', '--surface', 4.5, 'open tile status, a radio or check box edge'],
  ['--field-edge', '--surface', 3, 'an admin form field edge on a card (D-127)'],
  ['--field-edge', '--bg', 3, 'an admin form field edge on its fill (D-127)'],
  ['--on-primary', '--primary', 4.5, 'primary button'],
  ['--primary-text', '--primary-tint', 4.5, 'done tile, secondary button'],
  ['--on-reward', '--reward', 4.5, 'points chip'],
  ['--reward-text', '--reward-tint', 4.5, 'waiting tile, stale banner'],
  ['--reward-text', '--surface', 4.5, 'overdue and past-its-time tiles'],
  [
    '--missed-text',
    '--missed-tint',
    4.5,
    'missed tile, negative points, offline and notice banners',
  ],
  ['--info', '--surface', 4.5, 'try-again tile'],
  ['--primary-text', '--surface', 4.5, 'admin links on cards'],
  ['--primary-text', '--bg', 4.5, 'admin links on the page'],
  ['--success', '--surface', 4.5, 'success text'],
  ['--text', '--reward-tint', 4.5, 'stale banner text'],
  ['--text', '--missed-tint', 4.5, 'offline and notice banner text'],
  ['--text', '--primary-tint', 4.5, 'info banner text'],
  ['--primary', '--surface', 3, 'done tile border'],
  ['--reward', '--surface', 1, 'waiting tile border (paired with a tint and a word)'],
  ['--missed', '--surface', 3, 'missed tile border'],
  ['--focus', '--bg', 3, 'focus ring'],
];

// [NFR-11-h] The grouped forms' new parts (WP-135, D-167), from the rules in ui.css.
const FORM_PARTS: [string, string, number, string][] = [
  ['--on-primary', '--primary', 3, 'a face’s check, chosen'],
  ['--primary', '--surface', 3, 'a face’s check against its row'],
  ['--on-primary', '--primary', 4.5, 'a day circle chosen'],
  ['--text-soft', '--field', 4.5, 'a day circle not chosen'],
  ['--primary-text', '--primary-tint', 4.5, 'a tag chip chosen'],
  ['--text', '--field', 4.5, 'a tag chip not chosen'],
  ['--primary-text', '--field', 4.5, 'the stepper’s − and +'],
  ['--text', '--field', 4.5, 'the stepper’s number'],
  ['--text', '--primary-tint', 4.5, 'a rule’s summary on its tint'],
  ['--missed-text', '--surface', 4.5, 'a row in missed red (Archive, Cancel)'],
  ['--missed-text', '--missed-tint', 3, 'a missed-red row’s icon on its tint'],
];

// [NFR-11-i] Rewards, Goals and Penalties' new parts (WP-136, D-168), from the rules in ui.css.
const REWARD_PARTS: [string, string, number, string][] = [
  ['--success', '--surface', 4.5, 'an amount added (+5)'],
  ['--missed-text', '--surface', 4.5, 'an amount taken away or owed (−60, $1)'],
  ['--primary', '--bg', 3, 'a bonus’s switch on, against the page'],
  ['--on-primary', '--primary', 3, 'the switch’s knob, on'],
  ['--field-edge', '--bg', 3, 'a bonus’s switch off: its edge and knob'],
  ['--reward-text', '--bg', 4.5, 'Asked for’s amber heading'],
  ['--missed-text', '--missed-tint', 3, 'a red row’s icon in a ⋯ sheet'],
  ['--reward-text', '--reward-tint', 4.5, 'the register’s Bonus and Goal payout tags'],
  ['--missed-text', '--missed-tint', 4.5, 'the register’s Penalty tag'],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s theme', (_name, tokens) => {
  it.each(REWARD_PARTS)('[NFR-11-i] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
  it.each(PAIRS)('[NFR-11] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
  it.each(FORM_PARTS)('[NFR-11-h] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
});

const MEMBERS = Array.from({ length: 16 }, (_, i) => `--member-${i + 1}`);

describe('member colors', () => {
  it.each(MEMBERS)('[NFR-11] white initials on %s meet 4.5:1', (name) => {
    expect(contrast(hexOf(day, name), '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  // [D-70] A color drawn as a line or dot (an event's edge, a tag's dot) is a graphic: 3:1 against
  // the card and the page in both themes. The Evening theme uses a lighter shade of each.
  describe.each([
    ['Day', day],
    ['Evening', evening],
  ])('%s lines', (_name, tokens) => {
    it.each(MEMBERS)('[NFR-11] %s-line meets 3:1 on the surface and background', (name) => {
      for (const bg of ['--surface', '--bg']) {
        expect(contrast(hexOf(tokens, `${name}-line`), hexOf(tokens, bg))).toBeGreaterThanOrEqual(
          3,
        );
      }
    });
  });

  it('[D-70] the colors are 16, each different', () => {
    expect(new Set(MEMBERS.map((m) => hexOf(day, m))).size).toBe(16);
    expect(new Set(MEMBERS.map((m) => hexOf(evening, `${m}-line`))).size).toBe(16);
  });
});

it('[NFR-13] Evening success is fixed: Leaf 600 failed on the Evening surface', () => {
  expect(contrast(hexOf(day, '--fw-leaf-600'), hexOf(evening, '--surface'))).toBeLessThan(3);
  expect(contrast(hexOf(evening, '--success'), hexOf(evening, '--surface'))).toBeGreaterThan(4.5);
});

// [D-164] The redesign's materials and fallbacks (WP-132), in both themes. A translucent bar is read
// over the page and over a card scrolling under it; with more contrast, hairlines and field edges
// must reach 3:1 as graphics.
const MORE = mediaBlock('(prefers-contrast: more)');
const SOLID = mediaBlock('(prefers-reduced-transparency: reduce)');
// [foreground, material, what lies under the material, minimum, where]
const ON_MATERIAL: [string, string, string, number, string][] = [
  ['--text', '--mat-bar', '--bg', 4.5, "a bar's title over the page"],
  ['--text', '--mat-bar', '--surface', 4.5, "a bar's title over a card"],
  ['--text-soft', '--mat-bar', '--bg', 4.5, "a bar's secondary text over the page"],
  ['--text-soft', '--mat-bar', '--surface', 4.5, "a bar's secondary text over a card"],
  ['--primary-text', '--mat-bar', '--bg', 4.5, "a bar's Cancel and Save over the page"],
  ['--primary-text', '--mat-bar', '--surface', 4.5, "a bar's Cancel and Save over a card"],
  ['--text', '--mat-sheet', '--bg', 4.5, 'text on a sheet'],
  ['--primary-text', '--mat-sheet', '--bg', 4.5, "a sheet's Cancel and Save"],
];
const PARTS: [string, string, number, string][] = [
  ['--text', '--field', 4.5, "a segmented control's chosen word on its track"],
  ['--text-soft', '--field', 4.5, "a segmented control's other words"],
  ['--switch-on', '--surface', 3, 'a switch that is on'],
  ['--switch-off', '--surface', 3, 'a switch that is off'],
  ['--tert', '--surface', 3, "a row's chevron"],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s materials', (_name, tokens: Tokens) => {
  it.each(ON_MATERIAL)('[NFR-11-a] %s on %s over %s meets %s:1 (%s)', (fg, mat, under, min) => {
    const ground = colorOf(tokens, mat, hexOf(tokens, under)) as string;
    expect(contrast(hexOf(tokens, fg), ground)).toBeGreaterThanOrEqual(min);
  });

  it.each(PARTS)('[NFR-11-a] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });

  it('[NFR-11-b] more contrast: hairlines reach 3:1 and field edges 4.5:1 on cards and the page', () => {
    const more = { ...tokens, ...MORE };
    for (const bg of ['--surface', '--bg']) {
      const ground = hexOf(more, bg);
      expect(contrast(colorOf(more, '--sep', ground) as string, ground)).toBeGreaterThanOrEqual(3);
      expect(contrast(hexOf(more, '--field-edge'), ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(hexOf(more, '--switch-off'), ground)).toBeGreaterThanOrEqual(4.5);
    }
    // Groups trade their shadow for an edge.
    expect(more['--shadow-group']).toBe('none');
    expect(more['--group-edge']).toBe('1px');
  });

  it('[NFR-11-b] reduced transparency: bars are the solid page color, with no blur', () => {
    const solid = { ...tokens, ...SOLID };
    expect(hexOf(solid, '--mat-bar')).toBe(hexOf(tokens, '--bg'));
    expect(solid['--mat-blur']).toBe('none');
  });
});

it('[NFR-11-b] reduced motion: a press dims instead of scaling, and a sheet fades instead of sliding', () => {
  const still = mediaBlock('(prefers-reduced-motion: reduce)');
  expect(still['--press-scale']).toBe('1');
  expect(Number(still['--press-dim'])).toBeLessThan(1);
  expect(still['--sheet-from']).toBe('none');
  expect(still['--sheet-from-opacity']).toBe('0');
});

it('[NFR-11-b] the board stays solid: its bars are the page color with no blur, its text 28 px and up', () => {
  const board = tokenBlock(readFileSync(TOKENS_FILE, 'utf8'), '.board') as Tokens;
  for (const tokens of [day, evening]) {
    expect(hexOf({ ...tokens, ...board }, '--mat-bar')).toBe(hexOf(tokens, '--bg'));
  }
  expect(board['--mat-blur']).toBe('none');
  const sizes = Object.entries(board)
    .filter(([k]) => k.startsWith('--type-'))
    .map(([k, v]) => [k, Number(/(\d+)px/.exec(v)?.[1])] as const);
  expect(sizes.length).toBe(8);
  for (const [k, px] of sizes) expect(px, k).toBeGreaterThanOrEqual(28);
});

// [NFR-11-f] Home and Today's new parts (WP-133, D-165): a row's done circle by its state, its tick,
// Select's box, "Waits for you", the day's ring and a row's ⋯. A circle waiting for a parent is amber
// like a waiting tile's border, paired with the words "Waits for you", so it needs no 3:1 itself.
const DAY_PARTS: [string, string, number, string][] = [
  ['--field-edge', '--surface', 3, "an open row's circle"],
  ['--missed', '--surface', 3, "a missed row's circle"],
  ['--success', '--surface', 3, "a done row's circle, and the day's ring"],
  ['--on-primary', '--success', 3, "the tick in a done row's circle"],
  ['--primary', '--surface', 3, "Select's ticked box"],
  ['--on-primary', '--primary', 3, "the tick in Select's box"],
  ['--reward-text', '--reward-tint', 4.5, '"Waits for you" and a waiting row\'s icon'],
  ['--reward-text', '--surface', 4.5, '"After its day: check it was really done"'],
  ['--tert', '--surface', 3, "a row's ⋯"],
  ['--primary-text', '--primary-tint', 4.5, 'Today, back from another day'],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s: Home and Today', (_name, tokens: Tokens) => {
  it.each(DAY_PARTS)('[NFR-11-f] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
});

// [NFR-11-g] Groceries and Meals' new parts (WP-134, D-166): a row's store tag on its tint, the amber
// Waiting tag, a day's Today tag, the Buy and Bring tags, the chosen store chip, and Select's tools on
// the bar's material over the page and over a card.
const GROCERY_PARTS: [string, string, number, string][] = [
  ['--primary-text', '--primary-tint', 4.5, "a row's store tag, a day's Today tag, Bring"],
  ['--reward-text', '--reward-tint', 4.5, 'the Waiting tag and Buy'],
  ['--on-primary', '--primary', 4.5, 'the chosen store chip'],
  ['--missed-text', '--surface', 4.5, 'Remove in an item’s ⋯'],
];
const TOOLS_ON_BAR: [string, string, number, string][] = [
  ['--primary-text', '--bg', 4.5, "Select's tools over the page"],
  ['--primary-text', '--surface', 4.5, "Select's tools over a card"],
  ['--missed-text', '--bg', 4.5, "Select's Remove over the page"],
  ['--missed-text', '--surface', 4.5, "Select's Remove over a card"],
  ['--text-soft', '--surface', 4.5, "Select's tools while none is ticked"],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s: Groceries and Meals', (_name, tokens: Tokens) => {
  it.each(GROCERY_PARTS)('[NFR-11-g] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });

  it.each(TOOLS_ON_BAR)('[NFR-11-g] %s on the bar over %s meets %s:1 (%s)', (fg, under, min) => {
    const ground = colorOf(tokens, '--mat-bar', hexOf(tokens, under)) as string;
    expect(contrast(hexOf(tokens, fg), ground)).toBeGreaterThanOrEqual(min);
  });
});

// [NFR-11-k] Settings and set-up's new parts (WP-137, D-170), from the rules in ui.css: a row's line in
// amber with its sign when it asks for a look (on a row, and in a group's foot on the page), a red row
// that asks first (its words, and its icon on its tint), a picked row's check, and a switch on and off
// (its track against the row, its knob against the track).
const SETTINGS_PARTS: [string, string, number, string][] = [
  ['--reward-text', '--surface', 4.5, "a row's amber warning line and its sign"],
  [
    '--reward-text',
    '--bg',
    4.5,
    "a group's foot in amber (a failed weather read), Waiting to join",
  ],
  ['--missed-text', '--surface', 4.5, 'a red row’s words'],
  ['--missed-text', '--missed-tint', 3, 'a red row’s icon on its tint'],
  ['--primary-text', '--surface', 3, "a picked row's check"],
  ['--switch-on', '--surface', 3, 'a switch on, against its row'],
  ['--switch-off', '--surface', 3, 'a switch off, against its row'],
  ['--on-primary', '--primary', 3, 'a switch on: its knob on the track'],
  ['--primary', '--surface', 3, 'a switch on: its track against its row'],
  ['--field-edge', '--surface', 3, 'a switch off: its edge against its row'],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s: Settings and set-up', (_name, tokens: Tokens) => {
  it.each(SETTINGS_PARTS)('[NFR-11-k] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
});

// [NFR-11-l] The admin shell (WP-138, D-171), from the rules in ui.css: the phone's bar and the
// laptop's sidebar are the bar's material over the page, so a row's words, a group's name, its teal
// icon and Sign out are read against that; the page you are on is teal on its tint; a count is on
// the reward colour; the sheet's rows sit on a card.
const SHELL_ON_BAR: [string, number, string][] = [
  ['--text', 4.5, "a page's name in the sidebar, Menu's words"],
  ['--text-soft', 4.5, "a group's name"],
  ['--primary-text', 4.5, 'Sign out'],
  ['--primary-text', 3, "a row's icon"],
];
const SHELL_PARTS: [string, string, number, string][] = [
  ['--primary-text', '--primary-tint', 4.5, 'the page you are on'],
  ['--on-reward', '--reward', 4.5, 'how many wait, on Today, Groceries and Menu'],
  ['--text', '--surface', 4.5, "a page's name in the sheet, Menu's words on its pill"],
  ['--text-soft', '--bg', 4.5, "a group's name in the sheet"],
  ['--primary-text', '--bg', 4.5, 'Sign out and Close in the sheet'],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s: the admin shell', (_name, tokens: Tokens) => {
  it.each(SHELL_ON_BAR)('[NFR-11-l] %s on the bar over the page meets %s:1 (%s)', (fg, min) => {
    const ground = colorOf(tokens, '--mat-bar', hexOf(tokens, '--bg')) as string;
    expect(contrast(hexOf(tokens, fg), ground)).toBeGreaterThanOrEqual(min);
  });

  it.each(SHELL_PARTS)('[NFR-11-l] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });
});

// [NFR-11-n] The board's Home and rail on the redesign (WP-139, D-172), from the rules in ui.css:
// the now line's time is the page's colour on the text's colour (off red, D-18); the count of what
// waits is on the reward's tint; a bar line is soft words on a card; Owes is on the missed tint;
// the weather's icon and the day's number are read on the page and the card.
const BOARD_HOME: [string, string, number, string][] = [
  ['--surface', '--text', 4.5, "the now line's time on its tag"],
  ['--text', '--bg', 3, 'the now line across today, on the page'],
  ['--reward-text', '--reward-tint', 4.5, '"2 waiting for a parent"'],
  ['--text-soft', '--surface', 4.5, "a bar line's words on its pill, a card's count"],
  ['--missed-text', '--missed-tint', 4.5, 'Owes on its chip'],
  ['--missed-text', '--surface', 4.5, "Overdue, the list's first part"],
  ['--primary-text', '--bg', 4.5, 'a pressed row of the rail on the page'],
  ['--text-soft', '--bg', 4.5, "the family's and the board's names under the date"],
];

describe.each([
  ['Day', day],
  ['Evening', evening],
])('%s: the board’s Home and rail', (_name, tokens: Tokens) => {
  it.each(BOARD_HOME)('[NFR-11-n] %s on %s meets %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hexOf(tokens, fg), hexOf(tokens, bg))).toBeGreaterThanOrEqual(min);
  });

  it('[NFR-11-n] with reduced motion a press on the board dims and nothing scales', () => {
    const css = readFileSync(new URL('./generated/tokens.css', import.meta.url), 'utf8');
    const reduced = css.slice(css.indexOf('(prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/--press-scale:\s*1\b/);
    expect(reduced).toMatch(/--press-dim:\s*0?\.\d+/);
    // The board's own rules add no motion of their own: the press is the only transition.
    const ui = readFileSync(new URL('./ui.css', import.meta.url), 'utf8');
    const block = ui.slice(ui.indexOf("The board's Home and rail on the redesign (WP-139)"));
    expect(block).not.toMatch(/\b(transition|animation)\s*:/);
    expect(block).not.toMatch(/backdrop-filter|blur\(/);
  });
});
