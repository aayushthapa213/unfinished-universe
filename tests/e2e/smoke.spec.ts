import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('page loads with a main landmark and no serious a11y violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main#content')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

test('lazy world chunk mounts a canvas after first paint', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeAttached();
});
