import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// T6 DomStage: acceptance checks 2 (pixel stability in a dwell) and 6 (keyboard) in the world layout,
// plus the no-render-per-frame check and reduced motion.
interface Chapter { slug: string; progress: number; dwellStart: number; dwellEnd: number }
const layout = JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as { chapters: Chapter[] };
const chapters = layout.chapters;
const DISCOVER = chapters.findIndex((c) => c.slug === 'discover');
const block = (slug: string) => `#${slug}-section [data-anchor]`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('uu:mode', 'world');
    sessionStorage.setItem('uu:intro', '1'); // seen: the intro has its own spec
  });
});

async function openWorld(page: Page, url: string) {
  await page.goto(url);
  const webgl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!webgl2, 'No WebGL2 in this Chromium even with SwiftShader: world e2e skipped');
  await page.waitForFunction(() => !!(window as unknown as { __uuWorld?: unknown }).__uuWorld);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'world');
}

const toProgress = (page: Page, p: number) =>
  page.evaluate((p) => {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: p * range, behavior: 'instant' });
  }, p);

const progress = (page: Page) =>
  page.evaluate(() => window.scrollY / (document.documentElement.scrollHeight - window.innerHeight));

const opacity = (page: Page, slug: string) => page.locator(block(slug)).evaluate((el) => getComputedStyle(el).opacity);

/** Samples a block's rect on `n` consecutive animation frames. */
const sampleRects = (page: Page, sel: string, n: number) =>
  page.evaluate(
    ([sel, n]) =>
      new Promise<{ x: number; y: number }[]>((resolve) => {
        const el = document.querySelector(sel)!;
        const out: { x: number; y: number }[] = [];
        const tick = () => {
          const r = el.getBoundingClientRect();
          out.push({ x: r.x, y: r.y });
          if (out.length < n) requestAnimationFrame(tick);
          else resolve(out);
        };
        requestAnimationFrame(tick);
      }),
    [sel, n] as const,
  );

test('check 2: a dwell block holds within 1 px over 30 frames while wheel-scrolling inside the dwell', async ({ page }) => {
  await openWorld(page, '/');
  const c = chapters[DISCOVER]!;
  await toProgress(page, c.dwellStart + (c.dwellEnd - c.dwellStart) * 0.15);
  await expect.poll(() => opacity(page, 'discover')).toBe('1');
  await expect(page.locator(block('discover'))).toBeInViewport();
  await page.waitForTimeout(1500); // camera eases into the dwell pose

  // Wheel over empty world (right edge), not over the text plate.
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width - 10, vp.height / 2);
  const before = await progress(page);
  const rects = sampleRects(page, block('discover'), 30);
  for (let i = 0; i < 10; i++) {
    await page.mouse.wheel(0, 20);
    await page.waitForTimeout(16);
  }
  const samples = await rects;
  const after = await progress(page);
  expect(after, 'the wheel scrolled the page').toBeGreaterThan(before);
  expect(after, 'still inside the dwell').toBeLessThanOrEqual(c.dwellEnd);
  expect(samples).toHaveLength(30);
  const dx = Math.max(...samples.map((s) => s.x)) - Math.min(...samples.map((s) => s.x));
  const dy = Math.max(...samples.map((s) => s.y)) - Math.min(...samples.map((s) => s.y));
  expect(dx).toBeLessThanOrEqual(1);
  expect(dy).toBeLessThanOrEqual(1);
});

test('no React render per frame while scrolling through travel and dwell', async ({ page }) => {
  await openWorld(page, '/');
  await page.waitForTimeout(500);
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width - 10, vp.height / 2);
  const start = await page.evaluate(() => {
    const w = window as unknown as { __uuFrames: number; __uuRenders?: number };
    w.__uuFrames = 0;
    const tick = () => {
      w.__uuFrames++;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return w.__uuRenders ?? 0;
  });
  // From 01 through the travel into 02's dwell.
  for (let i = 0; i < 40; i++) {
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(25);
  }
  await page.waitForTimeout(800);
  const { frames, renders } = await page.evaluate(() => {
    const w = window as unknown as { __uuFrames: number; __uuRenders?: number };
    return { frames: w.__uuFrames, renders: w.__uuRenders ?? 0 };
  });
  expect(await progress(page)).toBeGreaterThan(chapters[0]!.dwellEnd);
  expect(frames).toBeGreaterThan(60);
  // Commits come from chapter changes and the tier monitor mounting, not from frames.
  expect(renders - start).toBeLessThanOrEqual(12);
});

test('check 6: tab order, focus follows content into a faded chapter, Esc closes panel and menu', async ({ page }) => {
  await openWorld(page, '/');
  const names: string[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    names.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
  }
  expect(names).toEqual(['Skip to content', 'Menu', 'Contact']);

  expect(await opacity(page, 'projects')).toBe('0');
  let inProjects = false;
  for (let i = 0; i < 40 && !inProjects; i++) {
    await page.keyboard.press('Tab');
    inProjects = await page.evaluate(() => !!document.activeElement?.closest('#projects-section'));
  }
  expect(inProjects, 'Tab reached the projects chapter').toBe(true);
  // The world comes to the focused chapter: its plate becomes readable and the URL follows.
  await expect.poll(() => opacity(page, 'projects'), { timeout: 10_000 }).toBe('1');
  await expect(page).toHaveURL(/#projects$/);
  const focused = page.locator(':focus');
  await expect(focused).toBeInViewport();
  // One scroll, no jump-back: the position holds once there.
  const y1 = await page.evaluate(() => window.scrollY);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.scrollY)).toBe(y1);
  await expect(focused).toBeFocused();

  // Esc closes the panel (focus restored) and the menu.
  const opener = page.locator('.project-item button').first();
  await expect(opener).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.locator('#app-bg')).not.toHaveAttribute('inert', '');

  const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
  await menuButton.click();
  await expect(page.locator('#quick-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#quick-menu')).toBeHidden();
  await expect(menuButton).toBeFocused();
});

test('reduced motion: blocks cut, no partial opacity in the travel', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWorld(page, '/');
  const a = chapters[0]!;
  const b = chapters[1]!;
  for (const t of [0.1, 0.25, 0.4, 0.6, 0.75, 0.9]) {
    await toProgress(page, a.dwellEnd + (b.dwellStart - a.dwellEnd) * t);
    const first = t < 0.5;
    await expect.poll(() => opacity(page, first ? 'beginning' : 'discover')).toBe('1');
    expect(await opacity(page, first ? 'discover' : 'beginning')).toBe('0');
  }
});

test('axe: / in world mode has no serious or critical violations', async ({ page }) => {
  await openWorld(page, '/');
  await expect.poll(() => opacity(page, 'beginning')).toBe('1');
  const violations = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(violations, 'violations').toEqual([]);
});
