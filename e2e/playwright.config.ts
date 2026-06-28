import { defineConfig, devices } from '@playwright/test';

const webUrl = process.env.E2E_WEB_URL ?? 'http://localhost:5173';
const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:3001';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: webUrl,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: process.env.CI
    ? undefined
    : [
        {
          command: 'npm run dev --workspace=@fmos/api',
          url: `${apiUrl}/health`,
          reuseExistingServer: true,
          cwd: '..',
        },
        {
          command: 'npm run dev --workspace=@fmos/web',
          url: webUrl,
          reuseExistingServer: true,
          cwd: '..',
        },
      ],
});
