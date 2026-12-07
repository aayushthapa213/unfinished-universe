import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('page loads with a main landmark and no serious a11y violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main#content')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

test('lazy world chunk mounts a canvas after first paint in world mode', async ({ page }) => {
  // Headless Chromium reports a software renderer (lite by default); a saved 3D choice opts in.
  await page.addInitScript(() => {
    localStorage.setItem('uu:mode', 'world');
    sessionStorage.setItem('uu:intro', '1'); // seen: the intro has its own spec
  });
  await page.goto('/');
  await expect(page.locator('canvas')).toBeAttached();
});
