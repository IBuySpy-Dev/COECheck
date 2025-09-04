const { test, expect } = require('@playwright/test');

test('Debug what is broken', async ({ page }) => {
  console.log('🔍 Investigating what broke the site...');
  
  const errors = [];
  const failedRequests = [];
  const consoleMessages = [];
  
  // Capture all console messages
  page.on('console', msg => {
    const message = `${msg.type()}: ${msg.text()}`;
    consoleMessages.push(message);
    console.log('CONSOLE:', message);
  });
  
  // Capture failed network requests
  page.on('requestfailed', request => {
    const failure = `${request.url()} - ${request.failure().errorText}`;
    failedRequests.push(failure);
    console.log('FAILED REQUEST:', failure);
  });
  
  // Capture page errors
  page.on('pageerror', error => {
    errors.push(error.message);
    console.log('PAGE ERROR:', error.message);
  });
  
  try {
    console.log('🌐 Navigating to site...');
    await page.goto('https://app-REDACTED.azurewebsites.net/', { 
      timeout: 10000,
      waitUntil: 'domcontentloaded'
    });
    
    const title = await page.title();
    console.log('📄 Page title:', title);
    
    // Wait a bit to see what happens
    await page.waitForTimeout(3000);
    
    // Check if Angular is loaded
    const angularLoaded = await page.evaluate(() => {
      return typeof window.angular !== 'undefined';
    });
    console.log('🅰️ Angular loaded:', angularLoaded);
    
    // Check if MSAL is loaded
    const msalLoaded = await page.evaluate(() => {
      return typeof window.msal !== 'undefined';
    });
    console.log('🔐 MSAL loaded:', msalLoaded);
    
    // Check for any specific errors in console
    const hasErrors = consoleMessages.filter(msg => msg.includes('error') || msg.includes('Error')).length > 0;
    console.log('❌ Has JavaScript errors:', hasErrors);
    
    if (hasErrors) {
      console.log('📋 Error messages:');
      consoleMessages.filter(msg => msg.includes('error') || msg.includes('Error')).forEach(err => {
        console.log('  -', err);
      });
    }
    
  } catch (error) {
    console.error('❌ Navigation failed:', error.message);
  }
  
  console.log('📊 Summary:');
  console.log(`  - Console messages: ${consoleMessages.length}`);
  console.log(`  - Failed requests: ${failedRequests.length}`);
  console.log(`  - Page errors: ${errors.length}`);
});
