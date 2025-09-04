const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('Complete Authentication Flow Test', () => {
    test('should load app, authenticate in development mode, and access API successfully', async ({ page }) => {
        console.log('Testing complete authentication flow...');

        // Navigate to the application
    // Navigate to the deployed application
    await page.goto(DEPLOYMENT_URL + '/#/');

        // Wait for initial page load
        await page.waitForLoadState('networkidle');

        // Check that page loads without errors
        const title = await page.title();
        console.log('Page title:', title);
        
        // Wait for MSAL service to initialize
        await page.waitForFunction(() => {
            return window.angular && 
                   window.angular.element(document.body).injector() &&
                   window.angular.element(document.body).injector().get('msalAuthService');
        }, { timeout: 10000 });

        // Get MSAL service environment info
        const msalInfo = await page.evaluate(() => {
            const msalService = window.angular.element(document.body).injector().get('msalAuthService');
            return {
                environment: msalService.environment,
                isDevelopment: msalService.isDevelopment,
                hasAADConfig: msalService.hasAADConfig,
                reason: msalService.reason
            };
        });
        console.log('MSAL Service Info:', msalInfo);

        // Verify development mode
        expect(msalInfo.isDevelopment).toBe(true);
        expect(msalInfo.reason).toContain('Development mode or no active user');

        // Wait for and check user info
        await page.waitForFunction(() => {
            const scope = window.angular.element(document.body).scope();
            return scope && scope.userInfo && scope.userInfo.profile && scope.userInfo.profile.upn;
        }, { timeout: 5000 });

        const userInfo = await page.evaluate(() => {
            const scope = window.angular.element(document.body).scope();
            return scope.userInfo;
        });
        console.log('User Info:', userInfo);

        // Verify development user
        expect(userInfo.profile.upn).toBe('dev.user@example.com');
        expect(userInfo.profile.name).toBe('Development User');

        // Test API call by checking network requests
        let apiCallSuccessful = false;
        page.on('response', response => {
            if (response.url().includes('/api/assessments/my')) {
                console.log(`API Response: ${response.status()} ${response.statusText()}`);
                apiCallSuccessful = response.status() === 200;
            }
        });

        // Navigate to a page that makes API calls
        await page.click('a[href="#!/assessments"]');
        await page.waitForLoadState('networkidle');

        // Wait a moment for API calls to complete
        await page.waitForTimeout(2000);

        // Check if API calls were successful
        expect(apiCallSuccessful).toBe(true);

        // Check for absence of authentication errors in console
        const consoleLogs = [];
        page.on('console', msg => {
            if (msg.type() === 'error') {
                consoleLogs.push(msg.text());
            }
        });

        // Wait a bit more to capture any delayed console errors
        await page.waitForTimeout(1000);

        // Verify no authentication errors
        const authErrors = consoleLogs.filter(log => 
            log.includes('401') || 
            log.includes('Unauthorized') || 
            log.includes('authentication failed')
        );
        
        expect(authErrors.length).toBe(0);

        console.log('✅ Complete authentication flow test passed!');
    });

    test('should show assessment data loaded from API', async ({ page }) => {
        console.log('Testing assessment data loading...');

    await page.goto(DEPLOYMENT_URL + '#!/assessments');
        await page.waitForLoadState('networkidle');

        // Wait for assessments to load
        await page.waitForSelector('[data-testid="assessment-grid"], .assessment-item, .assessment-card', { timeout: 10000 });

        // Check if assessments are displayed
        const assessmentElements = await page.locator('.assessment-item, .assessment-card, [ng-repeat*="assessment"]').count();
        console.log(`Found ${assessmentElements} assessment elements`);

        expect(assessmentElements).toBeGreaterThan(0);

        console.log('✅ Assessment data loading test passed!');
    });
});
