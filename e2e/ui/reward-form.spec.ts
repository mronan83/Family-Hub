import { expect, groupOf, pickRow, test } from './test';

// [PTS-03-d][D-167] The reward form as groups (WP-135) on /dev/forms?form=reward: Movie night, made
// up, no database. Name, In the shop and Picture as groups, a photo with Remove photo, Save in the
// form's bar, and Archive the last row, asking first. On a phone and a laptop. Saving a reward on the
// preview is in e2e/tests/rewards.spec.ts.

for (const [width, height, device] of [
  [390, 844, 'a phone'],
  [1280, 800, 'a laptop'],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });

    test(`[PTS-03-d] the reward form as groups, Archive the last row, on ${device}`, async ({
      page,
    }) => {
      await page.goto('/dev/forms?form=reward');
      await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
      const form = page.getByRole('form', { name: 'Edit Movie night' });
      await expect(form).toBeVisible();

      await test.step('Name', async () => {
        const name = groupOf(form, 'Name');
        await expect(name.getByRole('textbox', { name: 'Name' })).toHaveValue('Movie night');
        await expect(name.getByRole('textbox', { name: 'Description (optional)' })).toHaveValue(
          'Pick the film and the snacks',
        );
      });

      await test.step('In the shop', async () => {
        const shop = groupOf(form, 'In the shop');
        await expect(shop.getByLabel('Cost in points')).toHaveValue('300');
        await expect(shop.getByLabel('How many there are (optional)')).toHaveValue('');
        await expect(shop.getByLabel('How many there are (optional)')).toHaveAttribute(
          'placeholder',
          'Any',
        );
        await expect(shop.getByLabel('Times each child may ask in a week (optional)')).toHaveValue(
          '1',
        );
        const active = shop.getByRole('switch', { name: 'In the shop now' });
        await expect(active).toBeChecked();
        await shop.locator('label.fw-toggle', { has: page.getByRole('switch') }).click();
        await expect(active).not.toBeChecked();
        await expect(shop).toContainText('Leave How many blank for as many as are asked for.');
      });

      await test.step('Picture: the icon a row, the photo with Remove photo', async () => {
        const picture = groupOf(form, 'Picture');
        await expect(pickRow(picture, 'Icon')).toContainText('clapperboard');
        await expect(picture.getByRole('img', { name: 'Movie night' })).toBeVisible();
        const remove = picture.getByRole('button', { name: 'Remove photo' });
        await expect(remove).toHaveAttribute('form', 'reward-remove-photo');
        await expect(picture.getByText('A new photo (optional)')).toBeVisible();
      });

      await test.step('Save in the bar sends this form', async () => {
        const save = page.getByRole('button', { name: /^Save/ }).filter({ visible: true });
        await expect(save).toHaveCount(1);
        await expect(save).toHaveAttribute('form', 'reward-form');
      });

      await test.step('Archive is the last row, and asks first', async () => {
        const archive = page.getByRole('button', { name: /^Archive Movie night/ });
        await expect(page.locator('main .fw-formcol > :last-child')).toContainText(
          'Archive Movie night',
        );
        await archive.click();
        const sheet = page.getByRole('dialog', { name: 'Archive' });
        await expect(sheet).toContainText('It leaves the shop.');
      });
    });
  });
}
