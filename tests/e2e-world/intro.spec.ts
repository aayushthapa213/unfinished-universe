import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// T8: the chapter 01 intro. STAGE4-SLICE acceptance checks 1 (skip from frame 1 lands at the end pose)
// and 9 (reduced motion: intro skipped), plus the deep-link and return-visit bypasses.
interface Chapter { slug: string }
const chapters = (JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as { chapters: Chapter[] }).chapters;
const PROJECTS = chapters.findIndex((c) => c.slug === 'projects');

type Xyz = [number, number, number];
type Hook = { camera(): Xyz; first(): Xyz | null; dwell(i: number): Xyz | null };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('uu:mode', 'world'));
});

async function openWorld(page: Page, url: string) {
  await page.goto(url);
  const webgl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!webgl2, 'No WebGL2 in this Chromium even with SwiftShader: world e2e skipped');
  await page.waitForFunction(() => !!(window as unknown as { __uuWorld?: unknown }).__uuWorld);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'world');
}

const camera = (page: Page) => page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.camera());
const dwell = (page: Page, i: number) => page.evaluate((i) => (window as unknown as { __uuWorld: Hook }).__uuWorld.dwell(i)!, i);
const intro = (page: Page) => page.evaluate(() => document.documentElement.dataset.intro ?? null);

/** Camera position once unchanged over three samples (360 ms). */
const settled = (page: Page) =>
  page.evaluate(async () => {
    const h = (window as unknown as { __uuWorld: Hook }).__uuWorld;
    let prev: Xyz | null = null;
    let still = 0;
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 120));
      const c = h.camera();
      still = prev && c.every((v, k) => Math.abs(v - prev![k]!) < 1e-4) ? still + 1 : 0;
      if (still >= 3) return c;
      prev = c;
    }
    throw new Error('camera did not settle');
  });

const expectNear = (a: Xyz, b: Xyz) => {
  for (let k = 0; k < 3; k++) expect(a[k]).toBeCloseTo(b[k]!, 3);
};

test('/ plays the intro: Skip intro is there from frame 1, scroll is locked, bars do not block it', async ({ page }) => {
  await openWorld(page, '/');
  expect(await intro(page)).toBe('on');
  const skip = page.getByRole('button', { name: 'Skip intro' });
  await expect(skip).toBeVisible();
  await skip.focus();
  await expect(skip).toBeFocused();
  // The letterbox is decoration: hidden from assistive tech, never the click target.
  const bars = page.locator('.letterbox');
  await expect(bars).toHaveAttribute('aria-hidden', 'true');
  expect(await bars.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  const box = (await skip.boundingBox())!;
  const top = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('button')?.textContent ?? '', [box.x + box.width / 2, box.y + box.height / 2]);
  expect(top).toBe('Skip intro');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  // Tab moves focus and does not end the intro.
  await page.keyboard.press('Tab');
  expect(await intro(page)).toBe('on');
});

test('check 1: Skip intro from frame 1 lands on the 01 dwell pose and hands the scroll back', async ({ page }) => {
  await openWorld(page, '/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.+/);
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  expectNear(await settled(page), (await dwell(page, 0)) as Xyz);
  // 01, not Discover: the URL and scroll position did not move.
  expect(await page.evaluate(() => location.hash)).not.toContain('discover');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('any scroll ends the intro at the end frame', async ({ page }) => {
  await openWorld(page, '/');
  await page.mouse.wheel(0, 100);
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.+/);
  expectNear(await settled(page), (await dwell(page, 0)) as Xyz);
});

test('the intro ends by itself within 12 s and the name is shown', async ({ page }) => {
  test.setTimeout(90_000);
  await openWorld(page, '/');
  const t0 = Date.now();
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.+/, { timeout: 40_000 });
  // The clock starts at the first rendered frame, which was before openWorld returned.
  expect(Date.now() - t0).toBeLessThan(12_500);
  expectNear(await settled(page), (await dwell(page, 0)) as Xyz);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.intro-meta')).toHaveText('Final-semester BCA student · Kathmandu, Nepal');
});

test('/#projects never plays the intro and loads on its dwell pose', async ({ page }) => {
  await openWorld(page, '/#projects');
  expect(await intro(page)).toBeNull();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  // T9: inside 06 the camera is framed on a gate sub-stop, so the first frame is the settled pose near the overview, not the overview itself.
  const first = (await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.first()))!;
  expectNear(first, (await settled(page)) as Xyz);
  expect(Math.abs(first[0] - (await dwell(page, PROJECTS))[0]!)).toBeLessThan(8);
});

test('check 9: reduced motion shows the end frame, no intro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWorld(page, '/');
  expect(await intro(page)).toBeNull();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  expectNear((await camera(page)) as Xyz, (await dwell(page, 0)) as Xyz);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
});

test('a second load in the same session skips the intro; Replay intro plays it again', async ({ page }) => {
  await openWorld(page, '/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as { __uuWorld?: unknown }).__uuWorld);
  expect(await intro(page)).toBeNull();
  expectNear((await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.first()))!, (await dwell(page, 0)) as Xyz);

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Replay intro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'on');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.+/);
});
