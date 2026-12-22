import { defineConfig, devices } from '@playwright/test';

const camera = { launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } };
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:3217', ...camera },
  webServer: { command: 'pnpm exec next start -p 3217', url: 'http://localhost:3217', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'bureau', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    // le moteur de Safari, pour ce qui ne se voit que là : la mise en page du panneau et ses gestes
    { name: 'safari', testMatch: /panneau\.spec/, use: { ...devices['iPhone 14'], viewport: { width: 390, height: 664 }, launchOptions: {} } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
