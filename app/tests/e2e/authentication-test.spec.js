const { test, expect } = require('@playwright/test');

// Test against the deployed ACA application
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Authentication and Logout Tests', () => {
    test.beforeEach(async ({ page }) => {
        // Set up longer timeouts for authentication flows
        page.setDefaultTimeout(30000);
    });

    test('should test complete authentication flow and logout', async ({ page }) => {
        console.log('Starting authentication flow test...');
        
        // Navigate to the deployed application
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        
        console.log('Initial URL:', page.url());
        console.log('Page title:', await page.title());
        
        // Check if we can see any login/authentication elements
        const loginButtons = await page.locator('button:has-text("Login"), button:has-text("Sign In"), a:has-text("Login"), a:has-text("Sign In")').all();
        console.log('Found login buttons:', loginButtons.length);
        
        if (loginButtons.length > 0) {
            console.log('Found login button, clicking it...');
            await loginButtons[0].click();
            
            // Wait for potential redirect to Azure AD
            await page.waitForTimeout(3000);
            await page.waitForLoadState('networkidle');
            
            console.log('After login click URL:', page.url());
            
            if (page.url().includes('login.microsoftonline.com')) {
                console.log('✅ Successfully redirected to Azure AD login');
                
                // Check for email input field
                const emailInput = page.locator('input[type="email"], input[name="loginfmt"], input[placeholder*="Email"]');
                if (await emailInput.isVisible()) {
                    console.log('✅ Azure AD login form is visible');
                }
            }
        } else {
            console.log('No explicit login button found, checking if already authenticated...');
            
            // Look for authentication status indicators
            const userInfo = await page.locator('.user-info, .user-name, [data-testid="user"]').textContent().catch(() => null);
            if (userInfo) {
                console.log('Found user info:', userInfo);
            }
            
            try {
                // Ensure mobile navbar is expanded before opening dropdown
                const toggler = page.locator('.navbar-toggler');
                if (await toggler.isVisible()) {
                    await toggler.click();
                    await page.waitForSelector('#navbarNav.collapse.show, #navbarNav[aria-expanded="true"]', { timeout: 2000 }).catch(() => {});
                }

                // Open the user dropdown
                const dropdown = page.locator('#userDropdown, .user-profile-link, .user-dropdown .dropdown-toggle').first();
                if (await dropdown.count() > 0) {
                    await dropdown.click();
                    await page.waitForSelector('.dropdown-menu', { state: 'visible', timeout: 2000 }).catch(() => {});
                }
            } catch (e) {
                console.log('Navbar/dropdown interaction skipped due to page state:', e.message || e);
            }

            // Look for sign out element
            const logoutSelectors = [
                'a.dropdown-item:has-text("Sign Out")',
                'button:has-text("Sign Out")'
            ];
            
            let foundLogout = false;
            for (const selector of logoutSelectors) {
                const element = page.locator(selector);
                if (await element.count() > 0) {
                    console.log(`Found logout element with selector: ${selector}`);
                    foundLogout = true;
                    
                    // Test logout functionality
                    await element.first().click();
                    await page.waitForTimeout(2000);
                    
                    const afterLogoutUrl = page.url();
                    console.log('URL after logout:', afterLogoutUrl);
                    
                    if (afterLogoutUrl.includes('login.microsoftonline.com') || afterLogoutUrl !== DEPLOYMENT_URL + '/#/') {
                        console.log('✅ Logout successful - redirected');
                    }
                    break;
                }
            }
            
            if (!foundLogout) {
                console.log('❌ No logout functionality found - may indicate authentication issues');
            }
        }
        
        // Check for Angular/MSAL integration
        const msalElement = await page.evaluate(() => {
            return {
                msalInstance: typeof window.msalInstance !== 'undefined',
                msalAuth: typeof window.msalAuth !== 'undefined',
                angular: typeof window.angular !== 'undefined'
            };
        });
        
        console.log('Frontend integration check:', msalElement);
    });

    test('should test authentication state via API', async ({ page }) => {
        // Test the environment API to check authentication configuration
        const response = await page.request.get(`${DEPLOYMENT_URL}/api/environment`);
        expect(response.ok()).toBeTruthy();
        
        const envData = await response.json();
        console.log('Environment data:', envData);
        
        // Verify AAD configuration is present
        expect(envData.aad_client_id).toBeDefined();
        expect(envData.aad_tenant_id).toBeDefined();
        
        console.log('✅ AAD configuration properly exposed to frontend');
    });

    test('should check authentication headers and middleware', async ({ page }) => {
        // Test authenticated endpoints to see how they respond
        const protectedEndpoints = [
            '/api/assessments',
            '/api/groups',
            '/api/admin/users'
        ];
        
        for (const endpoint of protectedEndpoints) {
            try {
                const response = await page.request.get(`${DEPLOYMENT_URL}${endpoint}`);
                console.log(`${endpoint}: ${response.status()}`);
                
                if (response.status() === 401) {
                    console.log(`✅ ${endpoint} properly requires authentication`);
                } else if (response.status() === 200) {
                    console.log(`ℹ️ ${endpoint} accessible (may be using fallback data)`);
                } else {
                    console.log(`⚠️ ${endpoint} unexpected status: ${response.status()}`);
                }
            } catch (error) {
                console.log(`❌ ${endpoint} error:`, error.message);
            }
        }
    });

    test('should verify MSAL library and service are loaded', async ({ page }) => {
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        
        // Check if MSAL library is loaded and msalAuthService is resolvable via Angular injector
        const msalCheck = await page.evaluate(() => {
            const result = {
                msalLibrary: typeof window.msal !== 'undefined',
                msalInstanceGlobal: typeof window.msalInstance !== 'undefined',
                msalServiceResolvable: false
            };
            try {
                if (window.angular) {
                    const injector = window.angular.element(document.body).injector();
                    const svc = injector && injector.get('msalAuthService');
                    result.msalServiceResolvable = !!svc;
                }
            } catch (e) {
                result.msalServiceResolvable = false;
            }
            return result;
        });
        
        console.log('MSAL integration status:', msalCheck);
        
        if (msalCheck.msalLibrary) {
            console.log('✅ MSAL library is loaded');
        } else {
            console.log('❌ MSAL library not detected');
        }

        expect(msalCheck.msalLibrary).toBeTruthy();
        expect(msalCheck.msalServiceResolvable).toBeTruthy();
    });
});
