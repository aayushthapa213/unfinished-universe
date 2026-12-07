/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const LITE = '/?lite=1';
const sections = (page: Page) => page.locator('main#content > section[id$="-section"]');
const current = (page: Page) => page.locator('.rail a[aria-current="location"]');

async function firstSlug(page: Page): Promise<string> {
  const slug = await page.locator('.project-item').first().getAttribute('data-slug');
  if (!slug) throw new Error('no public project rendered');
  return slug;
}
const inView = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  const vh = page.viewportSize()?.height ?? 0;
  return !!box && box.y < vh && box.y + box.height > 0;
};
const serious = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

test.describe('check 3: deep links in document mode', () => {
  for (const slug of ['discover', 'projects']) {
    test(`/#${slug} lands on its section`, async ({ page }) => {
      await page.goto(`${LITE}#${slug}`);
      await expect(page.locator(`#${slug}-section`)).toBeInViewport();
      const top = await page.locator(`#${slug}-section`).evaluate((el) => el.getBoundingClientRect().top);
      expect(Math.abs(top)).toBeLessThan(120); // instant: already at the section, no travel
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  }

  test('/#projects/<slug> opens the panel', async ({ page }) => {
    await page.goto(LITE);
    const slug = await firstSlug(page);
    await page.goto('about:blank');
    await page.goto(`${LITE}#projects/${slug}`);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(page.locator('#app-bg')).toHaveAttribute('inert', '');
  });

  test('an unknown project slug opens no panel', async ({ page }) => {
    await page.goto(`${LITE}#projects/no-such-project`);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('check 4: history and resize', () => {
  test('Back after rail navigation returns to the previous chapter', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${LITE}#discover`);
    await page.getByRole('link', { name: '03 The Journey' }).click();
    await expect(current(page)).toHaveAccessibleName('03 The Journey');
    await page.getByRole('link', { name: '05 What I Can Build' }).click();
    await expect(current(page)).toHaveAccessibleName('05 What I Can Build');
    await page.goBack();
    await expect(page).toHaveURL(/#journey$/);
    await expect(current(page)).toHaveAccessibleName('03 The Journey');
    await page.goBack();
    await expect(page).toHaveURL(/#discover$/);
    await expect(current(page)).toHaveAccessibleName('02 Discover Aayush');
  });

  test('reading position survives a resize and a rotation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(`${LITE}#build`);
    await expect(page.locator('#build-section')).toBeInViewport();
    for (const size of [{ width: 800, height: 390 }, { width: 390, height: 800 }]) {
      await page.setViewportSize(size);
      await page.waitForTimeout(300);
      const top = await page.locator('#build-section').evaluate((el) => el.getBoundingClientRect().top);
      expect(top).toBeLessThan(size.height * 0.5);
      expect(top + (await page.locator('#build-section').evaluate((el) => el.getBoundingClientRect().height))).toBeGreaterThan(0);
    }
  });
});

test.describe('check 5: native scrolling', () => {
  test('PageDown, Space, End and Home work', async ({ page }) => {
    await page.goto(LITE);
    const y = () => page.evaluate(() => window.scrollY);
    await page.keyboard.press('PageDown');
    await expect.poll(y).toBeGreaterThan(100);
    const afterPageDown = await y();
    await page.keyboard.press('Space');
    await expect.poll(y).toBeGreaterThan(afterPageDown);
    await page.keyboard.press('End');
    await expect.poll(() => page.evaluate(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2)).toBe(true);
    await page.keyboard.press('Home');
    await expect.poll(y).toBe(0);
  });

  test('wheel and touch events are not cancelled', async ({ page }) => {
    await page.goto(LITE);
    const prevented = await page.evaluate(() => {
      const wheel = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
      document.body.dispatchEvent(wheel);
      const touch = new Event('touchmove', { bubbles: true, cancelable: true });
      document.body.dispatchEvent(touch);
      return [wheel.defaultPrevented, touch.defaultPrevented];
    });
    expect(prevented).toEqual([false, false]);
  });
});

test.describe('check 6: keyboard', () => {
  test('first three tab stops are Skip to content, Menu, Contact', async ({ page }) => {
    await page.goto(LITE);
    const names: string[] = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      names.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
    }
    expect(names).toEqual(['Skip to content', 'Menu', 'Contact']);
  });

  test('Esc closes the menu and returns focus to its button', async ({ page }) => {
    await page.goto(LITE);
    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    await menuButton.click();
    await expect(page.locator('#quick-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#quick-menu')).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  test('panel: focus trap, Esc closes, focus restored to the opener', async ({ page }) => {
    await page.goto(`${LITE}#projects`);
    const opener = page.locator('.project-item button').first();
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('#app-bg')).not.toHaveAttribute('inert', '');
  });

  test('Back closes the panel', async ({ page }) => {
    await page.goto(`${LITE}#projects`);
    await page.locator('.project-item button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('check 7: Contact in one action', () => {
  for (const reduced of [false, true]) {
    test(`from every chapter at 360 px${reduced ? ' (reduced motion)' : ''}`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 700 });
      if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(LITE);
      const ids = await sections(page).evaluateAll((els) => els.map((e) => e.id));
      expect(ids.length).toBe(9);
      for (const id of ids) {
        await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
        await page.getByRole('link', { name: 'Contact', exact: true }).click();
        await expect(page.locator('#connect-section a[href^="mailto:"]')).toBeInViewport();
      }
    });
  }

  test('the menu shows email and GitHub from content', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto(LITE);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const menu = page.locator('#quick-menu');
    await expect(menu.locator('a[href^="mailto:"]')).toBeVisible();
    await expect(menu.locator('a[href^="https://github.com/"]')).toBeVisible();
  });
});

test.describe('check 8: lite', () => {
  const expectAll = async (page: Page) => {
    await expect(sections(page)).toHaveCount(9);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'document');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('#connect-section a[href^="mailto:"]')).toHaveCount(1);
    expect(await page.locator('.project-item').count()).toBeGreaterThan(0);
  };

  test('?lite=1', async ({ page }) => {
    await page.goto(LITE);
    await expectAll(page);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('WebGL disabled', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (/webgl/i.test(type)) return null;
        return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof orig;
    });
    await page.goto('/');
    await expectAll(page);
    await expect(page.locator('canvas')).toHaveCount(0);
  });

  test('the toggle switches layout and the choice persists across reloads', async ({ page }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        sessionStorage.setItem('uu:intro', '1');
        localStorage.setItem('uu:mode', 'world');
      }
    });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'world');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: 'Switch to Lite' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'document');
    await page.reload();
    await expectAll(page);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: 'Switch to 3D' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'world');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'world');
  });

  test('?lite=1 overrides a saved 3D choice for that load only', async ({ page }) => {
    await page.addInitScript(() => {
    localStorage.setItem('uu:mode', 'world');
    sessionStorage.setItem('uu:intro', '1'); // seen: the intro has its own spec
  });
    await page.goto(LITE);
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'document');
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'world');
  });

  test('broken storage does not break the page', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('denied');
        },
      });
    });
    await page.goto(LITE);
    await expectAll(page);
  });
});

test.describe('content rules', () => {
  test('no experience or certification section, no AI assistant', async ({ page }) => {
    await page.goto(LITE);
    const text = (await page.locator('body').innerText()).toLowerCase();
    expect(text).not.toMatch(/certification|work experience|assistant/);
    expect(await page.locator('.project-item').allInnerTexts()).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/movie recommend|face.?recognition/i)]),
    );
  });
});

test.describe('axe', () => {
  test('/ in document mode', async ({ page }) => {
    await page.goto(LITE);
    expect(await serious(page), 'violations').toEqual([]);
  });

  test('with the menu open', async ({ page }) => {
    await page.goto(LITE);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    expect(await serious(page)).toEqual([]);
  });

  test('with the panel open', async ({ page }) => {
    await page.goto(`${LITE}#projects`);
    await page.locator('.project-item button').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await serious(page)).toEqual([]);
    expect(await inView(page, '[role="dialog"]')).toBe(true);
  });
});
