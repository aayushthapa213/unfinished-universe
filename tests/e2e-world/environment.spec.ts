import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

interface Chapter { slug: string; dwellStart: number; dwellEnd: number }
const chapters = (JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as { chapters: Chapter[] }).chapters;

type Stats = { calls: number; triangles: number; tier: number };
const hook = 'window.__uuWorld';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('uu:mode', 'world');
    sessionStorage.setItem('uu:intro', '1'); // seen: the intro has its own spec
  });
});

async function openWorld(page: Page) {
  await page.goto('/');
  const webgl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  test.skip(!webgl2, 'No WebGL2 in this Chromium even with SwiftShader: world e2e skipped');
  await page.waitForFunction(() => !!(window as unknown as { __uuWorld?: unknown }).__uuWorld);
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'world');
}

/** Scrolls to the middle of a chapter's dwell and samples the red count through the seed's arrival and touch. */
async function redAtDwell(page: Page, slug: string): Promise<number[]> {
  const c = chapters.find((x) => x.slug === slug)!;
  await page.evaluate((p) => {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: p * range, behavior: 'instant' });
  }, (c.dwellStart + c.dwellEnd) / 2);
  const samples: number[] = [];
  for (let i = 0; i < 24; i++) {
    await page.waitForTimeout(200);
    samples.push(await page.evaluate(`${hook}.red()`) as number);
  }
  return samples;
}

test('at the 01, 02 and 06 dwells at most two red elements are in view (seed + what it touches)', async ({ page }) => {
  await openWorld(page);
  for (const slug of ['beginning', 'discover', 'projects']) {
    const samples = await redAtDwell(page, slug);
    expect(Math.max(...samples), `${slug}: ${samples.join(',')}`).toBeLessThanOrEqual(2);
    // The seed itself is in view once it has arrived.
    expect(samples.at(-1), `${slug}: ${samples.join(',')}`).toBeGreaterThanOrEqual(1);
  }
});

test('tier 1 stays inside its draw-call and triangle budget at the 01, 02 and 06 dwells', async ({ page }) => {
  await openWorld(page);
  for (const slug of ['beginning', 'discover', 'projects']) {
    await redAtDwell(page, slug);
    const s = await page.evaluate(`${hook}.stats()`) as Stats;
    expect(s.tier).toBe(1);
    expect(s.calls, slug).toBeGreaterThan(0);
    expect(s.calls, slug).toBeLessThanOrEqual(60);
    expect(s.triangles, slug).toBeLessThanOrEqual(150_000);
  }
});
