const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Detailed authentication status check', async ({ page }) => {
  try {
    // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL + '/#/', {
      waitUntil: 'networkidle',
      timeout: 60000
    });

    console.log('Page loaded successfully');
    
    // Wait for MSAL to initialize
    await page.waitForTimeout(5000);

    // Get detailed authentication status
    const authStatus = await page.evaluate(() => {
      return {
        // Basic checks
        title: document.title,
        url: window.location.href,
        msalDefined: typeof window.msal !== 'undefined',
        msalInstanceExists: window.msalInstance ? true : false,
        authServiceExists: typeof window.authService !== 'undefined',
        
        // Environment detection
        isDevelopment: window.location.hostname === 'localhost' || window.location.hostname.includes('127.0.0'),
        isProduction: !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.'),
        
        // User info
        userInfo: window.userInfo || null,
        isAuthenticated: window.userInfo && window.userInfo.isAuthenticated,
        
        // Check for authentication elements
  hasLoginButton: !!Array.from(document.querySelectorAll('a,button')).some(el => /login/i.test(el.textContent || '')),
  hasUserMenu: !!document.querySelector('#userDropdown, .user-dropdown, .user-profile-link, .user-menu, .user-info, .logout-btn'),
        
        // Page content indicators
        pageContent: document.body.innerText.substring(0, 500),
        
        // Console errors
        errors: window.errors || []
      };
    });

    console.log('Detailed Authentication Status:', JSON.stringify(authStatus, null, 2));

    // Check if we're already authenticated or need to authenticate
    if (authStatus.isAuthenticated) {
      console.log('User is already authenticated');
      
      // Try to find logout functionality
  const logoutButton = page.locator('a:has-text("Sign Out"), button:has-text("Sign Out"), .logout-btn');
      const logoutVisible = await logoutButton.count() > 0;
      console.log('Logout button visible:', logoutVisible);
      
    } else if (!authStatus.msalInstanceExists) {
      console.log('MSAL instance not created - checking initialization...');
      
      // Try to manually trigger MSAL initialization
      const initResult = await page.evaluate(() => {
        try {
          if (typeof initializeAuthentication === 'function') {
            initializeAuthentication();
            return { success: true, message: 'Manual initialization called' };
          } else {
            return { success: false, message: 'initializeAuthentication function not found' };
          }
        } catch (error) {
          return { success: false, message: error.toString() };
        }
      });
      
      console.log('Manual initialization result:', initResult);
      
      // Wait and check again
      await page.waitForTimeout(3000);
      
      const postInitStatus = await page.evaluate(() => {
        return {
          msalInstanceExists: window.msalInstance ? true : false,
          authServiceExists: typeof window.authService !== 'undefined',
          userInfo: window.userInfo || null
        };
      });
      
      console.log('Post-initialization status:', postInitStatus);
    }

    // Take final screenshot
    await page.screenshot({ path: 'auth-status-check.png' });

  } catch (error) {
    console.error('Authentication status check error:', error);
    await page.screenshot({ path: 'auth-status-error.png' });
    throw error;
  }
});
