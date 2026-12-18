import { expect, type Locator, type Page } from '@playwright/test';

// [NFR-13][CHR-01-a][D-167] Driving the redesigned admin forms (WP-135) in the nightly e2e specs, as
// e2e/ui/test.ts does in the UI suite. Every choice is still a form field with its old name; only
// where it sits changed: a radio or tick box is drawn by its label (the input itself is visually
// hidden, so a tap lands on the label), a drop-down became a row that opens a sheet of choices with
// Done on its bar, a tick box that turns something on became a switch, and Save sits in the form's
// bar, outside the form, sending it by its id.

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const startsWith = (s: string) => new RegExp(`^${escape(s)}`);

/** The label a radio, tick box or switch sits in: what a person taps. */
export const labelOf = (input: Locator): Locator => input.locator('xpath=ancestor::label[1]');

/** Ticks (or unticks) a radio, tick box or switch by its label, and waits until it is so. */
export async function setChecked(input: Locator, on = true): Promise<void> {
  await expect(input).toBeEnabled();
  if ((await input.isChecked()) !== on) await labelOf(input).click();
  if (on) await expect(input).toBeChecked();
  else await expect(input).not.toBeChecked();
}

/** A row that opens a sheet of choices, by its label (its words start the button's name). */
export const pickRow = (scope: Page | Locator, label: string): Locator =>
  scope.getByRole('button', { name: startsWith(label) }).first();

/** A sheet by its title. Sheets sit in the top layer, so they are found from the page. */
export const sheetOf = (page: Page, title: string): Locator =>
  page.getByRole('dialog', { name: title, exact: true });

/** A choice in an open sheet: by its exact words, else the first whose words start with them. */
async function choiceIn(sheet: Page | Locator, role: 'radio' | 'checkbox', words: string) {
  const exact = sheet.getByRole(role, { name: words, exact: true });
  return (await exact.count()) > 0
    ? exact.first()
    : sheet.getByRole(role, { name: startsWith(words) }).first();
}

/** Opens a row's sheet and waits until it is up. */
export async function openRow(page: Page, scope: Page | Locator, label: string): Promise<Locator> {
  await pickRow(scope, label).click();
  const sheet = sheetOf(page, label);
  await expect(sheet).toBeVisible();
  return sheet;
}

/** Closes a sheet by Done, keeping what was chosen. */
export async function done(sheet: Locator): Promise<void> {
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(sheet).toBeHidden();
}

/** [CHR-01-a] Picks one choice in a row's sheet (a drop-down before), then Done. */
export async function pick(
  page: Page,
  scope: Page | Locator,
  label: string,
  choice: string,
): Promise<void> {
  const sheet = await openRow(page, scope, label);
  await setChecked(await choiceIn(sheet, 'radio', choice));
  await done(sheet);
  await expect(pickRow(scope, label)).toBeVisible();
}

/** [CHR-01-a] Ticks and unticks choices in a row's sheet of several (On these days), then Done. */
export async function tickIn(
  page: Page,
  scope: Page | Locator,
  label: string,
  choices: Record<string, boolean>,
): Promise<void> {
  const sheet = await openRow(page, scope, label);
  for (const [words, on] of Object.entries(choices))
    await setChecked(await choiceIn(sheet, 'checkbox', words), on);
  await done(sheet);
}

/** The value a row's sheet sends (its checked radio), read from the form. */
export const chosenIn = (scope: Page | Locator, name: string): Locator =>
  scope.locator(`input[name="${name}"]:checked`);

/** A switch (Private, Earns rewards, Every child meets it), by the start of its words. */
export const switchOf = (scope: Page | Locator, label: string): Locator =>
  scope.getByRole('switch', { name: startsWith(label) });

/** Turns a switch on or off by its label. */
export const setSwitch = (scope: Page | Locator, label: string, on: boolean) =>
  setChecked(switchOf(scope, label), on);

/** [CHR-01-a] A segmented choice (Chore or Task, How often, With several people) by its words. */
export const segment = (scope: Page | Locator, option: string): Promise<void> =>
  setChecked(scope.getByRole('radio', { name: option, exact: true }));

/** [CHR-01-a] Who it's for: ticks or unticks faces by name (several), in the group `legend`. */
export async function faces(
  scope: Page | Locator,
  people: Record<string, boolean>,
  legend = 'Who it’s for',
): Promise<void> {
  const group = scope.getByRole('group', { name: legend, exact: true });
  for (const [name, on] of Object.entries(people))
    await setChecked(group.getByRole('checkbox', { name, exact: true }), on);
}

/** [RWD-01-a] Who it's for, one face (a goal: a child or the whole family). */
export async function face(scope: Page | Locator, name: string, legend = 'Who it’s for') {
  await setChecked(
    scope
      .getByRole('group', { name: legend, exact: true })
      .getByRole('radio', { name, exact: true }),
  );
}

/** [CHR-01-a] A day circle, Monday to Sunday. */
export const dayCircle = (scope: Page | Locator, day: string): Locator =>
  scope
    .getByRole('group', { name: 'Days of the week' })
    .getByRole('checkbox', { name: day, exact: true });

/** [CHR-01-a] A stepper's number (Points, Day of the month), typed. */
export const stepper = (scope: Page | Locator, label: string): Locator =>
  scope.getByRole('textbox', { name: label, exact: true });

/** [CHR-01-a] A tag (or a meal's Good for) chip's tick box, by its words. */
export const chip = (scope: Page | Locator, legend: string, name: string): Locator =>
  scope
    .getByRole('group', { name: legend, exact: true })
    .getByRole('checkbox', { name, exact: true });

/**
 * [NFR-13-z] The form bar's Save (or Add, Set the goal) for the form with this id: on a phone at the
 * top, on a laptop above the title; whichever shows.
 */
export const saveOf = (page: Page, formId: string, label?: string): Locator =>
  page
    .locator(`button[type="submit"][form="${formId}"]`)
    .filter(label ? { hasText: label, visible: true } : { visible: true })
    .first();

/**
 * [CHR-01-c] Opens the icon row's sheet, picks an icon by its everyday name (the radio's name) from
 * All, where every group shows, then Done. A form whose icon is still a fold (a tag) opens the fold.
 */
export async function pickIcon(
  page: Page,
  scope: Page | Locator,
  iconName: string,
  legend = 'Icon',
) {
  const row = scope.getByRole('button', { name: startsWith(legend) }).first();
  const fold = scope.locator('details', { has: page.locator('.fw-iconpick') }).first();
  await expect(row.or(fold)).toBeVisible();
  if (await row.isVisible()) {
    await row.click();
    const sheet = sheetOf(page, legend);
    await expect(sheet).toBeVisible();
    await setChecked(sheet.getByRole('radio', { name: iconName, exact: true }).first());
    await done(sheet);
  } else {
    if ((await fold.getAttribute('open')) === null) await fold.locator(':scope > summary').click();
    await setChecked(fold.getByRole('radio', { name: iconName, exact: true }).first());
  }
}

/** A phone, by the admin app's own break (900 px): rows that open sheets; a laptop: columns. */
export const onPhone = (page: Page): boolean => (page.viewportSize()?.width ?? 1280) < 900;

/**
 * [CHR-01-b][RWD-01-c] A part of a page that is a row opening a sheet on a phone and stands open in
 * a column on a laptop (Coming up, Last 7 days, Each week): opened on a phone, and the place to look
 * in returned (the sheet, or the page).
 */
export async function sideOrSheet(page: Page, title: string, sheetTitle = title): Promise<Locator> {
  if (!onPhone(page)) return page.locator('main');
  // A sheet already up (another part) is closed first, as a person closes one before the next.
  const up = page.locator('dialog[open]');
  if ((await up.count()) > 0) {
    await page.keyboard.press('Escape');
    await expect(up).toHaveCount(0);
  }
  await sheetRow(page, title).click();
  const sheet = sheetOf(page, sheetTitle);
  await expect(sheet).toBeVisible();
  return sheet;
}

/** A row on a page that opens a sheet (Points, Archive, Stop after this week), by its title. */
export const sheetRow = (scope: Page | Locator, title: string | RegExp): Locator =>
  scope
    .locator('button.fw-cell__hit')
    .filter({ hasText: typeof title === 'string' ? startsWith(title) : title, visible: true })
    .first();

// Goals (WP-135): each rule is its own group, Counts a row with its sheet, What counts and Counts
// only when done rows that open sheets; Who it's for faces; Repeats and What it pays rows with a
// check; the steps a switch and a field each.

/** What each rule type is called on its Counts row, by the value the form sends. */
export const RULE_LABELS = {
  COUNT: 'Things done',
  DAILY_ALL_DONE: 'Days with everything done',
  STREAK: 'Good days in a row',
  POINTS: 'Points earned',
  DAYS_DUE: 'Every day it’s due',
  PERIODS_WON: 'Weeks won of a repeating goal',
} as const;

/** [RWD-01-a] A goal's rule, open to its fields: "Rule" when it is the only one, else "Rule n". */
export const ruleOf = (scope: Page | Locator, n?: number): Locator =>
  scope.getByRole('region', { name: n ? `Rule ${n}` : 'Rule', exact: true });

/** [RWD-01-a] Picks what a rule counts on its Counts row. */
export const counts = (page: Page, rule: Locator, type: keyof typeof RULE_LABELS) =>
  pick(page, rule, 'Counts', RULE_LABELS[type]);

/**
 * [RWD-01-b] A rule's What counts: Everything, Some tags or Some items, then the tags or items to
 * tick or untick (by the start of their words), then Done.
 */
export async function whatCounts(
  page: Page,
  rule: Locator,
  scope: 'Everything' | 'Some tags' | 'Some items',
  ticks: Record<string, boolean> = {},
): Promise<void> {
  const sheet = await openRow(page, rule, 'What counts');
  await setChecked(sheet.getByRole('radio', { name: scope, exact: true }));
  for (const [words, on] of Object.entries(ticks))
    await setChecked(await choiceIn(sheet, 'checkbox', words), on);
  await done(sheet);
}

/** [RWD-01-b] A rule's Counts only when done: any time, by each chore's due time, or by a time. */
export async function countsWhenDone(
  page: Page,
  rule: Locator,
  choice: 'Any time that day' | 'By each chore’s due time' | 'By a time',
  time?: string,
): Promise<void> {
  const sheet = await openRow(page, rule, 'Counts only when done');
  await setChecked(sheet.getByRole('radio', { name: choice, exact: true }));
  if (time) await sheet.getByRole('textbox', { name: 'Time', exact: true }).fill(time);
  await done(sheet);
}

/** [RWD-01-a] A choice on a row with a check in place (Repeats, What it pays), by its words. */
export const checkRow = async (scope: Page | Locator, words: string): Promise<void> =>
  setChecked(await choiceIn(scope, 'radio', words));

/**
 * [CHR-01-b][RWD-01-c][PTS-03-d][ACC-04-c] A row that asks first (Archive, Cancel, Stop after this
 * week): taps the row, then its sheet's button.
 */
export async function confirmIn(
  page: Page,
  rowTitle: string,
  sheetTitle: string,
  button = rowTitle,
): Promise<void> {
  await sheetRow(page, rowTitle).click();
  const sheet = sheetOf(page, sheetTitle);
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: button, exact: true }).click();
}
