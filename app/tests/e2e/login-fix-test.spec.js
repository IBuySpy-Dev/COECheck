const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Test login functionality after redirect URI fix', async ({ page }) => {
  try {
    // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL, {
      waitUntil: 'networkidle',
      timeout: 60000
    });

    console.log('Page loaded successfully');

    // Wait for page to fully load
    await page.waitForTimeout(3000);

    // Take initial screenshot
  await page.screenshot({ path: 'login-fix-test-initial.png' });
    // Check if we see any authentication content
    const pageContent = await page.content();
    console.log('Page title:', await page.title());

    // Look for login button or authentication elements
    const loginButton = page.locator('button:has-text("Login"), a:has-text("Login"), .login-btn');
    const isLoginVisible = await loginButton.count() > 0;
    console.log('Login button visible:', isLoginVisible);

    if (isLoginVisible) {
      console.log('Attempting to click login button...');
      await loginButton.first().click();
      
      // Wait for redirect or popup
      await page.waitForTimeout(5000);
      
      // Take screenshot after login attempt
      await page.screenshot({ path: 'login-fix-test-after-click.png' });
      
      // Check current URL and page state
      console.log('Current URL after login click:', page.url());
      console.log('Page title after login click:', await page.title());
    }

    // Check if MSAL library is loaded and working
    const msalStatus = await page.evaluate(() => {
      return {
        msalDefined: typeof window.msal !== 'undefined',
        msalInstanceExists: window.msalInstance ? true : false,
        authServiceExists: typeof window.authService !== 'undefined',
        error: window.lastError || null
      };
    });
    console.log('MSAL Status:', msalStatus);

    // Check for any authentication-related errors in console
    const consoleLogs = [];
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.text().includes('MSAL') || msg.text().includes('auth')) {
        consoleLogs.push(`${msg.type()}: ${msg.text()}`);
      }
    });

    // Wait a bit more to catch any delayed console messages
    await page.waitForTimeout(2000);
    
    if (consoleLogs.length > 0) {
      console.log('Relevant console messages:', consoleLogs);
    }

    // Final screenshot
    await page.screenshot({ path: 'login-fix-test-final.png' });

    console.log('Login fix test completed');

  } catch (error) {
    console.error('Login fix test error:', error);
    await page.screenshot({ path: 'login-fix-test-error.png' });
    throw error;
  }
});
