import { expect, pick, pickRow, test } from './test';

// [CHR-19][US-321] The chore form's school lunch choice (WP-61, D-86) on /dev/forms, with a made-up
// family and no database: choosing lunch days makes an item everyone's own, since each child has
// their own lunch, and the choice fits a phone. Saving and the plan are in e2e/tests/chores.spec.ts.

test.use({ viewport: { width: 390, height: 844 } });

test('[CHR-19][CHR-01-a] lunch days make an item everyone’s own, and fit a phone', async ({
  page,
}) => {
  await page.goto('/dev/forms?form=chore');
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
  const form = page.getByRole('form', { name: 'Add an item' });
  const people = form.getByRole('group', { name: 'Who it’s for' });
  for (const i of [0, 1]) {
    await people.locator('label').nth(i).click();
    await expect(people.getByRole('checkbox').nth(i)).toBeChecked();
  }
  const anyOne = form.getByRole('radio', { name: 'Any one of them' });
  await form
    .locator('label', { has: page.getByRole('radio', { name: 'Any one of them' }) })
    .click();
  await expect(anyOne).toBeChecked();

  const lunch = pickRow(form, 'School lunch');
  await expect(lunch).toContainText('Any day');
  await pick(page, form, 'School lunch', 'Days they bring lunch');
  await expect(lunch).toContainText('Days they bring lunch');
  // Each child has their own lunch: the question goes, and the form sends everyone's own.
  await expect(anyOne).toHaveCount(0);
  await expect(form).toContainText('because each child has their own lunch');
  await expect(form.locator('input[type=hidden][name=assignment]')).toHaveValue('each');

  // Back to any day: the choice is open again.
  await pick(page, form, 'School lunch', 'Any day');
  await expect(form.getByRole('radio', { name: 'Any one of them' })).toBeEnabled();

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect((await lunch.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
