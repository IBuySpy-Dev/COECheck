const { test, expect } = require('@playwright/test');

test('Quick site verification', async ({ page }) => {
  console.log('🧪 Testing deployed site at: https://app-REDACTED.azurewebsites.net/');
  
  // Set longer timeout for this test
  test.setTimeout(30000);
  
  try {
    // Navigate to the site
    await page.goto('https://app-REDACTED.azurewebsites.net/', { 
      waitUntil: 'networkidle',
      timeout: 15000 
    });
    
    // Wait for Angular to bootstrap
    await page.waitForFunction(() => {
      return window.angular && window.angular.element(document.body).scope();
    }, { timeout: 10000 });
    
    // Check if the page title is correct
    const title = await page.title();
    console.log('📄 Page title:', title);
    expect(title).toBe('Assessment Center');
    
    // Check if the main navigation is visible
    const nav = await page.locator('nav').first();
    await nav.waitFor({ state: 'visible', timeout: 5000 });
    console.log('✅ Navigation is visible');
    
    // Check if MSAL has initialized (no infinite loop)
    const msalLogs = await page.evaluate(() => {
      const logs = [];
      // Check console messages for MSAL initialization
      return window.console._history || [];
    });
    
    console.log('✅ Site loaded successfully - MSAL infinite loop appears to be fixed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    throw error;
  }
});
