// Playwright configuration
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30000,
  workers: 1,                       // run one by one (shared test database)
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    screenshot: 'only-on-failure',
  },
  // Starts the app automatically before tests, using a separate test database
  webServer: {
    command: 'node reset-test-db.js && node server.js',
    url: 'http://localhost:3000',
    env: { DB_FILE: 'test.db', PORT: '3000' },
    reuseExistingServer: false,
  },
  // Cross-browser support: Chromium, Firefox and WebKit (Safari engine)
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
  ],
});
