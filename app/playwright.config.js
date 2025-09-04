// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const paths = require('./utility/paths');

/**
 * Unified Playwright Test Configuration
 * 
 * This config supports both local development and deployed Azure testing.
 * 
 * Usage:
 * - Local development: npx playwright test
 * - Azure deployment: BASE_URL=https://app-REDACTED.azurewebsites.net npx playwright test
 */

// Use environment variables for configuration, with sensible defaults
const baseURL = process.env.BASE_URL || process.env.PLAYWRIGHT_BASE_URL || (process.env.CI ? 'http://localhost:3004' : 'http://localhost:3001');
const isCI = !!process.env.CI;
const isDeployed = baseURL.includes('azurewebsites.net');
// When the CI workflow has already started the server manually, set MANUAL_SERVER=true
// to prevent Playwright from attempting to spawn a second instance (which causes EADDRINUSE).
const manualServer = process.env.MANUAL_SERVER === 'true';

// Base config object (we'll conditionally add webServer below)
const baseConfig = defineConfig({
  testDir: './tests/e2e',
  
  // Test execution settings
  fullyParallel: false, // Avoid conflicts with shared resources
  forbidOnly: isCI,
  retries: isCI ? 2 : 1,
  workers: isCI || isDeployed ? 1 : 2, // Single worker for CI and deployed tests
  
  // Reporting
  reporter: [
    ['line'],
    ['html', { open: 'never', outputFolder: paths.tempArtifacts('playwright-report') }],
    ['junit', { outputFile: paths.tempArtifacts('test-results', 'junit.xml') }]
  ],
  
  // Output directory for test artifacts
  outputDir: paths.tempArtifacts('test-results'),
  
  // Global timeouts
  timeout: isDeployed ? 60000 : 30000, // Longer timeout for deployed tests
  expect: { timeout: 15000 },
  
  // Default test settings
  use: {
    baseURL: baseURL,
    
    // Tracing and debugging
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    
    // Timeouts
    actionTimeout: isDeployed ? 20000 : 10000,
    navigationTimeout: isDeployed ? 45000 : 30000,
    
    // Network handling
    waitForIdleNetwork: true,
    
    // Additional settings for deployed testing
    ...(isDeployed ? {
      ignoreHTTPSErrors: false,
    } : {})
  },

  // Test projects
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        // Chromium-specific settings for better compatibility
      },
    },
    
    // Additional browsers for local testing only
    ...(isDeployed || isCI ? [] : [
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ]),
  ],

  // Local development server (only for local testing)
});

// Only attach the webServer helper if we are NOT deployed and NOT using a manually started server.
if (!isDeployed && !manualServer) {
  baseConfig.webServer = {
    command: isCI ? 'PORT=3004 node server.js' : 'node server.js',
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120000
  };
}

module.exports = baseConfig;
module.exports.baseURL = baseURL;
module.exports.isDeployed = isDeployed;
module.exports.manualServer = manualServer;
