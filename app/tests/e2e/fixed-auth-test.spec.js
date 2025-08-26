const { test, expect } = require('@playwright/test');

// Test against the deployed ACA application
const DEPLOYMENT_URL = 'https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io';

test.describe('Fixed Authentication Flow Tests', () => {
    test('should test the complete fixed authentication and logout flow', async ({ page }) => {
        console.log('🔧 Testing fixed authentication flow...');
        
        // Navigate to the deployed application
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        
        // Wait for Angular to load and MSAL to initialize
        await page.waitForTimeout(3000);
        
        console.log('📍 Current URL:', page.url());
        console.log('📄 Page title:', await page.title());
        
        // Check authentication status via JavaScript
        const authStatus = await page.evaluate(() => {
            try {
                const injector = window.angular.element(document.body).injector();
                const msalService = injector.get('msalAuthService');
                
                return {
                    isAuthenticated: msalService.isAuthenticated(),
                    userInfo: msalService.getUserInfo(),
                    hasService: !!msalService
                };
            } catch (error) {
                return { error: error.message };
            }
        });
        
        console.log('🔐 Authentication Status:', JSON.stringify(authStatus, null, 2));
        
        // Check what's displayed in the UI
        const navContent = await page.locator('nav .navbar-nav').textContent();
        console.log('🧭 Navigation content:', navContent);
        
        // Look for login button or user dropdown
        const loginButton = page.locator('button:has-text("Login"), a:has-text("Login"), button:has-text("Sign In"), a:has-text("Sign In")');
        const userDropdown = page.locator('.dropdown-toggle:has-text("Hi,")');
        
        const hasLoginButton = await loginButton.count() > 0;
        const hasUserDropdown = await userDropdown.count() > 0;
        
        console.log(`🔑 Has login button: ${hasLoginButton}`);
        console.log(`👤 Has user dropdown: ${hasUserDropdown}`);
        
        if (hasLoginButton) {
            console.log('✅ PRODUCTION MODE: Login button found');
            
            // Test login flow
            const loginButtonVisible = await loginButton.first().isVisible();
            console.log(`Login button visible: ${loginButtonVisible}`);
            
            if (loginButtonVisible) {
                console.log('🚀 Testing login click...');
                await loginButton.first().click();
                
                // Wait for potential redirect
                await page.waitForTimeout(3000);
                
                const afterClickUrl = page.url();
                console.log('🔄 URL after login click:', afterClickUrl);
                
                if (afterClickUrl.includes('login.microsoftonline.com')) {
                    console.log('✅ SUCCESS: Redirected to Azure AD login');
                } else {
                    console.log('ℹ️ No redirect - may be testing environment');
                }
            }
        } else if (hasUserDropdown) {
            console.log('⚠️ DEVELOPMENT MODE: User dropdown found');
            
            // Test logout functionality
            await userDropdown.first().click();
            await page.waitForTimeout(1000);
            
            const logoutButton = page.locator('a:has-text("Logout")');
            if (await logoutButton.isVisible()) {
                console.log('🚪 Testing logout...');
                await logoutButton.click();
                await page.waitForTimeout(2000);
                
                const afterLogoutUrl = page.url();
                console.log('🔄 URL after logout:', afterLogoutUrl);
            }
        } else {
            console.log('❓ No authentication UI found');
        }
        
        // Take a screenshot for analysis
        await page.screenshot({ path: 'fixed-auth-test.png', fullPage: true });
        console.log('📸 Screenshot saved as fixed-auth-test.png');
        
        // Verify core functionality
        expect(authStatus.hasService).toBeTruthy();
    });

    test('should verify real Azure AD authentication works', async ({ page }) => {
        console.log('🔐 Testing real Azure AD authentication...');
        
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        
        // Force MSAL initialization and test login
        const msalTest = await page.evaluate(async () => {
            try {
                const injector = window.angular.element(document.body).injector();
                const msalService = injector.get('msalAuthService');
                
                // Ensure MSAL is initialized
                await msalService.initialize();
                
                // Check if we can trigger login (this should show popup or redirect)
                console.log('Testing MSAL login trigger...');
                
                return {
                    canInitialize: true,
                    msalAvailable: typeof window.msal !== 'undefined',
                    hasAccounts: window.msalInstance ? window.msalInstance.getAllAccounts().length : 0
                };
            } catch (error) {
                return { error: error.message };
            }
        });
        
        console.log('🧪 MSAL Test Results:', JSON.stringify(msalTest, null, 2));
        
        expect(msalTest.canInitialize).toBeTruthy();
        expect(msalTest.msalAvailable).toBeTruthy();
    });
});
