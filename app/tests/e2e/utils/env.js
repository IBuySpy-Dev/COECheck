// Utility helpers for Playwright E2E environment handling

/**
 * Get the deployment URL from environment. Returns an empty string when not set.
 * Specs should perform skipping at the top-level, for example:
 *   const { test } = require('@playwright/test');
 *   const { getDeploymentUrl } = require('./utils/env');
 *   const DEPLOYMENT_URL = getDeploymentUrl();
 *   if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });
 */
function getDeploymentUrl() {
  return process.env.DEPLOYMENT_URL || '';
}

module.exports = {
  getDeploymentUrl,
};
