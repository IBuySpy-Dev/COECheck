// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Configuration for testing against Azure App Service deployment
 */
module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'line',
  use: {
    baseURL: 'https://app-REDACTED.azurewebsites.net',
    trace: 'on-first-retry',
    waitForIdleNetwork: true,
    actionTimeout: 10000,
    navigationTimeout: 30000,
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // No local web server - test against deployed app
});
