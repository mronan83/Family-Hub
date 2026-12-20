import AxeBuilder from '@axe-core/playwright';
import { expect, sheetsSettled, test, type Page, type Request } from './test';

// [SCH-01][SCH-02][D-170 (7)] School and a school year's page on the redesign (WP-137), on their /dev
// pages as the approved mockup draws them: made-up family, no database, Thursday, Oct 15, 2026.
// School: Today for each child, School years as rows that open the year, + opening Add a school year as
// a sheet, Archived a row that opens a sheet, Lunch changes a row with its time. A year: its timeline,
// Breaks and days off and Terms with + and ⋯, Who follows it as faces that apply as tapped, Dates and
// name rows to the year's form, Archive a red row that asks first, Restore at once. On the preview,
// e2e/tests/school.spec.ts saves through these sheets into the database.

const MAYA = 'f1000000-0000-4000-8000-000000000001';
const LEO = 'f1000000-0000-4000-8000-000000000002';

async function open(page: Page, url: string) {
  await page.goto(url);
  // [D-110] React has hydrated the page: its handlers are live.
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}

/** A server action's POST: what a form sends. */
const isAction = (r: Request) => r.method() === 'POST' && Boolean(r.headers()['next-action']);

const sheet = (page: Page, name: string) => page.getByRole('dialog', { name });

test('[SCH-01-a] School: Today for each child, the years as rows, + and Add a school year as a sheet, Archived and Lunch changes as rows', async ({
  page,
}) => {
  await open(page, '/dev/school');
  await expect(page.getByRole('heading', { name: 'School year', level: 1 })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'School year' }).getByRole('link', { name: 'Settings' }),
  ).toHaveAttribute('href', '/admin/settings');

  await test.step('Today for each child, with the year they follow', async () => {
    const today = page.getByRole('list', { name: 'Today for each member' });
    await expect(page.getByRole('heading', { name: 'Today, Thu, Oct 15' })).toBeVisible();
    await expect(today.getByRole('listitem')).toHaveText([
      /Maya\s*School day · Lincoln 2026–27/,
      /Leo\s*School day · Lincoln 2026–27/,
    ]);
  });

  await test.step('School years as rows that open the year; Archived a row that opens a sheet', async () => {
    const years = page.getByRole('list', { name: 'School years', exact: true });
    const year = years.getByRole('link', { name: 'Open Lincoln 2026–27' });
    await expect(year).toContainText('Default');
    await expect(year).toContainText('Wed, Aug 26 to Fri, Jun 11 · Lincoln Elementary');
    await expect(year).toHaveAttribute('href', '/dev/school?page=year');
    const archived = years.getByRole('button', { name: /Archived/ });
    await expect(archived).toContainText('Lincoln 2025–26');
    await archived.click();
    const box = sheet(page, 'Archived');
    await expect(box.getByRole('list', { name: 'Archived school years' })).toContainText(
      'Lincoln 2025–26',
    );
    await expect(box.getByRole('link', { name: 'Open Lincoln 2025–26' })).toBeVisible();
    await sheetsSettled(page);
    await box.getByRole('button', { name: 'Close' }).click();
    await expect(box).toBeHidden();
  });

  await test.step('+ in the page bar and on the heading open Add a school year as a sheet', async () => {
    const plus = page.getByRole('link', { name: 'Add a school year' });
    await expect(plus).toHaveCount(2);
    for (const i of [0, 1]) {
      await plus.nth(i).click();
      await expect(page).toHaveURL(/[?&]open=add/);
      const add = sheet(page, 'Add a school year');
      const form = add.getByRole('form', { name: 'Add a school year' });
      await expect(form.getByLabel('Name', { exact: true })).toBeVisible();
      await expect(form.getByLabel('School', { exact: true })).toBeVisible();
      await expect(form.getByLabel('First day')).toBeVisible();
      await expect(form.getByLabel('Last day')).toBeVisible();
      await expect(form.getByRole('switch', { name: /Default/ })).toBeChecked();
      // Add on the sheet's bar, Cancel at its start.
      await expect(add.getByRole('button', { name: 'Add school year' })).toHaveAttribute(
        'form',
        'school-year-form',
      );
      await sheetsSettled(page);
      await add.getByRole('button', { name: 'Cancel' }).click();
      await expect(page).not.toHaveURL(/open=add/);
      await expect(add).toHaveCount(0);
    }
  });

  await test.step('Lunch changes a row with its time, opening its sheet with Save', async () => {
    const row = page.getByRole('link', { name: /Today’s lunch can change until/ });
    await expect(row).toContainText('8:00 am');
    await row.click();
    const lunch = sheet(page, 'Lunch changes');
    await expect(lunch.getByLabel('Today’s lunch can change until')).toHaveValue('08:00');
    await expect(lunch.getByRole('button', { name: 'Save the cut-off' })).toHaveAttribute(
      'form',
      'lunch-form',
    );
    await expect(lunch).toContainText('A parent can change any day on Meals.');
  });

  await test.step('with no school year yet: a line that says so, no Archived row', async () => {
    await open(page, '/dev/school?state=empty');
    const years = page.getByRole('list', { name: 'School years', exact: true });
    await expect(years).toContainText('None yet.');
    await expect(years.getByRole('button', { name: /Archived/ })).toHaveCount(0);
  });
});

test('[SCH-01-b] a school year: its timeline, days off and terms with + and ⋯ Remove, faces that apply as tapped, Dates and name rows, Archive asking first, Restore at once', async ({
  page,
}) => {
  const sent: Request[] = [];
  page.on('request', (r) => {
    if (isAction(r)) sent.push(r);
  });
  await open(page, '/dev/school?page=year');
  await expect(page.getByRole('heading', { name: 'Lincoln 2026–27', level: 1 })).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Lincoln 2026–27' })
      .getByRole('link', { name: 'School years' }),
  ).toHaveAttribute('href', '/dev/school');

  await test.step('the timeline: its counts and its key', async () => {
    await expect(page.getByTestId('day-counts')).toContainText('school days');
    await expect(page.getByRole('list', { name: 'Key' })).toContainText('Break');
  });

  await test.step('Breaks and days off: rows, + opens Add a day off, Kind as rows with a check', async () => {
    const list = page.getByRole('list', { name: 'Breaks and days off' });
    await expect(list.getByRole('listitem')).toHaveText([
      /Teacher day\s*Teacher day · Fri, Oct 23/,
      /Thanksgiving break\s*Break · Wed, Nov 25 to Fri, Nov 27/,
    ]);
    await expect(page.getByText('4 days off · next: Teacher day, Fri, Oct 23')).toBeVisible();
    await page.getByRole('link', { name: 'Add a day off' }).click();
    const add = sheet(page, 'Add a day off');
    const form = add.getByRole('form', { name: 'Add a day off' });
    await expect(form.getByRole('radio', { name: 'Break' })).toBeChecked();
    await form.getByText('Snow day', { exact: true }).click();
    await expect(form.getByRole('radio', { name: 'Snow day' })).toBeChecked();
    await expect(form.getByRole('radio', { name: 'Break' })).not.toBeChecked();
    await expect(form.getByLabel('Name')).toBeVisible();
    await expect(form.getByLabel('From')).toBeVisible();
    await expect(form.getByLabel('To (optional)')).toBeVisible();
    await expect(add.getByRole('button', { name: 'Add day off' })).toHaveAttribute(
      'form',
      'day-off-form',
    );
    await sheetsSettled(page);
    await add.getByRole('button', { name: 'Cancel' }).click();
    await expect(add).toHaveCount(0);
  });

  await test.step('a day off’s ⋯: what it is, and Remove in red that acts only from there', async () => {
    await page.getByRole('button', { name: 'More for Thanksgiving break' }).click();
    const more = sheet(page, 'Thanksgiving break');
    await expect(more).toContainText('Break · Wed, Nov 25 to Fri, Nov 27');
    await expect(more).toContainText('Those days count as school days again.');
    const remove = more.getByRole('button', { name: 'Remove Thanksgiving break' });
    await expect(remove).toBeVisible();
    await expect(remove.locator('xpath=..')).toHaveClass(/fw-cell--danger/);
    await sheetsSettled(page);
    await more.getByRole('button', { name: 'Close' }).click();
    await expect(more).toBeHidden();
  });

  await test.step('Terms: rows, + opens Add a term, each ⋯ holds Remove', async () => {
    const list = page.getByRole('list', { name: 'Terms' });
    await expect(list.getByRole('listitem')).toHaveText([
      /Fall\s*Aug 26 to Jan 15/,
      /Spring\s*Jan 19 to Jun 11/,
    ]);
    await page.getByRole('link', { name: 'Add a term' }).click();
    const add = sheet(page, 'Add a term');
    await expect(add.getByRole('form', { name: 'Add a term' }).getByLabel('Name')).toBeVisible();
    await expect(add.getByRole('button', { name: 'Add term' })).toHaveAttribute(
      'form',
      'term-form',
    );
    await sheetsSettled(page);
    await add.getByRole('button', { name: 'Cancel' }).click();
    await expect(add).toHaveCount(0);
    await page.getByRole('button', { name: 'More for Fall' }).click();
    await expect(
      sheet(page, 'Fall').getByRole('button', { name: 'Remove Fall', exact: true }),
    ).toBeVisible();
    await sheetsSettled(page);
    await sheet(page, 'Fall').getByRole('button', { name: 'Close' }).click();
    await expect(sheet(page, 'Fall')).toBeHidden();
  });

  await test.step('Dates and name: rows that open the year’s form in a sheet with Save', async () => {
    const rows = page.getByRole('list', { name: 'Dates and name' }).getByRole('link');
    await expect(rows).toHaveText([
      /Name\s*Lincoln 2026–27/,
      /School\s*Lincoln Elementary/,
      /First day\s*Aug 26, 2026/,
      /Last day\s*Jun 11, 2027/,
      /Default\s*On/,
    ]);
    await rows.nth(2).click();
    const edit = sheet(page, 'Dates and name');
    const form = edit.getByRole('form', { name: 'Edit school year' });
    await expect(form.getByLabel('Name', { exact: true })).toHaveValue('Lincoln 2026–27');
    await expect(form.getByLabel('First day')).toHaveValue('2026-08-26');
    await expect(form.getByRole('switch', { name: /Default/ })).toBeChecked();
    await expect(edit.getByRole('button', { name: 'Save changes' })).toHaveAttribute(
      'form',
      'school-year-form',
    );
    await sheetsSettled(page);
    await edit.getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toHaveCount(0);
  });

  await test.step('Archive: a red row that asks first in a sheet', async () => {
    const row = page.getByRole('button', { name: 'Archive Lincoln 2026–27…' });
    await expect(row.locator('xpath=..')).toHaveClass(/fw-cell--danger/);
    await row.click();
    const ask = sheet(page, 'Archive Lincoln 2026–27?');
    await expect(ask).toContainText('It stops applying.');
    await expect(
      ask.getByRole('button', { name: 'Archive Lincoln 2026–27', exact: true }),
    ).toBeVisible();
    await sheetsSettled(page);
    await ask.getByRole('button', { name: 'Cancel' }).click();
    await expect(ask).toBeHidden();
  });

  // Nothing above sent a form: opening, cancelling and closing sheets acts on nothing.
  expect(sent).toHaveLength(0);

  await test.step('Who follows it: faces that apply as tapped', async () => {
    const who = page.getByRole('form', { name: 'Who follows this school year' });
    await expect(who.getByRole('checkbox', { name: 'Maya' })).toBeChecked();
    await expect(who.getByRole('checkbox', { name: 'Leo' })).toBeChecked();
    const posted = page.waitForRequest(isAction);
    await who.getByText('Leo', { exact: true }).click();
    // The tap alone sends the form, as Save did: Maya still ticked, Leo not.
    const body = (await posted).postData() ?? '';
    expect(body).toContain(MAYA);
    expect(body).not.toContain(LEO);
  });

  await test.step('archived: Restore acts at once, with no sheet, and no Archive row', async () => {
    await open(page, '/dev/school?page=year&state=archived');
    await expect(page.getByText(/· Archived$/)).toBeVisible();
    const restore = page.getByRole('button', { name: 'Restore Lincoln 2026–27' });
    await expect(restore).toHaveAttribute('type', 'submit');
    await expect(restore).not.toHaveAttribute('aria-haspopup');
    await expect(page.getByRole('button', { name: /^Archive Lincoln/ })).toHaveCount(0);
  });
});

const PAGES = [
  ['School', '/dev/school'],
  ['Add a school year', '/dev/school?open=add'],
  ['Lunch changes', '/dev/school?open=lunch'],
  ['Archived', '/dev/school?open=archived'],
  ['a school year', '/dev/school?page=year'],
  ['Add a day off', '/dev/school?page=year&open=dayoff'],
  ['Add a term', '/dev/school?page=year&open=term'],
  ['a day off’s ⋯', '/dev/school?page=year&open=more'],
  ['Dates and name', '/dev/school?page=year&open=edit'],
  ['Archive', '/dev/school?page=year&open=archive'],
  ['an archived year', '/dev/school?page=year&state=archived'],
] as const;

// One test a page, so each stays well inside its time limit while the suite runs in parallel.
for (const [width, height, name] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height } });
    for (const theme of ['day', 'evening'] as const) {
      for (const [what, url] of PAGES) {
        test(`[NFR-15-d][SCH-01] ${what} fits ${name} in ${theme}: nothing sideways, 44 px, AA`, async ({
          page,
        }) => {
          await open(page, `${url}${url.includes('?') ? '&' : '?'}theme=${theme}`);
          await sheetsSettled(page);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          const small = await page.evaluate(() =>
            [
              ...document.querySelectorAll(
                'main a, main button, main input, dialog[open] a, dialog[open] button, dialog[open] input',
              ),
            ]
              .filter((b) => {
                const r = b.getBoundingClientRect();
                const type = (b as HTMLInputElement).type;
                return (
                  r.height > 0 &&
                  r.height < 44 &&
                  !['checkbox', 'radio', 'hidden'].includes(type) &&
                  !b.closest('.fw-shell')
                );
              })
              .map((b) => b.getAttribute('aria-label') ?? b.textContent),
          );
          expect(small, `${what}: controls under 44 px`).toEqual([]);
          const { violations } = await new AxeBuilder({ page })
            .withRules(['color-contrast'])
            .analyze();
          expect(
            violations.flatMap((v) => v.nodes.map((n) => `${n.target}: ${n.failureSummary}`)),
          ).toEqual([]);
        });
      }
    }
  });
}
