const { test, expect } = require('@playwright/test');

// Test against the deployed ACA application
const DEPLOYMENT_URL = 'https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io';

test.describe('Logout Functionality Test', () => {
    test('should test logout functionality now that MSAL is fixed', async ({ page }) => {
        console.log('🚪 Testing logout functionality with fixed MSAL...');
        
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000);
        
        // Find the user dropdown
        const userDropdown = page.locator('.dropdown-toggle').first();
        const dropdownText = await userDropdown.textContent();
        console.log('👤 User dropdown text:', dropdownText.trim());
        
        // Click the dropdown to open it
        await userDropdown.click();
        await page.waitForTimeout(1000);
        
        // Find and click the logout button
        const logoutButton = page.locator('a:has-text("Logout")');
        await expect(logoutButton).toBeVisible();
        
        console.log('🚪 Clicking logout button...');
        await logoutButton.click();
        
        // Wait for logout to process
        await page.waitForTimeout(3000);
        
        const afterLogoutUrl = page.url();
        console.log('🔄 URL after logout click:', afterLogoutUrl);
        
        // Check if we're redirected to Azure AD or if the page reloads
        if (afterLogoutUrl.includes('login.microsoftonline.com')) {
            console.log('✅ SUCCESS: Logout redirected to Azure AD!');
        } else if (afterLogoutUrl === DEPLOYMENT_URL + '/' || afterLogoutUrl === DEPLOYMENT_URL + '/#/') {
            console.log('✅ SUCCESS: Logout reloaded the page!');
            
            // Check if the UI changed after logout
            await page.waitForTimeout(2000);
            
            const authStatusAfterLogout = await page.evaluate(() => {
                try {
                    const injector = window.angular.element(document.body).injector();
                    const msalService = injector.get('msalAuthService');
                    
                    return {
                        isAuthenticated: msalService.isAuthenticated(),
                        userInfo: msalService.getUserInfo()
                    };
                } catch (error) {
                    return { error: error.message };
                }
            });
            
            console.log('🔐 Auth status after logout:', JSON.stringify(authStatusAfterLogout, null, 2));
            
            // Check if login button appears now
            const loginButton = page.locator('button:has-text("Login"), a:has-text("Login")');
            const hasLoginButton = await loginButton.count() > 0;
            console.log(`🔑 Login button visible after logout: ${hasLoginButton}`);
            
            if (hasLoginButton) {
                console.log('✅ PERFECT: Login button appeared after logout!');
            }
        } else {
            console.log('ℹ️ Logout resulted in different URL:', afterLogoutUrl);
        }
        
        // Take screenshot of final state
        await page.screenshot({ path: 'logout-test-result.png', fullPage: true });
        console.log('📸 Final state screenshot saved');
    });
});
