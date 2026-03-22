const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Comprehensive deployment validation', async ({ page }) => {
  try {
    console.log('🚀 Starting comprehensive deployment validation...');

  // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL, {
      waitUntil: 'networkidle',
      timeout: 60000
    });

    console.log('✅ Page loaded successfully');
    await page.waitForTimeout(3000);

    // 1. Test basic page functionality
    const pageInfo = await page.evaluate(() => {
      return {
        title: document.title,
        url: window.location.href,
        hasContent: document.body.innerText.length > 100,
        navigation: {
          hasNavigation: !!document.querySelector('nav, .navbar'),
          navLinks: Array.from(document.querySelectorAll('nav a, .navbar a')).map(a => a.textContent?.trim()).filter(Boolean),
        }
      };
    });

  console.log('📄 Page Info:', JSON.stringify(pageInfo, null, 2));
  // Title can be dynamic via UI definitions; accept common variants
  expect(pageInfo.title).toMatch(/Assessment Center|NextRung/i);
    expect(pageInfo.hasContent).toBe(true);

    // 2. Test authentication status
    const authStatus = await page.evaluate(() => {
      return {
        msalDefined: typeof window.msal !== 'undefined',
        msalInstanceExists: !!window.msalInstance,
        userInfo: window.userInfo,
        isAuthenticated: window.userInfo && window.userInfo.isAuthenticated,
        isDevelopment: window.location.hostname === 'localhost',
        isProduction: !window.location.hostname.includes('localhost')
      };
    });

    console.log('🔐 Authentication Status:', JSON.stringify(authStatus, null, 2));
    expect(authStatus.msalDefined).toBe(true);
    expect(authStatus.isProduction).toBe(true);

    // 3. Test navigation functionality
    console.log('🧭 Testing navigation...');
    
    // Click on the navigation "New Assessment" link specifically
    const newAssessmentLink = page.locator('a.nav-link').filter({ hasText: 'New Assessment' });
    await newAssessmentLink.click();
    await page.waitForTimeout(2000);

    const assessmentPageUrl = page.url();
    console.log('🆕 New Assessment page URL:', assessmentPageUrl);
    expect(assessmentPageUrl).toContain('assessment');

    // Take screenshot of assessment page
    await page.screenshot({ path: 'assessment-page.png' });

    // Go back to home
    const homeLink = page.locator('a').filter({ hasText: 'Home' });
    await homeLink.click();
    await page.waitForTimeout(2000);

    // 4. Test Help page
    console.log('❓ Testing Help page...');
    const helpLink = page.locator('a').filter({ hasText: 'Help' });
    await helpLink.click();
    await page.waitForTimeout(2000);

    const helpPageUrl = page.url();
    console.log('❓ Help page URL:', helpPageUrl);
    expect(helpPageUrl).toContain('help');

    // Take screenshot of help page
    await page.screenshot({ path: 'help-page.png' });

    // 5. Test Admin page
    console.log('👤 Testing Admin page...');
    const adminLink = page.locator('a').filter({ hasText: 'Admin' });
    await adminLink.click();
    await page.waitForTimeout(2000);

    const adminPageUrl = page.url();
    console.log('👤 Admin page URL:', adminPageUrl);
    expect(adminPageUrl).toContain('admin');

    // Take screenshot of admin page
    await page.screenshot({ path: 'admin-page.png' });

    // 6. Test logout functionality
    console.log('🚪 Testing logout functionality...');
    
    // Find user dropdown and click it
    const userDropdown = page.locator('.dropdown-toggle').first();
    await userDropdown.click();
    await page.waitForTimeout(1000);

    // Find and click logout
  const logoutLink = page.locator('a').filter({ hasText: 'Sign Out' });
    await logoutLink.click();
    await page.waitForTimeout(3000);

    // Check logout was successful
    const postLogoutAuth = await page.evaluate(() => {
      return {
        isAuthenticated: window.userInfo && window.userInfo.isAuthenticated,
        userInfo: window.userInfo,
        url: window.location.href
      };
    });

    console.log('🔓 Post-logout status:', JSON.stringify(postLogoutAuth, null, 2));
    expect(postLogoutAuth.isAuthenticated).toBe(false);

    // 7. Test application recovery after logout
    console.log('🔄 Testing application state after logout...');
    
    const currentPageContent = await page.evaluate(() => {
      return {
        hasContent: document.body.innerText.length > 50,
        pageTitle: document.title,
        mainNavigation: Array.from(document.querySelectorAll('nav a, .navbar a')).map(a => a.textContent?.trim()).filter(Boolean)
      };
    });

    console.log('📱 Application state after logout:', JSON.stringify(currentPageContent, null, 2));
    expect(currentPageContent.hasContent).toBe(true);
    expect(currentPageContent.pageTitle).toBe('Assessment Center');

    // Final screenshot
    await page.screenshot({ path: 'comprehensive-test-final.png' });

    console.log('✅ All deployment validation tests passed!');

  } catch (error) {
    console.error('❌ Comprehensive deployment validation failed:', error);
    await page.screenshot({ path: 'comprehensive-test-error.png' });
    throw error;
  }
});
