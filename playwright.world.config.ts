import { defineConfig, devices } from '@playwright/test';

// World e2e (T5): runs against the Vite dev server, because the camera/anchor dev hook
// (`window.__uuWorld`) exists only in DEV builds. SwiftShader gives headless Chromium WebGL2;
// specs skip with a message if it is still missing.
const PORT = 5174;

export default defineConfig({
  testDir: 'tests/e2e-world',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
