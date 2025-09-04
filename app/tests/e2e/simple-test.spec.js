const { test, expect } = require('@playwright/test');

test('Simple connectivity test', async ({ page }) => {
  await page.goto('http://localhost:3001');
  await expect(page).toHaveTitle(/COECheck/);
  console.log('✅ Simple connectivity test passed');
});
