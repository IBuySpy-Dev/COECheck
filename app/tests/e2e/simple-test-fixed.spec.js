const { test, expect } = require('@playwright/test');

test('Simple connectivity test', async ({ page }) => {
  await page.goto('http://localhost:3004/');
  await expect(page).toHaveTitle(/Assessment Center/);
  console.log('✅ Simple connectivity test passed');
});
