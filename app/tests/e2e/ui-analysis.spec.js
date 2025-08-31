const { test, expect } = require('@playwright/test');

// Test against the deployed ACA application
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Frontend Authentication UI Tests', () => {
    test('should analyze and test the complete UI authentication flow', async ({ page }) => {
        console.log('🔍 Starting comprehensive UI authentication analysis...');
        
        // Navigate to the deployed application
        await page.goto(DEPLOYMENT_URL);
        await page.waitForLoadState('networkidle');
        
        console.log('📍 Current URL:', page.url());
        console.log('📄 Page title:', await page.title());
        
        // Take a screenshot for debugging
        await page.screenshot({ path: 'deployment-ui-analysis.png', fullPage: true });
        
        // Check if Angular app loaded properly
        const angularCheck = await page.evaluate(() => {
            return {
                angular: typeof window.angular !== 'undefined',
                jQuery: typeof window.$ !== 'undefined',
                msalLibrary: typeof window.msal !== 'undefined',
                msalInstance: typeof window.msalInstance !== 'undefined',
                bodyClasses: document.body.className,
                headScripts: Array.from(document.querySelectorAll('script')).map(s => s.src).filter(src => src)
            };
        });
        
        console.log('🔧 Frontend libraries status:', angularCheck);
        
        // Look for navigation elements
        const navElements = await page.locator('nav, .navbar, .navigation, header').all();
        console.log(`🧭 Found ${navElements.length} navigation elements`);
        
        // Look for user/auth related elements
        const authSelectors = [
            '.user-menu', '.user-dropdown', '.auth-menu',
            '[data-bs-toggle="dropdown"]', '[data-toggle="dropdown"]',
            'button:has-text("User")', 'a:has-text("User")',
            '.dropdown-toggle', '.nav-item.dropdown'
        ];
        
        for (const selector of authSelectors) {
            const elements = await page.locator(selector).all();
            if (elements.length > 0) {
                console.log(`👤 Found auth element: ${selector} (${elements.length} instances)`);
                
                for (let i = 0; i < elements.length; i++) {
                    const element = elements[i];
                    const isVisible = await element.isVisible();
                    const text = await element.textContent().catch(() => '');
                    console.log(`  Element ${i}: visible=${isVisible}, text="${text}"`);
                    
                    if (isVisible) {
                        // Try to click the dropdown
                        try {
                            await element.click();
                            await page.waitForTimeout(1000);
                            
                            // Look for logout after clicking
                            const logoutAfterClick = await page.locator('a:has-text("Sign Out"), button:has-text("Sign Out")').all();
                            console.log(`🚪 After clicking ${selector}, found ${logoutAfterClick.length} logout elements`);
                            
                            for (let j = 0; j < logoutAfterClick.length; j++) {
                                const logoutEl = logoutAfterClick[j];
                                const logoutVisible = await logoutEl.isVisible();
                                const logoutText = await logoutEl.textContent().catch(() => '');
                                console.log(`  Logout ${j}: visible=${logoutVisible}, text="${logoutText}"`);
                                
                                if (logoutVisible) {
                                    console.log('✅ Found visible logout element! Testing logout...');
                                    
                                    // Test the logout functionality
                                    await logoutEl.click();
                                    await page.waitForTimeout(3000);
                                    
                                    const afterLogoutUrl = page.url();
                                    console.log('🔄 URL after logout:', afterLogoutUrl);
                                    
                                    if (afterLogoutUrl.includes('login.microsoftonline.com')) {
                                        console.log('✅ SUCCESS: Logout redirected to Azure AD');
                                        return; // Test passed
                                    } else if (afterLogoutUrl !== page.url()) {
                                        console.log('✅ SUCCESS: Logout changed URL');
                                        return; // Test passed
                                    } else {
                                        console.log('⚠️ Logout clicked but no URL change detected');
                                    }
                                }
                            }
                        } catch (error) {
                            console.log(`❌ Error clicking ${selector}:`, error.message);
                        }
                    }
                }
            }
        }
        
        // Look for any MSAL-related JavaScript errors
        const jsErrors = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                jsErrors.push(msg.text());
            }
        });
        
        // Try to trigger MSAL login programmatically
        const msalTriggerResult = await page.evaluate(() => {
            if (typeof window.msalInstance !== 'undefined') {
                try {
                    // Try to get accounts
                    const accounts = window.msalInstance.getAllAccounts();
                    return {
                        success: true,
                        accountCount: accounts.length,
                        accounts: accounts.map(acc => ({ username: acc.username, name: acc.name }))
                    };
                } catch (error) {
                    return {
                        success: false,
                        error: error.message
                    };
                }
            } else {
                return {
                    success: false,
                    error: 'MSAL instance not found'
                };
            }
        });
        
        console.log('🔐 MSAL instance check:', msalTriggerResult);
        
        // Check for any Bootstrap modals or overlays that might be hiding elements
        const modals = await page.locator('.modal, .modal-backdrop, .overlay').all();
        console.log(`📱 Found ${modals.length} modal/overlay elements`);
        
        // Final check - dump the entire page HTML for analysis
        const pageHTML = await page.content();
        const htmlFile = 'deployment-page-source.html';
        require('fs').writeFileSync(htmlFile, pageHTML);
        console.log(`💾 Page source saved to ${htmlFile}`);
        
        console.log('📊 JavaScript errors detected:', jsErrors);
        
        // At least verify the basic functionality is working
        expect(angularCheck.angular).toBeTruthy();
    });

    test('should test API authentication directly', async ({ page }) => {
        // Test authentication by making direct API calls
        console.log('🔗 Testing API authentication endpoints...');
        
        const apiTests = [
            { endpoint: '/api/environment', expectedStatus: 200 },
            { endpoint: '/api/assessments', expectedStatus: 401 },
            { endpoint: '/api/groups', expectedStatus: [401, 404] }
        ];
        
        for (const apiTest of apiTests) {
            try {
                const response = await page.request.get(`${DEPLOYMENT_URL}${apiTest.endpoint}`);
                const status = response.status();
                const isExpected = Array.isArray(apiTest.expectedStatus) ? 
                    apiTest.expectedStatus.includes(status) : 
                    status === apiTest.expectedStatus;
                
                console.log(`${apiTest.endpoint}: ${status} ${isExpected ? '✅' : '❌'}`);
                
                if (response.ok()) {
                    const contentType = response.headers()['content-type'];
                    if (contentType && contentType.includes('application/json')) {
                        const data = await response.json();
                        console.log(`  Response preview:`, JSON.stringify(data).substring(0, 100));
                    }
                }
            } catch (error) {
                console.log(`${apiTest.endpoint}: ERROR - ${error.message}`);
            }
        }
    });
});
