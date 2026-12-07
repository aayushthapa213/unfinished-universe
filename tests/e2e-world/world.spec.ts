import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

interface Chapter { slug: string; progress: number; dwellStart: number; dwellEnd: number }
const layout = JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as { chapters: Chapter[] };
const chapters = layout.chapters;
const PROJECTS = chapters.findIndex((c) => c.slug === 'projects');

type Xyz = [number, number, number];
type Hook = {
  camera(): Xyz;
  first(): Xyz | null;
  dwell(i: number): Xyz | null;
  anchor(id: string): { x: number; y: number; scale: number; visible: boolean } | undefined;
  loseContext(): boolean;
};

test.beforeEach(async ({ page }) => {
  // Headless Chromium has a software renderer (lite by default); a saved 3D choice opts in.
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

/**
 * Camera position once it stops moving: unchanged over three samples (360 ms), so a slow SwiftShader frame
 * (60-75 ms with the T7 environment) between the scroll and the first camera move does not read as settled.
 */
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

const dwell = (page: Page, i: number) => page.evaluate((i) => (window as unknown as { __uuWorld: Hook }).__uuWorld.dwell(i)!, i);

test('scrolling / moves the camera along +x with flat dwell holds', async ({ page }) => {
  await openWorld(page, '/');
  const d0 = await dwell(page, 0);
  const d1 = await dwell(page, 1);
  const d5 = await dwell(page, PROJECTS);
  expect(d1[0]).toBeGreaterThan(d0[0]);

  // Travel: between dwells 01 and 02 the camera sits strictly between them on x.
  const a = chapters[0]!;
  const b = chapters[1]!;
  await toProgress(page, (a.dwellEnd + b.dwellStart) / 2);
  const mid = await settled(page);
  expect(mid[0]).toBeGreaterThan(d0[0]);
  expect(mid[0]).toBeLessThan(d1[0]);

  // Dwell: anywhere in 02's window the camera holds 02's pose.
  for (const f of [0.1, 0.9]) {
    await toProgress(page, b.dwellStart + (b.dwellEnd - b.dwellStart) * f);
    const c = await settled(page);
    for (let k = 0; k < 3; k++) expect(c[k]).toBeCloseTo(d1[k]!, 3);
  }

  // Further along: the projects dwell starts at its overview pose; from there the camera follows the gate
  // sub-stops (T9), which stay within the colonnade and nearer the gates than the overview.
  const p = chapters[PROJECTS]!;
  await toProgress(page, p.dwellStart);
  const c0 = await settled(page);
  for (let k = 0; k < 3; k++) expect(c0[k]).toBeCloseTo(d5[k]!, 3);
  await toProgress(page, p.progress);
  const c1 = await settled(page);
  expect(Math.abs(c1[0] - d5[0])).toBeLessThan(8);
  expect(c1[2]).toBeLessThan(d5[2]!);
});

test('/#projects: the first rendered frame is the projects dwell pose (no fly-through)', async ({ page }) => {
  await openWorld(page, '/#projects');
  const first = await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.first());
  const d5 = await dwell(page, PROJECTS);
  expect(first).not.toBeNull();
  // The first frame is already the settled gate-framed pose of the projects dwell (T9 sub-stops): no fly-through.
  const settledPose = await settled(page);
  for (let k = 0; k < 3; k++) expect(first![k]).toBeCloseTo(settledPose[k]!, 1);
  expect(Math.abs(first![0] - d5[0])).toBeLessThan(8);
});

test('anchorStore receives screen positions for the mounted places', async ({ page }) => {
  await openWorld(page, '/#projects');
  await toProgress(page, chapters[PROJECTS]!.dwellStart); // the overview pose shows the whole colonnade
  await settled(page);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.anchor('projects.main')?.visible))
    .toBe(true);
  const vp = page.viewportSize()!;
  const main = await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.anchor('projects.main')!);
  expect(main.x).toBeGreaterThanOrEqual(0);
  expect(main.x).toBeLessThanOrEqual(vp.width);
  expect(main.y).toBeGreaterThanOrEqual(0);
  expect(main.y).toBeLessThanOrEqual(vp.height);
  // One gateway anchor per public project card in the document.
  const slugs = await page.locator('#projects-section .project-item').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.slug!));
  expect(slugs.length).toBeGreaterThan(0);
  for (const s of slugs) {
    const a = await page.evaluate((id) => (window as unknown as { __uuWorld: Hook }).__uuWorld.anchor(id), `projects.gateway.${s}`);
    expect(a, s).toBeDefined();
  }
});

test('WebGL context loss falls back to lite at the same chapter, and Restore 3D brings the world back', async ({ page }) => {
  await openWorld(page, '/#projects');
  const lost = await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.loseContext());
  expect(lost).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'document');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'document');
  await expect(page.locator('#projects-section')).toBeInViewport();
  await expect(page.locator('canvas')).toHaveCount(0);

  await page.getByRole('button', { name: 'Restore 3D' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'world');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.waitForFunction(() => !!(window as unknown as { __uuWorld?: unknown }).__uuWorld);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'world');
  const c = await settled(page);
  const d5 = await dwell(page, PROJECTS);
  expect(Math.abs(c[0] - d5[0])).toBeLessThan(8);
});
