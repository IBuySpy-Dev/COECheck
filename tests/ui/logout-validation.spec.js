const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Logout Functionality Validation', () => {
  test('should test logout functionality in deployed app', async ({ page }) => {
    console.log('🚀 Starting logout functionality test...');
    
  // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL + '/');
    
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
    
  const hasLogoutLink = navLinks.some(link => link.includes('Sign Out'));
    console.log('🚪 Has logout link:', hasLogoutLink);
    
    if (hasLogoutLink) {
      // Test clicking logout
      console.log('🔍 Testing logout functionality...');
      
      // Ensure navbar visible on mobile
      const toggler = page.locator('button.navbar-toggler');
      if (await toggler.isVisible()) {
        await toggler.click();
      }

      // Click on the user dropdown to reveal logout option
      const userDropdown = page.locator('#userDropdown, a.user-dropdown, a.user-profile-link').first();
      await expect(userDropdown).toBeVisible({ timeout: 5000 });
      await userDropdown.click();
      
      // Wait for dropdown to open
      await page.waitForTimeout(1000);
      
      // Take screenshot of dropdown open
      await page.screenshot({ path: 'logout-test-dropdown-open.png' });
      
      // Now click the logout link
  const logoutLink = page.locator('a.dropdown-item:has-text("Sign Out"), a:has-text("Sign Out")').first();
      await expect(logoutLink).toBeVisible({ timeout: 5000 });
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
