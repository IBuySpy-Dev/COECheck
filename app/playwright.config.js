// @ts-check
const { defineConfig, devices } = require("@playwright/test");

/**
 * Unified Playwright Test Configuration
 *
 * This config supports both local development and deployed Azure testing.
 *
 * Usage:
 * - Local development: npx playwright test
 * - Azure deployment: BASE_URL=https://<your-app-service>.azurewebsites.net npx playwright test
 */

// Use environment variables for configuration, with sensible defaults
const port =
  process.env.PORT ||
  process.env.TEST_PORT ||
  (process.env.CI ? "3004" : "3001");
const baseURL =
  process.env.BASE_URL ||
  process.env.PLAYWRIGHT_BASE_URL ||
  `http://localhost:${port}`;
const isCI = !!process.env.CI;
const isDeployed =
  baseURL.includes("azurewebsites.net") ||
  baseURL.includes("azurecontainerapps.io");
// When the CI workflow has already started the server manually, set MANUAL_SERVER=true
// to prevent Playwright from attempting to spawn a second instance (which causes EADDRINUSE).
const manualServer = process.env.MANUAL_SERVER === "true";

// Base config object (we'll conditionally add webServer below)
const baseConfig = defineConfig({
  testDir: "./tests/e2e",

  // Test execution settings
  fullyParallel: false, // Avoid conflicts with shared resources
  forbidOnly: isCI,
  retries: isCI ? 2 : 1,
  workers: isCI || isDeployed ? 1 : 2, // Single worker for CI and deployed tests

  // Reporting
  reporter: [
    ["line"],
    [
      "html",
      { open: "never", outputFolder: "../.temp/artifacts/playwright-report" },
    ],
    ["junit", { outputFile: "../.temp/artifacts/test-results/junit.xml" }],
  ],

  // Output directory for test artifacts
  outputDir: "../.temp/artifacts/test-results",

  // Global timeouts
  timeout: isDeployed ? 60000 : 30000, // Longer timeout for deployed tests
  expect: { timeout: 15000 },

  // Default test settings
  use: {
    baseURL: baseURL,

    // Tracing and debugging
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",

    // Timeouts
    actionTimeout: isDeployed ? 20000 : 10000,
    navigationTimeout: isDeployed ? 45000 : 30000,

    // Network handling
    waitForIdleNetwork: true,

    // Additional settings for deployed testing
    ...(isDeployed
      ? {
          ignoreHTTPSErrors: false,
        }
      : {}),
  },

  // Test projects
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Chromium-specific settings for better compatibility
      },
    },

    // Additional browsers for local testing only
    ...(isDeployed || isCI
      ? []
      : [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]),
  ],

  // Local development server (only for local testing)
});

// Only attach the webServer helper if we are NOT deployed and NOT using a manually started server.
if (!isDeployed && !manualServer) {
  // Use cross-platform environment variable setting
  const serverCommand =
    process.platform === "win32"
      ? `set PORT=${port} && node server.js`
      : `PORT=${port} node server.js`;

  baseConfig.webServer = {
    command: serverCommand,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120000,
  };
}

module.exports = baseConfig;
module.exports.baseURL = baseURL;
module.exports.isDeployed = isDeployed;
module.exports.manualServer = manualServer;
