const { test, expect } = require('@playwright/test');

test('Debug page loading', async ({ page }) => {
  console.log('🔍 Starting debug test...');
  
  // Log all console messages
  page.on('console', msg => {
    console.log('BROWSER:', msg.text());
  });
  
  // Log all network errors
  page.on('requestfailed', request => {
    console.log('FAILED REQUEST:', request.url(), request.failure().errorText);
  });
  
  try {
    // Try to navigate with a shorter timeout
    await page.goto('https://app-REDACTED.azurewebsites.net/', { 
      timeout: 15000,
      waitUntil: 'domcontentloaded' // Don't wait for all resources
    });
    
    console.log('✅ Page navigation successful');
    
    // Check if HTML title loaded
    const title = await page.title();
    console.log('📄 Page title:', title);
    
    // Wait a bit and see what console messages we get
    await page.waitForTimeout(5000);
    
  } catch (error) {
    console.error('❌ Navigation failed:', error.message);
    
    // Try to get any content that did load
    const content = await page.content();
    console.log('📄 Partial content length:', content.length);
  }
});
