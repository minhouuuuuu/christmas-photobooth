import { defineConfig, devices } from '@playwright/test';

const camera = { launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } };
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  // the country Vercel announces: the tests read the site in Vietnamese, unless they say otherwise
  use: { baseURL: 'http://localhost:3217', extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' }, ...camera },
  webServer: { command: 'pnpm exec next start -p 3217', url: 'http://localhost:3217', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    // Safari's engine, for what only shows there: the panel layout and its gestures
    { name: 'safari', testMatch: /panel\.spec/, use: { ...devices['iPhone 14'], viewport: { width: 390, height: 664 }, launchOptions: {} } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
