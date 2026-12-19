import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';

// [PTS-09] Penalties (WP-120, D-154, D-156) on their /dev pages, as the approved mockup draws them:
// made-up family, no database. The board (?penalties=1): Maya's points list tags a penalty with its
// reason, her Owes card lists what she owes, and the rail says it. The admin app: Settings, Penalties
// (the on/off and the reasons), Home's Give a penalty, Maya's Penalties (Record paid, Take back) and the
// register's Penalty type. On the preview, e2e/tests/penalties.spec.ts gives, pays and takes back
// penalties in the database (PTS-09-m). [PTS-10] And the penalty rules of WP-121 (D-157): Settings'
// Penalty rules, the rule form, a rule's misses on Maya's page, in the register and on the board's Owes
// card; on the preview, e2e/tests/penalty-rules.spec.ts (PTS-10-m).

const people = (page: Page) => page.getByRole('list', { name: 'Family', exact: true });

async function open(page: Page, url: string) {
  await page.goto(url);
  // [D-110] React has hydrated the page: its handlers are live.
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

test.describe('the board', () => {
  test('[PTS-09-k][US-1111] a penalty shows with its reason, and what Maya owes on her screen and in the rail', async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=1');
    await expect(people(page).locator('[data-owes]')).toHaveText(['Owes $3']);
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
    const points = page.getByRole('list', { name: 'Points' }).getByRole('listitem');
    await expect(points.first()).toHaveText(/Penalty\s*Rude to a sibling\s*−10/);
    await expect(points.first()).toHaveAttribute('data-type', 'penalty');
    const owes = page.getByRole('region', { name: 'Owes' });
    await expect(owes).toHaveAttribute('data-owed', '300');
    await expect(owes.getByRole('heading', { name: 'Owes' })).toBeVisible();
    await expect(owes.getByRole('listitem')).toHaveText([
      /Left bike in the driveway\s*\$1/,
      /Folder home: missed \w+ and \w+\s*\$2/,
    ]);
    // Board text is at least 28 px.
    const size = await owes
      .getByRole('listitem')
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size, `the Owes card's text is ${size}px`).toBeGreaterThanOrEqual(28);
    // The tag and the rail's chip are board text too.
    for (const el of [
      points.first().locator('.fw-today__penalty-tag'),
      people(page).locator('[data-owes]'),
    ]) {
      const px = await el.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(px, `the penalty's tag or chip is ${px}px`).toBeGreaterThanOrEqual(28);
    }
    const axe = await new AxeBuilder({ page }).include('.fw-today__owes').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });

  test('[PTS-09-k] points below zero after a penalty: "to earn back" on Maya\'s screen, "−8" in the rail, nothing past its edge', async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=below');
    const pill = people(page).locator('[data-pill-balance="-8"]');
    await expect(pill).toHaveText('−8');
    const rail = await people(page).boundingBox();
    const box = await pill.boundingBox();
    expect(box!.x + box!.width, "the rail's chip stays inside the rail").toBeLessThanOrEqual(
      rail!.x + rail!.width,
    );
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    await expect(
      page.locator('.fw-today__me, main').getByText('−8 to earn back').first(),
    ).toBeVisible();
  });

  test('[PTS-09-k] with nothing owed, or penalties off, there is no Owes card and no chip', async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=1');
    await people(page).getByRole('button', { name: 'Leo', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Leo', level: 2 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Owes' })).toHaveCount(0);
    await open(page, '/dev/board');
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Owes' })).toHaveCount(0);
    await expect(people(page).locator('[data-owes]')).toHaveCount(0);
  });
});

test.describe('the board: penalty rules', () => {
  test("[PTS-10-l][US-1112] the Owes card shows a rule's misses on one line, in board-size text", async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=1');
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    const rule = page.getByRole('region', { name: 'Owes' }).locator('li[data-rule="true"]');
    await expect(rule).toHaveText(
      /^Folder home: missed (Mon|Tue|Wed|Thu|Fri|Sat|Sun) and (Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*\$2$/,
    );
    const px = await rule.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(px, `the rule's line is ${px}px`).toBeGreaterThanOrEqual(28);
  });
});

test.describe('the admin app', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('[PTS-09-l][PTS-10-q] Settings: Penalties on, its reasons with ⋯, and Add a reason as a sheet', async ({
    page,
  }) => {
    await open(page, '/dev/settings');
    const tile = page
      .getByRole('list', { name: 'Settings', exact: true })
      .getByRole('link', { name: /Penalties/ });
    await expect(tile).toHaveAttribute('href', '/admin/settings/penalties');
    await expect(tile).toContainText('On · 4 reasons');
    await open(page, '/dev/settings/penalties');
    await expect(page.getByRole('heading', { name: 'Penalties', level: 1 })).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Penalties' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // [D-168] The switch's row says Penalties; on or off is the switch.
    await expect(page.locator('#penalties-on-heading')).toHaveText('Penalties');
    const reasons = page.getByRole('list', { name: 'Penalty reasons' }).getByRole('listitem');
    await expect(reasons).toHaveText([
      /Rude to a sibling\s*10 points/,
      /Screen time after bedtime\s*20 points · used by 1 rule/,
      /Left bike in the driveway\s*\$1/,
      /Homework folder not home\s*\$1 · used by 1 rule/,
    ]);
    // [D-168 (3), (11)] Remove is under a reason's ⋯, in red, saying what it keeps.
    await reasons.first().getByRole('button', { name: 'More for Rude to a sibling' }).click();
    const more = page.getByRole('dialog', { name: 'Rude to a sibling' });
    await expect(more.getByRole('button', { name: 'Remove Rude to a sibling' })).toContainText(
      'Penalties given with it keep it',
    );
    await expect(more.locator('.fw-cell--danger')).toHaveCount(1);
    await more.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('link', { name: 'Add a reason' })).toHaveAttribute(
      'href',
      '/dev/settings/penalties?add=reason',
    );
    await open(page, '/dev/settings/penalties?add=reason');
    const sheet = page.getByRole('dialog', { name: 'Add a reason' });
    const add = sheet.getByRole('form', { name: 'Add a reason' });
    // [D-168] Money is chosen to start, as the mockup draws it.
    await expect(add.getByRole('radio', { name: 'Money' })).toBeChecked();
    await expect(add.getByLabel('Amount')).toHaveAttribute('inputmode', 'decimal');
    await expect(sheet.getByRole('button', { name: 'Add', exact: true })).toHaveAttribute(
      'form',
      'add-reason',
    );
    await open(page, '/dev/settings/penalties?state=off');
    await expect(page.getByRole('switch', { name: 'Penalties' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(page.getByText('No reasons yet. Add the first one with +.')).toBeVisible();
  });

  test('[PTS-09-l][PTS-09-o][US-1111] Home: Give a penalty, grouped, fills the amount from the reason and says what the board will show', async ({
    page,
  }) => {
    await open(page, '/dev/home');
    await expect(page.getByRole('form', { name: 'Give a penalty' })).toHaveCount(0);
    await open(page, '/dev/home?penalties=1');
    await page
      .getByRole('list', { name: 'Quick actions' })
      .getByRole('button', { name: 'Give a penalty' })
      .click();
    const sheet = page.getByRole('dialog', { name: 'Give a penalty' });
    const form = sheet.getByRole('form', { name: 'Give a penalty' });
    const give = sheet.getByRole('button', { name: 'Give', exact: true });
    // Nobody is chosen for them: the parent picks who, a face.
    await expect(give).toBeDisabled();
    await expect(form.getByRole('group', { name: 'Who' }).getByRole('radio')).toHaveCount(2);
    await form.getByText('Leo', { exact: true }).click();
    await expect(form.getByRole('radio', { name: 'Leo' })).toBeChecked();
    await expect(form.getByLabel(/^Penalty, in/)).toHaveValue('10');
    await expect(form.locator('.fw-penalty__preview')).toContainText('Rude to a sibling −10');
    // The reasons are rows with a check and their amount.
    await form.locator('label.fw-checkrow', { hasText: 'Left bike in the driveway' }).click();
    await expect(form.getByRole('radio', { name: /^Left bike in the driveway/ })).toBeChecked();
    await expect(form.getByLabel('Penalty, in dollars')).toHaveValue('1');
    await expect(form.locator('.fw-penalty__preview')).toContainText(
      'On the board, Leo sees: Left bike in the driveway $1 owed.',
    );
    await expect(give).toBeEnabled();
  });

  test('[PTS-09-l][PTS-09-n][US-1111] Maya’s Penalties: what she owes, Record paid on each in a sheet, the history with ⋯ → Take back', async ({
    page,
  }) => {
    await open(page, '/dev/members?page=member&penalties=1');
    const pen = page.getByRole('dialog', { name: 'Maya’s penalties' });
    await expect(pen.locator('.fw-penalty__owes')).toHaveText('Maya owes $3');
    const owing = pen.getByRole('list', { name: 'What Maya owes' }).getByRole('listitem');
    await expect(owing).toHaveCount(2);
    await expect(owing.first()).toContainText('Left bike in the driveway');
    await expect(owing.nth(1)).toContainText('Folder home');
    await pen
      .getByRole('button', { name: 'Record paid for Left bike in the driveway' })
      .first()
      .click();
    const paid = page.getByRole('dialog', { name: 'Record paid' });
    await expect(
      paid
        .getByRole('form', { name: 'Record paid for Left bike in the driveway' })
        .getByLabel('Paid'),
    ).toHaveValue('1.00');
    await expect(paid).toContainText('Up to $1, what is owed on this penalty.');
    await paid.getByRole('button', { name: 'Cancel' }).click();
    await expect(paid).toBeHidden();
    const history = pen.getByRole('list', { name: 'Maya’s penalties' }).getByRole('listitem');
    await expect(history.first()).toContainText('Rude to a sibling');
    await expect(history.first()).toContainText('Today · Penalty by Sam');
    await expect(history.first()).toContainText('−10 pts');
    // ⋯ (Take back) on each penalty not yet taken back, never on a payment or a take-back. A rule's
    // misses have it too (the owner, 21 November).
    await expect(
      pen
        .getByRole('list', { name: 'Maya’s penalties' })
        .getByRole('button', { name: /^More for / }),
    ).toHaveCount(4);
    await expect(history.filter({ hasText: 'Taken back' })).toHaveCount(1);
    await history
      .first()
      .getByRole('button', { name: /^More for Rude to a sibling/ })
      .click();
    const back = page.getByRole('dialog', { name: 'Rude to a sibling' });
    await expect(back.getByRole('button', { name: /^Take back Rude to a sibling/ })).toContainText(
      'the board stops showing it',
    );
    await back.getByRole('button', { name: 'Close' }).click();
    // Give a penalty for Maya: no choice of who.
    await pen.getByRole('button', { name: 'Give Maya a penalty' }).click();
    const give = page.getByRole('form', { name: 'Give a penalty' });
    await expect(give.getByRole('radio', { name: 'Maya' })).toHaveCount(0);
    await expect(give.locator('input[name="memberId"]')).toHaveValue(/^[0-9a-f-]{36}$/);
    await expect(give).toContainText('For');
  });

  test('[PTS-09-l] the points register lists penalties as their own type', async ({ page }) => {
    await open(page, '/dev/rewards/points?penalties=1&type=penalty');
    const kinds = page.locator('.fw-register .fw-kind');
    await expect(kinds).toHaveText(['Penalty', 'Penalty', 'Penalty', 'Penalty', 'Penalty']);
    await expect(page.getByText('Rude to a sibling')).toBeVisible();
    await expect(page.getByText('Slammed a door, taken back')).toBeVisible();
  });

  test('[PTS-10-k][PTS-10-q][US-1112] Settings: the penalty rules, each with its line and what it has on each person', async ({
    page,
  }) => {
    await open(page, '/dev/settings/penalties');
    const rules = page.getByRole('list', { name: 'Penalty rules' }).getByRole('listitem');
    await expect(rules).toHaveCount(2);
    await expect(rules.first()).toContainText('Folder home');
    await expect(rules.first()).toContainText(
      'Maya · Homework folder home · $1 a missed school day · max $10 · Nov 16 to Jan 31',
    );
    await expect(rules.first()).toContainText('Maya owes $2');
    await expect(rules.nth(1)).toContainText(
      'Leo · tag Bedtime · 5 points a miss · max 25 points · Nov 2 to Jan 1',
    );
    await expect(rules.nth(1)).toContainText('Nothing owed');
    await expect(rules.first().getByRole('link', { name: 'Edit Folder home' })).toHaveAttribute(
      'href',
      '/admin/settings/penalties/rules/0de0a900-0000-4000-8000-000000000001',
    );
    await expect(page.getByRole('link', { name: 'Add a rule' })).toHaveAttribute(
      'href',
      '/admin/settings/penalties/rules/new',
    );
    await open(page, '/dev/settings/penalties?state=off');
    await expect(page.getByText(/Turn penalties on to add a rule\./)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add a rule' })).toHaveCount(0);
  });

  test('[PTS-10-k][PTS-10-r][US-1112] the rule form, grouped: name, reason, for, what counts, when, each miss and the max', async ({
    page,
  }) => {
    await open(page, '/dev/settings/penalties/rule');
    await expect(page.getByRole('heading', { name: 'Folder home', level: 1 })).toBeAttached();
    const form = page.getByRole('form', { name: 'Penalty rule' });
    await expect(form.getByLabel('Name')).toHaveValue('Folder home');
    await expect(form.getByRole('button', { name: /^Reason/ })).toContainText(
      'Homework folder not home',
    );
    await expect(form.getByRole('checkbox', { name: 'Maya' })).toBeChecked();
    await expect(form.getByRole('checkbox', { name: 'Leo' })).not.toBeChecked();
    await expect(form.getByRole('radio', { name: 'Chosen items' })).toBeChecked();
    await expect(form.getByRole('checkbox', { name: /Homework folder home/ })).toBeChecked();
    await expect(form.locator('label', { hasText: 'Homework folder home' })).toContainText(
      'school days',
    );
    // Only Maya's chores are listed while only Maya is chosen.
    await expect(form.locator('input[name="choreId"]')).toHaveCount(2);
    await expect(form.getByLabel('Each miss adds')).toHaveValue('1');
    await expect(form.getByLabel('Max owed')).toHaveValue('10');
    const amount = form.locator('.fw-group__foot', { hasText: 'from the reason' });
    await expect(amount).toContainText('Money, from the reason.');
    await expect(amount).toContainText(
      'A skipped or covered day, a day off or a no-school day adds nothing.',
    );
    await expect(amount).toContainText('Mark done on time on a missed day takes its $1 back.');
    await expect(amount).toContainText(
      'After the end date nothing is added; what’s owed stays until it’s paid or paid back.',
    );
    await form.getByText('A tag', { exact: true }).click();
    await expect(form.getByRole('button', { name: /^Tag/ })).toBeVisible();
    await form.getByText('All their items', { exact: true }).click();
    await expect(
      form.getByText('Every chore of theirs counts. A task is never missed.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveAttribute(
      'form',
      'penalty-rule',
    );
    // Add a rule: a reason fills in the name and the amount, in its unit.
    await open(page, '/dev/settings/penalties/rule?state=new');
    await expect(page.getByRole('heading', { name: 'Add a rule', level: 1 })).toBeAttached();
    const add = page.getByRole('form', { name: 'Penalty rule' });
    await add.getByRole('button', { name: /^Reason/ }).click();
    const pick = page.getByRole('dialog', { name: 'Reason' });
    await pick.locator('label.fw-checkrow', { hasText: 'Screen time after bedtime' }).click();
    await pick.getByRole('button', { name: 'Done' }).click();
    await expect(add.getByLabel('Name')).toHaveValue('Screen time after bedtime');
    await expect(add.getByLabel('Each miss adds')).toHaveValue('20');
    await expect(add.locator('.fw-group__foot', { hasText: 'from the reason' })).toContainText(
      'Points, from the reason.',
    );
  });

  test('[PTS-10-k][US-1112] Maya’s Penalties: a rule’s misses with Record paid, and its history rows tagged Rule', async ({
    page,
  }) => {
    await open(page, '/dev/members?page=member&penalties=1');
    const pen = page.getByRole('dialog', { name: 'Maya’s penalties' });
    const rule = pen.getByRole('list', { name: 'What Maya owes' }).locator('[data-rule]');
    await expect(rule).toContainText('Folder home');
    await expect(rule).toContainText('$2');
    await expect(rule).toContainText(
      '$1 a missed school day · max $10 · Oct 12 to Dec 27 · missed Tue and Wed',
    );
    await rule.getByRole('button', { name: 'Record paid for Folder home' }).click();
    await expect(
      page
        .getByRole('dialog', { name: 'Record paid' })
        .getByRole('form', { name: 'Record paid for Folder home' })
        .getByLabel('Paid'),
    ).toHaveValue('2.00');
    await page
      .getByRole('dialog', { name: 'Record paid' })
      .getByRole('button', { name: 'Cancel' })
      .click();
    const history = pen.getByRole('list', { name: 'Maya’s penalties' }).getByRole('listitem');
    const misses = history.filter({ hasText: 'Folder home, missed' });
    await expect(misses).toHaveCount(2);
    await expect(misses.first()).toContainText('Yesterday · Rule');
    await expect(misses.first()).toContainText('+$1 owed');
    await expect(misses.nth(1)).toContainText('Tue, Oct 13 · Rule');
  });

  test('[PTS-10-k] the points register shows a rule’s miss, naming its rule', async ({ page }) => {
    await open(page, '/dev/rewards/points?penalties=1&type=penalty');
    const row = page.locator('li.fw-ledger', { hasText: 'Bed by 8, missed Saturday' });
    await expect(row).toContainText('rule Bed by 8');
    await expect(row).toContainText('−5');
  });

  test('[PTS-10-n] Maya’s Penalties: Take back on each rule miss not taken back, under ⋯', async ({
    page,
  }) => {
    await open(page, '/dev/members?page=member&penalties=1');
    const misses = page
      .getByRole('dialog', { name: 'Maya’s penalties' })
      .getByRole('list', { name: 'Maya’s penalties' })
      .getByRole('listitem')
      .filter({ hasText: 'Folder home, missed' });
    await expect(misses).toHaveCount(2);
    for (const row of await misses.all()) {
      await expect(
        row.getByRole('button', { name: /^More for Folder home, missed/ }),
      ).toBeVisible();
    }
  });

  test('[PTS-10-o][PTS-10-p][PTS-10-r] the rule page: Stop now, and Remove only while it has added nothing, each asking first', async ({
    page,
  }) => {
    await open(page, '/dev/settings/penalties/rule');
    // One way back, ‹ Penalties in the form bar: no ‹ Settings crumb above it.
    await expect(page.locator('.fw-crumb')).toHaveCount(0);
    const stop = page.getByRole('button', { name: /^Stop now/ });
    await expect(stop).toBeVisible();
    await expect(page.getByRole('button', { name: /^Remove the rule/ })).toHaveCount(0);
    // The phone shows Stop or remove under the form, the laptop beside it: one of them is shown.
    await expect(
      page
        .getByText('It has added 2 misses, so it can’t be removed; stop it instead.')
        .filter({ visible: true }),
    ).toBeVisible();
    await stop.click();
    const ask = page.getByRole('dialog', { name: 'Stop Folder home?' });
    await expect(ask).toContainText('A stopped rule can’t be started again.');
    await expect(ask.getByRole('button', { name: 'Stop now' })).toBeVisible();
    await ask.getByRole('button', { name: 'Cancel' }).click();
    await open(page, '/dev/settings/penalties/rule?rule=bed');
    await expect(page.getByRole('button', { name: /^Remove the rule/ })).toBeVisible();
    await open(page, '/dev/settings/penalties/rule?state=stopped');
    await expect(page.getByText(/^Stopped Nov 19\. It adds nothing more/)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Stop now/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    // A stopped rule says why it can't be saved once, not that penalties are off.
    await expect(page.getByText('Penalties are off', { exact: false })).toHaveCount(0);
  });
});

// [PTS-11] Penalties paid back through a goal (WP-122, D-154, D-158), as the approved mockup draws them:
// the board's goal card and Owes card (?penalties=payback, ?penalties=paused); the rule form's Paid back
// by; Settings' rule lines; Maya's Penalties; the register's Penalty payback type. On the preview,
// e2e/tests/penalty-paybacks.spec.ts links a rule to a goal and wins a week in the database (PTS-11-m).
test.describe('the board: paid back through a goal', () => {
  test('[PTS-11-l][US-1113] the goal card says what a won week pays back, and the Owes card how to win it back, in board-size text', async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=payback');
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
    const goal = page.locator('[data-goal="g-folder"]');
    const line = goal.locator('.fw-goal__payback');
    await expect(line).toHaveText('A won week pays back $1 of the $2 Maya owes for Folder home');
    await expect(line).not.toHaveAttribute('data-paused');
    const foot = page.getByRole('region', { name: 'Owes' }).locator('.fw-today__owes-foot');
    await expect(foot).toHaveText('Win a Folder home week: pays back $1');
    for (const el of [line, foot]) {
      const px = await el.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(px, `the payback's line is ${px}px`).toBeGreaterThanOrEqual(28);
    }
    const axe = await new AxeBuilder({ page })
      .include('.fw-goal__payback')
      .include('.fw-today__owes-foot')
      .analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });

  test('[PTS-11-l][US-1113] with nothing owed the payback is paused: "Nothing owed · payback paused", and no Owes card', async ({
    page,
  }) => {
    await open(page, '/dev/board?penalties=paused');
    await expect(people(page).locator('[data-owes]')).toHaveCount(0);
    await people(page).getByRole('button', { name: 'Maya', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Maya', level: 2 })).toBeVisible();
    const line = page.locator('[data-goal="g-folder"] .fw-goal__payback');
    await expect(line).toHaveText('Nothing owed · payback paused');
    await expect(line).toHaveAttribute('data-paused', 'true');
    await expect(page.getByRole('region', { name: 'Owes' })).toHaveCount(0);
    const px = await line.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(px, `the paused line is ${px}px`).toBeGreaterThanOrEqual(28);
    const axe = await new AxeBuilder({ page }).include('.fw-goal__payback').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe('the admin app: paid back through a goal', () => {
  // A phone, where a member's Penalties is a row that opens a sheet.
  test.use({ viewport: { width: 390, height: 844 } });
  test('[PTS-11-k][US-1113] the rule form: Paid back by, a goal of its people or the family, each win pays back, and its state', async ({
    page,
  }) => {
    await open(page, '/dev/settings/penalties/rule');
    const form = page.getByRole('form', { name: 'Penalty rule' });
    await expect(form.getByRole('heading', { name: 'Paid back by', level: 2 })).toBeVisible();
    const goal = form.getByRole('button', { name: /^Goal or reward/ });
    await expect(goal).toContainText('Folder home every school day · each week');
    // Maya's goals and the family's; not Leo's.
    await goal.click();
    const goals = page.getByRole('dialog', { name: 'Goal or reward' });
    await expect(goals.getByRole('radio')).toHaveCount(3);
    await expect(goals.locator('.fw-checkrow')).toHaveText([
      'Not paid back',
      'Folder home every school day · each week',
      'Pizza night',
    ]);
    await goals.getByRole('button', { name: 'Done' }).click();
    await expect(form.getByLabel('Each win pays back')).toHaveValue('1');
    await expect(
      form.getByText(
        'Never more than is owed. The goal keeps its own prize; only the payback pauses.',
      ),
    ).toBeVisible();
    await expect(form.locator('.fw-rule__state')).toHaveText(
      'Paying back. Maya owes $2; the next week won pays back $1.',
    );
    await goal.click();
    await page.getByRole('dialog', { name: 'Goal or reward' }).getByText('Not paid back').click();
    await page
      .getByRole('dialog', { name: 'Goal or reward' })
      .getByRole('button', { name: 'Done' })
      .click();
    await expect(form.getByLabel('Each win pays back')).toHaveCount(0);
    // Leo's rule in points, with nothing owed: paused.
    await open(page, '/dev/settings/penalties/rule?rule=bed');
    const bed = page.getByRole('form', { name: 'Penalty rule' });
    await expect(bed.getByLabel('Each win pays back')).toHaveValue('5');
    await expect(bed.locator('.fw-rule__state')).toHaveText(
      'Leo owes nothing: payback paused, “Nothing owed”. It starts again on the next miss.',
    );
    await expect(bed.locator('.fw-rule__state')).toHaveAttribute('data-paused', 'true');
    const axe = await new AxeBuilder({ page }).include('.fw-rule').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  });

  test("[PTS-11-k][US-1113] Settings: each rule's line says what a win pays back, or that it is paused", async ({
    page,
  }) => {
    await open(page, '/dev/settings/penalties');
    const rules = page.getByRole('list', { name: 'Penalty rules' }).getByRole('listitem');
    await expect(rules.first().locator('.fw-penalty__status')).toHaveText(
      'Maya owes $2 · paid back $1 a week won',
    );
    await expect(rules.nth(1).locator('.fw-penalty__status')).toHaveText(
      'Nothing owed · payback paused',
    );
    await expect(rules.nth(1).locator('.fw-penalty__status')).toHaveAttribute(
      'data-paused',
      'true',
    );
  });

  test('[PTS-11-k][US-1113] Maya’s Penalties: the rule’s payback line, and a won week in the history tagged Payback', async ({
    page,
  }) => {
    await open(page, '/dev/members?page=member&penalties=payback');
    const pen = page.getByRole('dialog', { name: 'Maya’s penalties' });
    const rule = pen.getByRole('list', { name: 'What Maya owes' }).locator('[data-rule]');
    await expect(rule.locator('.fw-penalty__payback')).toHaveText(
      'Paid back $1 for each week won of Folder home every school day',
    );
    const history = pen.getByRole('list', { name: 'Maya’s penalties' }).getByRole('listitem');
    await expect(history.filter({ hasText: 'week won' })).toHaveCount(1);
    await expect(history.filter({ hasText: 'week won' })).toContainText(
      'Folder home every school day, week won',
    );
    await expect(history.filter({ hasText: 'week won' })).toContainText('Payback');
    await expect(history.filter({ hasText: 'week won' })).toContainText('−$1 owed');
  });

  test('[PTS-11-k] the points register has a Penalty payback type', async ({ page }) => {
    await open(page, '/dev/rewards/points?penalties=1&type=penalty_payback');
    await expect(page.locator('.fw-register .fw-kind')).toHaveText(['Penalty payback']);
    const row = page.locator('li.fw-ledger', { hasText: 'Week won: Bed by 8 all week' });
    await expect(row).toContainText('goal Bed by 8 all week');
    await expect(row).toContainText('+5');
  });
});
