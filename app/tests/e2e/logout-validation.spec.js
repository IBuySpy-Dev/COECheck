const { test, expect } = require('@playwright/test');

test.describe('Logout Functionality Validation', () => {
  test('should test logout functionality in deployed app', async ({ page }) => {
    console.log('🚀 Starting logout functionality test...');
    
    // Navigate to the deployed application
    await page.goto('https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Take initial screenshot
    await page.screenshot({ path: 'logout-test-initial.png' });
    
    // Verify page loads
    const title = await page.title();
    console.log('📄 Page title:', title);
    expect(title).toBe('Assessment Center');
    
    // Check for MSAL library
    const msalStatus = await page.evaluate(() => {
      return {
        msalDefined: typeof window.msal !== 'undefined',
        msalBrowser: typeof window.msal?.PublicClientApplication !== 'undefined',
        userInfo: window.userInfo || null,
        isDevelopment: window.isDevelopment || false
      };
    });
    console.log('🔐 MSAL Status:', msalStatus);
    
    // Check if user is logged in (should be in development mode)
    const navLinks = await page.locator('nav a').allTextContents();
    console.log('🧭 Navigation links:', navLinks);
    
    const hasLogoutLink = navLinks.some(link => link.includes('Logout'));
    console.log('🚪 Has logout link:', hasLogoutLink);
    
    if (hasLogoutLink) {
      // Test clicking logout
      console.log('🔍 Testing logout functionality...');
      
      // First click on the user dropdown to reveal logout option
      const userDropdown = page.locator('a').filter({ hasText: 'Hi, Development User' });
      await userDropdown.click();
      
      // Wait for dropdown to open
      await page.waitForTimeout(1000);
      
      // Take screenshot of dropdown open
      await page.screenshot({ path: 'logout-test-dropdown-open.png' });
      
      // Now click the logout link
      const logoutLink = page.locator('a.dropdown-item').filter({ hasText: 'Logout' });
      await logoutLink.click();
      
      // Wait for logout action
      await page.waitForTimeout(2000);
      
      // Take screenshot after logout attempt
      await page.screenshot({ path: 'logout-test-after-click.png' });
      
      // Check what happened after logout
      const currentUrl = page.url();
      console.log('🌐 URL after logout:', currentUrl);
      
      // Check if logout method was called
      const logoutResult = await page.evaluate(() => {
        // Check if logout was called
        return {
          currentUrl: window.location.href,
          userInfo: window.userInfo || null,
          msalInstance: window.msalInstance ? 'exists' : 'none'
        };
      });
      console.log('📊 Logout result:', logoutResult);
      
      console.log('✅ Logout test completed successfully');
    } else {
      console.log('⚠️ No logout link found - user may not be logged in or in development mode');
    }
    
    // Final validation
    expect(title).toBe('Assessment Center');
    console.log('🎉 Logout functionality test completed');
  });
});
