const { test, expect } = require('@playwright/test');

test('Quick connectivity test', async ({ page }) => {
  console.log('🔍 Testing basic connectivity...');
  
  try {
    await page.goto('https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/', { timeout: 15000 });
    
    // Wait for basic page load
    await page.waitForTimeout(5000);
    
    const title = await page.title();
    console.log('📄 Page title:', title);
    
    // Check for console errors
    const logs = [];
    page.on('console', msg => {
      logs.push({
        type: msg.type(),
        text: msg.text()
      });
    });
    
    // Wait a bit more for console messages
    await page.waitForTimeout(3000);
    
    console.log('📊 Console logs (last 10):');
    logs.slice(-10).forEach(log => {
      console.log(`${log.type}: ${log.text}`);
    });
    
    const hasErrors = logs.some(log => log.type === 'error');
    console.log('❌ Has errors:', hasErrors);
    
    await page.screenshot({ path: 'quick-connectivity-test.png' });
    console.log('✅ Basic connectivity test completed');
    
  } catch (error) {
    console.error('❌ Connectivity test failed:', error.message);
    throw error;
  }
});
