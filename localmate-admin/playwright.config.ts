import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: {
    timeout: 7000,
  },
  /* Chạy tuần tự 1 worker khi test end-to-end với Backend MongoMemoryServer có trạng thái */
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:15173',
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      // Own database, re-seeded every run, so the demo/dev data in "localmate" is never modified.
      command: '(node src/seed.js || true) && PORT=18080 NODE_ENV=development node server.js',
      env: { PORT: '18080', NODE_ENV: 'development', MONGODB_URI: 'mongodb://127.0.0.1:27017/localmate_e2e_admin', RATE_LIMIT_MAX: '1000000' },
      cwd: '../localmate-backend',
      url: 'http://localhost:18080/health',
      reuseExistingServer: false,
      timeout: 120 * 1000,
    },
    {
      command: 'VITE_API_URL=http://localhost:18080/api/v1 npx vite --port 15173',
      url: 'http://localhost:15173',
      reuseExistingServer: false,
      timeout: 120 * 1000,
    },
  ],
});
