// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Configuration for testing against deployed application
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './tests/e2e',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL pointing to deployed application */
    baseURL: 'https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Wait for network to be idle before running tests */
    waitForIdleNetwork: true,
    
    /* Default timeout for actions */
    actionTimeout: 15000,

    /* Screenshot on failure */
    screenshot: 'only-on-failure',

    /* Increase timeouts for network operations */
    navigationTimeout: 30000,
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],

  /* No local web server - testing against deployed application */
  // webServer: undefined
});
