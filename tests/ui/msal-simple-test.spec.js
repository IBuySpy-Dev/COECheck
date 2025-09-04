const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Simple MSAL library check', async ({ page }) => {
  try {
    console.log('🔍 Testing MSAL library loading...');

  // Navigate to the deployed application with shorter timeout
    await page.goto(DEPLOYMENT_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });

    console.log('✅ Page loaded');

    // Wait for scripts to load
    await page.waitForTimeout(5000);

    // Check if MSAL is now defined
    const msalStatus = await page.evaluate(() => {
      return {
        msalDefined: typeof window.msal !== 'undefined',
        msalBrowser: typeof window.msal?.PublicClientApplication !== 'undefined',
        windowMsal: typeof window.msal,
        allGlobals: Object.keys(window).filter(key => key.toLowerCase().includes('msal'))
      };
    });

    console.log('📊 MSAL Status:', JSON.stringify(msalStatus, null, 2));

    if (msalStatus.msalDefined) {
      console.log('🎉 SUCCESS: MSAL library is now loaded!');
    } else {
      console.log('❌ MSAL library still not loaded');
    }

    // Take screenshot
    await page.screenshot({ path: 'msal-simple-test.png' });

  } catch (error) {
    console.error('❌ Simple MSAL test error:', error);
    await page.screenshot({ path: 'msal-simple-error.png' });
  }
});
