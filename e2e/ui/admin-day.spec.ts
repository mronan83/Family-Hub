import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './test';
import { foldOf, unfold } from '../support/fold';

// [CHR-05][CHR-06][CHR-08][CHR-14] A parent's day and My tasks (WP-12) on /dev/admin: a made-up family,
// no database. The pages' layout, words and buttons on a phone and a laptop, in Day and Evening. The
// same pages run signed in against the database in e2e/tests/admin-day.spec.ts. [NFR-13] On the redesign
// (WP-133, D-165): a row's circle, its ⋯, Who did it?, Select, and the day's title with its ring.

async function contrastOk(page: Page) {
  // [D-110] Read once nothing is fading: Who did it?'s Done fades from its disabled look as a person
  // is ticked, and in WebKit axe read it mid-fade at 2.39:1 (WP-137's CI, a race in this test).
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`))).toEqual(
    [],
  );
}

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });

    for (const theme of ['day', 'evening'] as const) {
      for (const view of [
        'today',
        'my',
        'today&sheet=who',
        'today&sheet=more',
        'today&sheet=select',
      ] as const) {
        test(`[CHR-14][NFR-11][NFR-16-x] ${view} fits ${device} in ${theme}: no sideways scroll, 44 px buttons, AA contrast`, async ({
          page,
        }) => {
          await page.goto(`/dev/admin?view=${view}&theme=${theme}&notice=1`);
          if (view.includes('sheet=') && !view.endsWith('select')) {
            await expect(page.locator('dialog[open]')).toBeVisible();
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          const small = await page.evaluate(() =>
            [...document.querySelectorAll('main button, main summary, main a.fw-done')]
              // Shown ones: the menu's own buttons wait, hidden, behind Menu (WP-51); a closed
              // sheet's, and what Select hides, aren't on the page.
              .filter(
                (b) =>
                  b.getClientRects().length > 0 &&
                  getComputedStyle(b).visibility !== 'hidden' &&
                  b.getBoundingClientRect().height < 44,
              )
              .map((b) => b.getAttribute('aria-label') ?? b.textContent),
          );
          expect(small).toEqual([]);
          await contrastOk(page);
        });
      }
    }
  });
}

test('[CHR-05][NFR-13-h] waiting check-offs come first, each to approve or send back, a late one marked; nowhere else', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  const waiting = page.getByRole('list', { name: 'Waiting for you' });
  await expect(waiting.getByRole('listitem')).toHaveCount(2);
  await expect(waiting.getByRole('button', { name: 'Approve Homework' })).toBeVisible();
  await expect(waiting.getByRole('button', { name: 'Send Homework back' })).toBeVisible();
  await expect(waiting.getByRole('listitem').nth(1)).toContainText(
    'After its day: check it was really done',
  );
  // Waiting items offer nothing else.
  await expect(waiting.getByRole('button', { name: /Uncheck|Skip|Mark|More/ })).toHaveCount(0);
  // [NFR-13-h] Approve and Send back are only there (D-164 (5)): Homework in its part goes up to it.
  const day = page.getByRole('region', { name: 'Today' });
  await expect(day.getByRole('button', { name: /^(Approve|Send)/ })).toHaveCount(0);
  await expect(day.getByRole('link', { name: /^Homework.* waits for you$/ })).toHaveAttribute(
    'href',
    '#waiting-heading',
  );
  await expect(day.getByRole('button', { name: /^More for Homework/ })).toHaveCount(0);
});

test('[CHR-06][CHR-12][NFR-13-e] the day by part of day, overdue tasks first; each circle does what fits its state', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  const day = page.getByRole('region', { name: 'Today' });
  // [NFR-18] Each part a fold (WP-97); Morning, all done, folded until opened.
  await expect(day.locator('.fw-group--fold > details > summary h2')).toHaveText([
    'Overdue',
    'Morning',
    'After school',
    'Evening',
    'Anytime',
  ]);
  await unfold(foldOf(page, 'Morning'));
  // Each person's own item names them (D-47). An open one's circle marks it done, a done one's
  // unchecks it, a skipped one's puts it back (D-165 (1)).
  const reading = day.getByRole('button', { name: 'Mark Reading, 20 minutes (Leo) done' });
  await expect(reading).toHaveAttribute('value', /^done:/);
  await expect(day.getByRole('button', { name: 'Uncheck Make bed (Maya)' })).toHaveAttribute(
    'value',
    /^uncheck:/,
  );
  await expect(day.getByRole('button', { name: 'Put Take out the bins back' })).toHaveAttribute(
    'value',
    /^unskip:/,
  );
  // A shared item's circle asks who did it, so it sends nothing itself.
  const dog = day.getByRole('button', { name: 'Mark Feed the dog done' });
  await expect(dog).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(dog).not.toHaveAttribute('value', /.+/);
  await expect(day.getByRole('listitem').filter({ hasText: 'Return library books' })).toContainText(
    'Overdue',
  );
  // A task due today is open, not overdue.
  await expect(day.getByRole('listitem').filter({ hasText: 'Call the plumber' })).toContainText(
    'Open',
  );
});

test('[CHR-06][NFR-13-g] a row’s ⋯ holds what the circle doesn’t: Skip, Uncheck, Put back', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  const day = page.getByRole('region', { name: 'Today' });
  for (const [title, label, action] of [
    ['Return library books', 'Return library books', 'Skip Return library books'],
    ['Set the table', 'Set the table', 'Uncheck Set the table'],
    ['Take out the bins', 'Take out the bins', 'Put Take out the bins.* back'],
  ] as const) {
    await day.getByRole('button', { name: new RegExp(`^More for ${label}`) }).click();
    const sheet = page.getByRole('dialog', { name: title });
    await expect(sheet).toBeVisible();
    const button = sheet.getByRole('button', { name: new RegExp(`^${action}`) });
    await expect(button).toBeVisible();
    await expect(sheet.getByRole('button', { name: /^(Skip|Uncheck|Put) / })).toHaveCount(1);
    await sheet.getByRole('button', { name: 'Close' }).click();
    await expect(sheet).toBeHidden();
  }
});

test('[CHR-08][NFR-13-i] Select: tick boxes on done items only; Not actually done unchecks the ticked ones', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  await unfold(foldOf(page, 'Morning'));
  const ticks = page.getByRole('checkbox', { name: /^Select / });
  // Not until Select.
  await expect(ticks.first()).toBeHidden();
  await expect(page.getByRole('button', { name: 'Not actually done' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(ticks).toHaveCount(4);
  for (const name of [
    'Select Make bed (Maya)',
    'Select Make bed (Leo)',
    'Select Brush teeth (Maya)',
    'Select Set the table',
  ]) {
    await expect(page.getByRole('checkbox', { name, exact: true })).toBeAttached();
  }
  // While selecting, no circle or ⋯ is shown.
  await expect(page.getByRole('button', { name: /^Uncheck Set the table/ })).toBeHidden();
  await expect(page.getByRole('button', { name: /^More for Set the table/ })).toBeHidden();
  const bar = page.getByRole('region', { name: 'Select' });
  const send = bar.getByRole('button', { name: 'Not actually done' });
  await expect(send).toBeDisabled();
  await page.getByRole('checkbox', { name: /^Select Set the table/ }).check({ force: true });
  await expect(bar).toContainText('1 selected');
  await expect(send).toBeEnabled();
  await expect(send).toHaveAttribute('form', 'day-parts');
  await expect(send).toHaveAttribute('value', 'batch');
  // Done leaves Select, its ticks cleared.
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Uncheck Set the table/ })).toBeVisible();
});

test('[CHR-09][CHR-06][NFR-13-f] a shared item’s circle asks who did it: its people first, anyone allowed', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  await page.getByRole('button', { name: 'Mark Feed the dog done' }).click();
  const who = page.getByRole('dialog', { name: 'Who did it?' });
  await expect(who).toBeVisible();
  const boxes = who.getByRole('checkbox');
  await expect(boxes).toHaveCount(4);
  await expect(who.locator('.fw-cell__title')).toHaveText(['Maya', 'Alex', 'Leo', 'Sam']);
  // Done is off until someone is ticked; it sends Feed the dog as done, for those ticked.
  const done = who.getByRole('button', { name: 'Mark Feed the dog done' });
  await expect(done).toBeDisabled();
  await who.getByText('Leo', { exact: true }).click();
  await expect(done).toBeEnabled();
  await expect(done).toHaveAttribute('value', /^done:/);
  await expect(boxes.nth(2)).toHaveAttribute('name', /^by:/);
  await contrastOk(page);
  // Cancel changes nothing, and its ticks are gone next time.
  await who.getByRole('button', { name: 'Cancel' }).click();
  await expect(who).toBeHidden();
  await page.getByRole('button', { name: 'Mark Feed the dog done' }).click();
  await expect(who.getByRole('checkbox', { checked: true })).toHaveCount(0);
});

test('[NFR-13-j] the day’s title: the day, its date and count, the ring, ‹ › and Today', async ({
  page,
}) => {
  await page.goto('/dev/admin');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today');
  const line = await page.locator('#day-date').textContent();
  expect(line).toMatch(/^\w+day, \w+ \d+ · \d+ of \d+ done$/);
  // The ring says the same as the line, for a screen reader.
  await expect(page.getByRole('img', { name: line!.split(' · ')[1]! })).toBeVisible();
  const days = page.getByRole('navigation', { name: 'Days' });
  await expect(days.getByRole('link', { name: 'Day before' })).toHaveAttribute(
    'href',
    /^\/admin\/today\?date=\d{4}-\d{2}-\d{2}$/,
  );
  await expect(days.getByRole('link', { name: 'Day after' })).toBeVisible();
  await expect(days.getByRole('link', { name: 'Today', exact: true })).toHaveCount(0);
  // On another day, Today comes back.
  await page.goto('/dev/admin?ontime=after');
  await expect(days.getByRole('link', { name: 'Today', exact: true })).toHaveAttribute(
    'href',
    '/admin/today',
  );
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Today');
});

test('[CHR-08] after “Not actually done”, the notice offers Undo', async ({ page }) => {
  await page.goto('/dev/admin?notice=1');
  const notice = page.getByRole('status');
  await expect(notice).toContainText('Unchecked 2 items. Their points are taken back.');
  await expect(notice.getByRole('button', { name: 'Undo' })).toBeVisible();
});

test('[CHR-14][US-316][NFR-13-m] My tasks: overdue, today’s, then coming up; the circle credits me; quick add', async ({
  page,
}) => {
  await page.goto('/dev/admin?view=my');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Overdue',
    'Today',
    'Coming up',
  ]);
  await expect(page.getByRole('list', { name: 'Overdue' })).toContainText('Book the dentist');
  await expect(page.getByRole('list', { name: 'Today' })).toContainText('Feed the dog');
  await unfold(foldOf(page, 'Coming up'));
  await expect(page.getByRole('list', { name: 'Coming up' })).toContainText(
    'Pay the school trip fee',
  );
  // One tap: no Who did it? in My tasks, no ⋯, and nothing a parent does for others (skip, approve).
  const dog = page.getByRole('button', { name: 'Mark Feed the dog done' });
  await expect(dog).toHaveAttribute('value', /^done:/);
  await expect(dog).not.toHaveAttribute('aria-haspopup', /.+/);
  await expect(page.getByRole('button', { name: /^More for / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Skip|Approve)/ })).toHaveCount(0);
  // Its bell stays (WP-40).
  await expect(page.getByRole('button', { name: /^Remind me about / }).first()).toBeVisible();
  const add = page.getByRole('form', { name: 'Quick add' });
  await expect(add.getByLabel('Add a task for today')).toHaveAttribute('maxlength', '80');
  await expect(add.getByRole('button', { name: 'Add' })).toBeVisible();
});

test('[CHR-14] a sign-in not linked to anyone is told how to link it', async ({ page }) => {
  await page.goto('/dev/admin?view=unlinked');
  await expect(page.getByRole('main')).toContainText('isn’t linked to anyone in the family yet');
  await expect(page.getByRole('link', { name: 'Members' }).last()).toHaveAttribute(
    'href',
    '/admin/members',
  );
});
