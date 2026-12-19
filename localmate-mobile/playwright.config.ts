import { defineConfig, devices } from '@playwright/test';

/**
 * Mobile (Expo web) end-to-end suite. It boots the three LocalMate services itself:
 *  - backend  :18080 (real MongoDB database "localmate_e2e"; in-memory fallback when no mongod is running)
 *  - admin    :15173 (Vite)
 *  - mobile   :18082 (Expo web, native-only modules stubbed by web-stubs/)
 * Separate ports and database: safe to run while the demo stack is running.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 120 * 1000,
  expect: { timeout: 15 * 1000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://localhost:18082',
    viewport: { width: 390, height: 844 },
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'mobile-web', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } }],
  // The tests run on their OWN ports (18080 / 15173 / 18082) and their own database, so they can run while the
  // demo stack (8080 / 5173 / 8082) is up without touching it.
  webServer: [
    {
      // Own database ("localmate_e2e"), re-seeded on every run. If no MongoDB is running, the seed step fails and
      // the backend falls back to an in-memory database.
      command: '(node src/seed.js || true) && node server.js',
      cwd: '../localmate-backend',
      env: { PORT: '18080', NODE_ENV: 'development', MONGODB_URI: 'mongodb://127.0.0.1:27017/localmate_e2e', RATE_LIMIT_MAX: '1000000' },
      url: 'http://localhost:18080/health',
      reuseExistingServer: false,
      timeout: 150 * 1000,
    },
    {
      command: 'npx vite --port 15173',
      cwd: '../localmate-admin',
      env: { VITE_API_URL: 'http://localhost:18080/api/v1' },
      url: 'http://localhost:15173',
      reuseExistingServer: false,
      timeout: 120 * 1000,
    },
    {
      command: 'npx expo start --web --port 18082',
      env: { CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_PUBLIC_API_URL: 'http://localhost:18080/api/v1' },
      url: 'http://localhost:18082',
      reuseExistingServer: false,
      timeout: 240 * 1000,
    },
  ],
});
