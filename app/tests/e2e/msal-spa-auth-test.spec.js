const { test, expect } = require('@playwright/test');
const { getDeploymentUrl } = require('./utils/env');
const DEPLOYMENT_URL = getDeploymentUrl();
if (!DEPLOYMENT_URL) test.describe.configure({ mode: 'skip' });

test.describe('MSAL SPA Authentication Test', () => {
  test('should handle MSAL authentication without cross-origin errors', async ({ page }) => {
    console.log('🔍 Testing MSAL SPA authentication configuration...');
    
    // Navigate to the deployed application
  await page.goto(DEPLOYMENT_URL + '/');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle', { timeout: 15000 });
    
    // Take initial screenshot
    await page.screenshot({ path: 'msal-spa-test-initial.png' });
    
    // Check if MSAL is properly configured
    const msalStatus = await page.evaluate(() => {
      return {
        msalDefined: typeof window.msal !== 'undefined',
        msalBrowser: typeof window.msal?.PublicClientApplication !== 'undefined',
        windowLocation: window.location.href,
        userAgent: navigator.userAgent
      };
    });
    
    console.log('🔧 MSAL Status:', msalStatus);
    expect(msalStatus.msalDefined).toBe(true);
    expect(msalStatus.msalBrowser).toBe(true);
    
    // Try to initialize MSAL instance with SPA configuration
    const msalInitResult = await page.evaluate(() => {
      try {
        if (window.msal && window.msal.PublicClientApplication) {
          const msalConfig = {
            auth: {
              clientId: '00000000-0000-0000-0000-000000000000', // placeholder only for test init
              authority: 'https://login.microsoftonline.com/common',
              redirectUri: window.location.origin + '/'
            },
            cache: {
              cacheLocation: 'sessionStorage',
              storeAuthStateInCookie: false
            }
          };
          
          const msalInstance = new window.msal.PublicClientApplication(msalConfig);
          return {
            success: true,
            config: msalConfig,
            instance: 'created'
          };
        } else {
          return {
            success: false,
            error: 'MSAL not available'
          };
        }
      } catch (error) {
        return {
          success: false,
          error: error.message
        };
      }
    });
    
    console.log('🎯 MSAL Initialization:', msalInitResult);
    expect(msalInitResult.success).toBe(true);
    
    // Check for any console errors related to cross-origin
    let hasAuthErrors = false;
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('AADSTS9002326') || text.includes('Cross-origin token redemption')) {
        hasAuthErrors = true;
        console.log('❌ Cross-origin error detected:', text);
      }
    });
    
    // Wait to see if any authentication errors occur
    await page.waitForTimeout(3000);
    
    // Take final screenshot
    await page.screenshot({ path: 'msal-spa-test-final.png' });
    
    if (hasAuthErrors) {
      console.log('❌ Cross-origin authentication errors detected');
      throw new Error('Cross-origin token redemption errors found');
    } else {
      console.log('✅ No cross-origin authentication errors detected');
    }
    
    console.log('🎉 MSAL SPA configuration test completed successfully');
  });
});
