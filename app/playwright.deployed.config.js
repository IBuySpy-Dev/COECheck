// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Configuration for testing against deployed application
 */
module.exports = defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'line',
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: 'https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io',
    trace: 'on-first-retry',
    waitForIdleNetwork: true,
    actionTimeout: 10000,
    navigationTimeout: 30000,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  /* No webServer - test against deployed application */
});
