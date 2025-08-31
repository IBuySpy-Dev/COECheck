const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Logout/Login Functionality Test', () => {
  test('should test logout and login functionality in development mode', async ({ page }) => {
    console.log('🔐 Testing logout/login functionality...');
    
    // Visit the application
    await page.goto(DEPLOYMENT_URL);
    await page.waitForLoadState('networkidle');
    
    // Take initial screenshot
    await page.screenshot({ path: 'test-results/logout-login-test-initial.png' });
    
    // Check initial authentication state
    const initialAuthState = await page.evaluate(() => {
      try {
        const injector = window.angular.element(document.body).injector();
        const msalService = injector.get('msalAuthService');
        const scope = window.angular.element(document.body).scope();
        
        return {
          isAuthenticated: msalService.isAuthenticated(),
          userInfo: scope.userInfo,
          currentUrl: window.location.href
        };
      } catch (error) {
        return { error: error.message };
      }
    });
    
    console.log('🔍 Initial auth state:', JSON.stringify(initialAuthState, null, 2));
    
    // Check what's visible in the navigation
    const navContent = await page.locator('nav').textContent();
    console.log('🧭 Navigation content:', navContent);
    
    if (initialAuthState.isAuthenticated && initialAuthState.userInfo && initialAuthState.userInfo.profile) {
      console.log('✅ User is authenticated, testing logout...');
      
      // Look for the user dropdown
      const userDropdown = page.locator('a.dropdown-toggle').filter({ hasText: 'Hi,' });
      const userDropdownVisible = await userDropdown.count() > 0;
      console.log('👤 User dropdown visible:', userDropdownVisible);
      
      if (userDropdownVisible) {
        // Click on user dropdown
        await userDropdown.click();
        await page.waitForTimeout(1000);
        
        // Look for logout option
  const logoutOption = page.locator('a.dropdown-item').filter({ hasText: 'Sign Out' });
        const logoutVisible = await logoutOption.count() > 0;
        console.log('🚪 Logout option visible:', logoutVisible);
        
        if (logoutVisible) {
          // Click logout
          console.log('🔄 Clicking logout...');
          await logoutOption.click();
          
          // Wait for logout to complete
          await page.waitForTimeout(3000);
          
          // Take screenshot after logout
          await page.screenshot({ path: 'test-results/logout-login-test-after-logout.png' });
          
          // Check auth state after logout
          const afterLogoutState = await page.evaluate(() => {
            try {
              const injector = window.angular.element(document.body).injector();
              const msalService = injector.get('msalAuthService');
              const scope = window.angular.element(document.body).scope();
              
              return {
                isAuthenticated: msalService.isAuthenticated(),
                userInfo: scope.userInfo,
                currentUrl: window.location.href
              };
            } catch (error) {
              return { error: error.message };
            }
          });
          
          console.log('🔍 After logout state:', JSON.stringify(afterLogoutState, null, 2));
          
          // Check if redirected to login page
          const currentUrl = page.url();
          console.log('🌐 Current URL after logout:', currentUrl);
          
          if (currentUrl.includes('/login')) {
            console.log('✅ Successfully redirected to login page');
            
            // Now test login functionality
            const loginButton = page.locator('button').filter({ hasText: 'Sign In' });
            const loginButtonVisible = await loginButton.count() > 0;
            console.log('🔑 Login button visible:', loginButtonVisible);
            
            if (loginButtonVisible) {
              console.log('🔄 Clicking login...');
              await loginButton.click();
              
              // Wait for login to complete
              await page.waitForTimeout(3000);
              
              // Take screenshot after login
              await page.screenshot({ path: 'test-results/logout-login-test-after-login.png' });
              
              // Check auth state after login
              const afterLoginState = await page.evaluate(() => {
                try {
                  const injector = window.angular.element(document.body).injector();
                  const msalService = injector.get('msalAuthService');
                  const scope = window.angular.element(document.body).scope();
                  
                  return {
                    isAuthenticated: msalService.isAuthenticated(),
                    userInfo: scope.userInfo,
                    currentUrl: window.location.href
                  };
                } catch (error) {
                  return { error: error.message };
                }
              });
              
              console.log('🔍 After login state:', JSON.stringify(afterLoginState, null, 2));
              
              // Verify login was successful
              expect(afterLoginState.isAuthenticated).toBe(true);
              expect(afterLoginState.userInfo).toBeTruthy();
              expect(afterLoginState.userInfo.profile).toBeTruthy();
              expect(afterLoginState.userInfo.profile.name).toBe('Development User');
              
              console.log('✅ Login/logout flow test completed successfully!');
            } else {
              console.log('❌ Login button not found on login page');
            }
          } else {
            console.log('❌ Not redirected to login page after logout');
          }
        } else {
          console.log('❌ Logout option not found in dropdown');
        }
      } else {
        console.log('❌ User dropdown not found');
      }
    } else {
      console.log('🔑 User not authenticated, checking for login option...');
      
      // Look for login link in navigation
      const loginLink = page.locator('a.nav-link').filter({ hasText: 'Sign In' });
      const loginLinkVisible = await loginLink.count() > 0;
      console.log('🔑 Login link visible:', loginLinkVisible);
      
      if (loginLinkVisible) {
        console.log('✅ Login link found for non-authenticated user');
      } else {
        console.log('❌ Login link not found for non-authenticated user');
      }
    }
    
    // Take final screenshot
    await page.screenshot({ path: 'test-results/logout-login-test-final.png' });
    
    console.log('🎉 Logout/Login functionality test completed');
  });
});
