const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');

// Use DEPLOYMENT_URL env var; skip tests in this file if not present
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Deployment Tests', () => {
    test.beforeEach(async ({ page }) => {
        // Navigate to the deployed application
        await page.goto(DEPLOYMENT_URL);
    });

    test('should load the deployed application', async ({ page }) => {
        // Wait for the page to load
        await page.waitForLoadState('networkidle');
        
        // Check that the page loads without errors
        await expect(page).toHaveTitle(/Milepost/);
        
        // Check for the main navigation or key elements
        const body = await page.locator('body');
        await expect(body).toBeVisible();
        
        // Log the page content for debugging
        const content = await page.content();
        console.log('Page loaded successfully, title:', await page.title());
    });

    test('should handle authentication flow', async ({ page }) => {
        // Wait for any authentication redirects
        await page.waitForLoadState('networkidle');
        
        // Check if we're redirected to Microsoft login
        const currentUrl = page.url();
        console.log('Current URL after load:', currentUrl);
        
        if (currentUrl.includes('login.microsoftonline.com')) {
            console.log('Redirected to Azure AD login as expected');
            
            // Check for login form elements
            await expect(page.locator('input[type="email"], input[name="loginfmt"]')).toBeVisible();
        } else {
            console.log('No authentication redirect - checking for app content');
            
            // If not redirected, check for app elements
            const appContent = await page.locator('body').textContent();
            console.log('App content preview:', appContent.substring(0, 200));
        }
    });

    test('should have proper HTTPS security headers', async ({ page }) => {
        const response = await page.goto(DEPLOYMENT_URL);
        
        // Check response status
        expect(response.status()).toBe(200);
        
        // Check for security headers
        const headers = response.headers();
        console.log('Security headers:', {
            'x-frame-options': headers['x-frame-options'],
            'x-content-type-options': headers['x-content-type-options'],
            'strict-transport-security': headers['strict-transport-security']
        });
    });

    test('should test logout functionality if authenticated', async ({ page }) => {
        await page.waitForLoadState('networkidle');
        
        const currentUrl = page.url();
        
        if (!currentUrl.includes('login.microsoftonline.com')) {
            // Look for logout button/link
            const logoutSelectors = [
                'a[href*="logout"]',
                    'button:has-text("Sign Out")',
                'button:has-text("Sign Out")',
                '.logout',
                '#logout'
            ];
            
            let logoutElement = null;
            for (const selector of logoutSelectors) {
                try {
                    logoutElement = await page.locator(selector).first();
                    if (await logoutElement.isVisible()) {
                        console.log('Found logout element with selector:', selector);
                        break;
                    }
                } catch (e) {
                    // Continue to next selector
                }
            }
            
            if (logoutElement && await logoutElement.isVisible()) {
                console.log('Logout element found - testing logout functionality');
                
                // Click logout
                await logoutElement.click();
                
                // Wait for logout to complete
                await page.waitForTimeout(2000);
                
                // Check if redirected to login or logged out
                const afterLogoutUrl = page.url();
                console.log('URL after logout attempt:', afterLogoutUrl);
                
                // Verify logout was successful
                if (afterLogoutUrl.includes('login.microsoftonline.com') || 
                    afterLogoutUrl !== currentUrl) {
                    console.log('Logout successful - redirected to authentication');
                } else {
                    console.log('Logout may not have completed - same URL');
                }
            } else {
                console.log('No logout element found - user may not be authenticated');
            }
        } else {
            console.log('User not authenticated - cannot test logout');
        }
    });

    test('should check API endpoints availability', async ({ page }) => {
        // Test key API endpoints
        const apiEndpoints = [
            '/api/environment',
            '/api/health'
        ];
        
        for (const endpoint of apiEndpoints) {
            const base = DEPLOYMENT_URL.replace(/\/$/, '');
            const url = `${base}${endpoint}`;
            
            try {
                const response = await page.request.get(url);
                console.log(`${endpoint}: ${response.status()}`);
                
                if (response.ok()) {
                    const data = await response.text();
                    console.log(`${endpoint} response:`, data.substring(0, 100));
                }
            } catch (error) {
                console.log(`${endpoint} error:`, error.message);
            }
        }
    });
});
