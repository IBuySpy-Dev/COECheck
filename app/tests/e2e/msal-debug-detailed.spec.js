const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Debug MSAL library loading issue', async ({ page }) => {
  try {
    console.log('🔍 Debugging MSAL library loading...');

    // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL, {
      waitUntil: 'networkidle',
      timeout: 60000
    });

    console.log('✅ Page loaded successfully');

    // Check network requests for MSAL library
    const networkRequests = [];
    page.on('request', request => {
      if (request.url().includes('msal') || request.url().includes('azure')) {
        networkRequests.push({
          url: request.url(),
          method: request.method(),
          resourceType: request.resourceType()
        });
      }
    });

    page.on('response', response => {
      if (response.url().includes('msal') || response.url().includes('azure')) {
        console.log(`📡 Network response: ${response.status()} - ${response.url()}`);
      }
    });

    // Check for script loading errors
    const consoleMessages = [];
    page.on('console', msg => {
      consoleMessages.push(`${msg.type()}: ${msg.text()}`);
    });

    // Wait for scripts to load
    await page.waitForTimeout(5000);

    // Check what scripts are loaded
    const scriptInfo = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script[src]'));
      return {
        allScripts: scripts.map(script => ({
          src: script.src,
          loaded: script.onload !== undefined,
          error: script.onerror !== undefined
        })),
        msalScripts: scripts.filter(script => script.src.includes('msal')).map(script => script.src),
        windowMsal: typeof window.msal,
        documentReady: document.readyState,
        headContent: document.head.innerHTML.substring(0, 1000)
      };
    });

    console.log('📜 Script loading info:', JSON.stringify(scriptInfo, null, 2));
    console.log('📡 Network requests:', networkRequests);
    console.log('💬 Console messages:', consoleMessages.filter(msg => msg.includes('msal') || msg.includes('error')));

    // Try to see the actual HTML content around the script tags
    const htmlContent = await page.evaluate(() => {
      return {
        headContent: document.head.innerHTML,
        bodyStart: document.body.innerHTML.substring(0, 500)
      };
    });

    console.log('📄 Head content (MSAL script area):');
    const msalScriptMatch = htmlContent.headContent.match(/.*msal.*\.js.*/gi);
    if (msalScriptMatch) {
      console.log('Found MSAL script references:', msalScriptMatch);
    } else {
      console.log('❌ No MSAL script references found in head');
      console.log('📄 Full head content:', htmlContent.headContent.substring(0, 2000));
    }

    // Take screenshot for visual debugging
    await page.screenshot({ path: 'msal-debug-screenshot.png' });

  } catch (error) {
    console.error('❌ MSAL debug test error:', error);
    await page.screenshot({ path: 'msal-debug-error.png' });
    throw error;
  }
});
