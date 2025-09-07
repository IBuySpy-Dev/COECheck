const { test, expect } = require('@playwright/test');

console.log('🧪 Simple E2E test - using direct script execution');

test('Simple connectivity test', async ({ page }) => {
  console.log('📡 Connecting to http://localhost:3004/');
  await page.goto('http://localhost:3004/');
  
  console.log('🔍 Checking page title...');
  await expect(page).toHaveTitle(/Assessment Center/);
  
  console.log('✅ Simple connectivity test passed');
});
