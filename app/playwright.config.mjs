import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  projects: [
    { name: 'desktop-chromium', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'tablet-webkit', use: { ...devices['iPad Pro 11 landscape'], viewport: { width: 1194, height: 834 }, browserName: 'webkit', isMobile: false, deviceScaleFactor: 1 } },
  ],
});
