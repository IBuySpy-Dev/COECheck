const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test('Simple authentication status check', async ({ page }) => {
  try {
  // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL, {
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
        
        // Page content indicators - first 500 chars
        pageContent: document.body.innerText.substring(0, 500),
        
        // Get all button text to see what's available
        allButtons: Array.from(document.querySelectorAll('button')).map(btn => btn.textContent?.trim()).filter(text => text),
        allLinks: Array.from(document.querySelectorAll('a')).map(link => link.textContent?.trim()).filter(text => text),
        
        // Check specific navigation elements
        hasNavigation: !!document.querySelector('nav, .navbar, .navigation'),
        hasHeader: !!document.querySelector('header, .header'),
        
        // Console errors
        errors: window.errors || []
      };
    });

    console.log('Authentication Status:', JSON.stringify(authStatus, null, 2));

    // Now let's try to see if we can manually initialize MSAL
    if (!authStatus.msalInstanceExists && authStatus.msalDefined) {
      console.log('MSAL is defined but instance not created. Checking initialization...');
      
      // Check what initialization functions are available
      const initFunctions = await page.evaluate(() => {
        const functions = [];
        if (typeof initializeAuthentication === 'function') functions.push('initializeAuthentication');
        if (typeof window.initializeAuthentication === 'function') functions.push('window.initializeAuthentication');
        if (typeof setupMsal === 'function') functions.push('setupMsal');
        if (typeof window.setupMsal === 'function') functions.push('window.setupMsal');
        
        return {
          availableFunctions: functions,
          msalConfig: window.msalConfig || null,
          environment: window.environment || null
        };
      });
      
      console.log('Available initialization functions:', initFunctions);
    }

    // Check if we're in an authenticated state by looking at the current page
    const currentPageAnalysis = await page.evaluate(() => {
      // Look for specific Milepost application elements
      const appElements = {
        hasAssessmentContent: !!document.querySelector('[ng-controller*="Assessment"], .assessment'),
        hasHomeContent: !!document.querySelector('[ng-controller*="Home"], .home'),
        hasLoginPrompt: document.body.innerText.toLowerCase().includes('login') || 
                       document.body.innerText.toLowerCase().includes('sign in'),
        hasUserInterface: !!document.querySelector('.user-menu, .logout, [ng-show*="user"]'),
        mainContent: document.querySelector('main, .main-content, [ng-view]')?.innerHTML?.substring(0, 200) || 'No main content found'
      };
      
      return appElements;
    });
    
    console.log('Current page analysis:', currentPageAnalysis);

    // Take screenshot for visual confirmation
    await page.screenshot({ path: 'simple-auth-check.png' });

  } catch (error) {
    console.error('Simple authentication status check error:', error);
    await page.screenshot({ path: 'simple-auth-error.png' });
    throw error;
  }
});
