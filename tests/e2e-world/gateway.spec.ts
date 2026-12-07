import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// T9 project gateways in the world layout: open from the gate button, from the keyboard and from a deep
// link, focus trapped and restored, Next / Previous, hit area, axe with the panel open. Slugs come from the DOM.
interface Chapter { slug: string; progress: number; dwellStart: number; dwellEnd: number }
const layout = JSON.parse(readFileSync('docs/experience/world-layout.json', 'utf8')) as { chapters: Chapter[] };
const projects = layout.chapters.find((c) => c.slug === 'projects')!;
/** NARRATIVE 06: stops evenly spaced from 0.53 to 0.65 (n gates). */
const stop = (i: number, n: number) => (n === 1 ? 0.59 : 0.53 + (0.12 * i) / (n - 1));
type Hook = { camera(): [number, number, number]; first(): [number, number, number] | null };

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

const toProgress = (page: Page, p: number) =>
  page.evaluate((p) => {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: p * range, behavior: 'instant' });
  }, p);

/** Slugs and names of the public projects, from the DOM (document order = gate order). */
const gates = (page: Page) =>
  page.locator('#projects-section .project-item').evaluateAll((els) =>
    els.map((e) => ({ slug: (e as HTMLElement).dataset.slug!, name: e.querySelector('h3')!.textContent! })),
  );
const plate = (page: Page, slug: string) => page.locator(`.project-item[data-slug="${slug}"]`);
const plateButton = (page: Page, slug: string) => plate(page, slug).getByRole('button');
const opacity = (page: Page, slug: string) => plate(page, slug).evaluate((el) => getComputedStyle(el).opacity);

/** Camera position once it stops moving: unchanged over three samples (SwiftShader frames are slow). */
async function cameraSettled(page: Page) {
  let last = '';
  let same = 0;
  await expect
    .poll(
      async () => {
        const c = JSON.stringify(await page.evaluate(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.camera()));
        same = c === last ? same + 1 : 0;
        last = c;
        return same >= 3;
      },
      { timeout: 15_000, intervals: [150] },
    )
    .toBe(true);
}

async function atGate(page: Page, i: number, n: number, slug: string) {
  await toProgress(page, stop(i, n));
  await expect.poll(() => opacity(page, slug), { timeout: 10_000 }).toBe('1');
  await cameraSettled(page);
}

test('the plates: only the gate the camera is stopped at shows its plate, with meta, h3, problem and button', async ({ page }) => {
  await openWorld(page, '/');
  const list = await gates(page);
  expect(list.length).toBeGreaterThan(0);
  expect(projects.dwellStart).toBeLessThan(stop(0, list.length));
  for (const [i, g] of list.entries()) {
    await atGate(page, i, list.length, g.slug);
    for (const other of list.filter((x) => x.slug !== g.slug)) expect(await opacity(page, other.slug)).toBe('0');
    const p = plate(page, g.slug);
    await expect(p.locator('h3')).toHaveText(g.name);
    await expect(p.locator('.meta-label')).toContainText(/\d{4}/);
    await expect(p.getByRole('button', { name: `Open project: ${g.name}` })).toBeVisible();
    await expect(p).toBeInViewport({ ratio: 0.99 });
  }
});

test('open from the gate button: panel, focus on the h2, trapped, Esc restores focus to the gate button', async ({ page }) => {
  await openWorld(page, '/#projects');
  const list = await gates(page);
  const g = list[0]!;
  await atGate(page, 0, list.length, g.slug);
  await plateButton(page, g.slug).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(g.name);
  await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`#projects/${g.slug}$`));
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  }
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(plateButton(page, g.slug)).toBeFocused();
  await expect(page.locator('#app-bg')).not.toHaveAttribute('inert', '');
  await expect(page).toHaveURL(/#projects$/);
});

test('open from the keyboard: Tab reaches one stop per gate, Enter opens, the close button and Back close', async ({ page }) => {
  await openWorld(page, '/');
  const list = await gates(page);
  // One focus stop per gate: the proxies never take focus.
  expect(await page.locator('.gate-proxy[tabindex="-1"]').count()).toBe(list.length);
  expect(await page.locator('.gate-proxy').evaluateAll((els) => els.every((e) => e.getAttribute('aria-hidden') !== 'false' && e.closest('[aria-hidden="true"]')))).toBe(true);

  const second = list[Math.min(1, list.length - 1)]!;
  let reached = '';
  for (let i = 0; i < 60 && reached !== second.slug; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => (document.activeElement?.closest('.project-item') as HTMLElement | null)?.dataset.slug ?? '');
  }
  expect(reached, 'Tab reached the gate button').toBe(second.slug);
  // Focus moved the world to that gate: its plate is shown and its proxy carries the focus ring.
  await expect.poll(() => opacity(page, second.slug), { timeout: 10_000 }).toBe('1');
  await expect(page.locator(`.gate-proxy[data-gate="${second.slug}"]`)).toHaveAttribute('data-hot', 'focus');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(second.name);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(plateButton(page, second.slug)).toBeFocused();

  await plateButton(page, second.slug).click();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(plateButton(page, second.slug)).toBeFocused();
});

test('deep link #projects/<slug> lands at each gate with the panel open and no fly-through', async ({ page }) => {
  await openWorld(page, '/');
  const list = await gates(page);
  for (const [i, g] of list.entries()) {
    await page.goto('about:blank'); // a hash-only goto would not reload the world
    await openWorld(page, `/#projects/${g.slug}`);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(g.name);
    await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`#projects/${g.slug}$`));
    // The first rendered frame is already at the gate: the camera does not move afterwards.
    await page.waitForFunction(() => (window as unknown as { __uuWorld: Hook }).__uuWorld.first() !== null);
    await page.waitForTimeout(800);
    const d = await page.evaluate(() => {
      const w = (window as unknown as { __uuWorld: Hook }).__uuWorld;
      const a = w.first()!;
      const b = w.camera();
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    });
    expect(d, `${g.slug}: camera stayed at its first pose`).toBeLessThan(0.05);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(plateButton(page, g.slug)).toBeFocused();
    // Closed: the sub-stop plate of that gate is the one shown.
    await expect.poll(() => opacity(page, g.slug), { timeout: 10_000, message: `gate ${i}` }).toBe('1');
  }
});

test('Next / Previous swap the panel and move to the neighbouring gate; Back closes in one step; focus returns to the shown gate', async ({ page }) => {
  await openWorld(page, '/#projects');
  const list = await gates(page);
  test.skip(list.length < 2, 'needs two projects');
  const [a, b] = [list[0]!, list[1]!];
  await atGate(page, 0, list.length, a.slug);
  await plateButton(page, a.slug).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: /^Previous project/ })).toHaveCount(0);
  await dialog.getByRole('button', { name: new RegExp(`^Next project: ${b.name}`) }).click();
  await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(b.name);
  await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`#projects/${b.slug}$`));
  await dialog.getByRole('button', { name: new RegExp(`^Previous project: ${a.name}`) }).click();
  await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(a.name);
  await dialog.getByRole('button', { name: new RegExp(`^Next project: ${b.name}`) }).click();
  await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(b.name);
  // replaceState: one Back closes the panel instead of walking the projects.
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/#projects$/);
  await expect(plateButton(page, b.slug)).toBeFocused();
  // And the world is at the gate now shown.
  await expect.poll(() => opacity(page, b.slug), { timeout: 10_000 }).toBe('1');
});

test('hover on the hotspot proxy marks the gate hot; clicking it opens the project', async ({ page }) => {
  await openWorld(page, '/#projects');
  const list = await gates(page);
  const g = list[0]!;
  await atGate(page, 0, list.length, g.slug);
  const proxy = page.locator(`.gate-proxy[data-gate="${g.slug}"]`);
  await expect.poll(() => proxy.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
  await proxy.hover();
  await expect(proxy).toHaveAttribute('data-hot', 'hover');
  await proxy.click();
  await expect(page.getByRole('dialog').getByRole('heading', { level: 2 })).toHaveText(g.name);
});

test('axe: no serious or critical violations with a project panel open in world mode', async ({ page }) => {
  await openWorld(page, '/');
  const list = await gates(page);
  await openWorld(page, `/#projects/${list[0]!.slug}`);
  await expect(page.getByRole('dialog')).toBeVisible();
  const violations = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

test('axe: no serious or critical violations at a gate, panel closed', async ({ page }) => {
  await openWorld(page, '/#projects');
  const list = await gates(page);
  await atGate(page, 0, list.length, list[0]!.slug);
  const violations = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
});

for (const vp of [{ name: 'desktop', width: 1280, height: 720 }, { name: 'mobile', width: 390, height: 844 }]) {
  test(`hit area: every gate's hotspot proxy is at least 44 x 44 px (${vp.name})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await openWorld(page, '/#projects');
    const list = await gates(page);
    for (const [i, g] of list.entries()) {
      await atGate(page, i, list.length, g.slug);
      const proxy = page.locator(`.gate-proxy[data-gate="${g.slug}"]`);
      await expect.poll(() => proxy.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
      const box = (await proxy.boundingBox())!;
      expect(box.width, `${g.slug} width`).toBeGreaterThanOrEqual(44);
      expect(box.height, `${g.slug} height`).toBeGreaterThanOrEqual(44);
      // Inside the viewport, and the plate's button is a real target too.
      expect(box.x + box.width / 2).toBeGreaterThan(0);
      expect(box.x + box.width / 2).toBeLessThan(vp.width);
      const b = (await plateButton(page, g.slug).boundingBox())!;
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
    }
  });
}

test('reduced motion: the plate of the nearest gate is shown or hidden, never partly faded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWorld(page, '/#projects');
  const list = await gates(page);
  for (let p = projects.dwellStart + 0.005; p < projects.dwellEnd; p += 0.011) {
    await toProgress(page, p);
    await page.waitForTimeout(60);
    for (const g of list) expect(['0', '1']).toContain(await opacity(page, g.slug));
  }
});
