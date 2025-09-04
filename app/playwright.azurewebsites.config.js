// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const paths = require('./utility/paths');

/**
 * Configuration for testing against Azure App Service deployment
 * All tests are now consolidated in tests/ui/
 */
module.exports = defineConfig({
  testDir: paths.tests('ui'),
  fullyParallel: false, // Changed to false to avoid conflicts
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1, // Use single worker to avoid conflicts
  reporter: [
    ['line'],
    ['html', { open: 'never', outputFolder: paths.tempArtifacts('playwright-report') }],
    ['junit', { outputFile: paths.tempArtifacts('test-results', 'junit.xml') }]
  ],
  outputDir: paths.tempArtifacts('test-results'),
  timeout: parseInt(process.env.PLAYWRIGHT_TIMEOUT || '30000'), // Set global timeout from environment
  use: {
    baseURL: process.env.BASE_URL || process.env.PLAYWRIGHT_BASE_URL || "https://app-REDACTED.azurewebsites.net", // Use environment variable
    trace: "on-first-retry",
    actionTimeout: parseInt(process.env.PLAYWRIGHT_ACTION_TIMEOUT || '15000'),
    navigationTimeout: parseInt(process.env.PLAYWRIGHT_NAVIGATION_TIMEOUT || '30000'),
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // No local web server - test against deployed app
});
