const { test, expect } = require('@playwright/test');

test.describe('Dynamic UI Pages', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
  });

  test('Admin page should load dynamic UI content from API', async ({ page }) => {
    // Navigate to admin page
    await page.click('a.nav-link[ng-href="#/admin"]');
    await page.waitForLoadState('networkidle');
    
    // Wait for UI content to load
    await page.waitForSelector('h1:has-text("Administration Panel")', { timeout: 10000 });
    
    // Verify dynamic content is displayed
    await expect(page.locator('h1')).toContainText('Administration Panel');
    await expect(page.locator('h3')).toContainText('System Management');
    await expect(page.locator('p[ng-if="ui.description"]')).toContainText('Manage groups, assessments, and system settings');
    
    // Verify groups section has dynamic content
    await expect(page.locator('h2').first()).toContainText('Groups Management');
    await expect(page.locator('a.btn:has-text("Add a New Group")')).toBeVisible();
    
    // Verify assessments section has dynamic content
    await expect(page.locator('h2').nth(1)).toContainText('Assessments Management');
  });

  test('Groups page should load dynamic UI content from API', async ({ page }) => {
    // Navigate to groups page
    await page.click('a.nav-link[ng-href="#/groups"]');
    await page.waitForLoadState('networkidle');
    
    // Wait for UI content to load
    await page.waitForSelector('h1:has-text("Assessment Groups")', { timeout: 10000 });
    
    // Verify dynamic content is displayed
    await expect(page.locator('h1')).toContainText('Assessment Groups');
    await expect(page.locator('h3')).toContainText('Available Groups');
    await expect(page.locator('p')).toContainText('Select a group to view assessments');
  });

  test('Help page should load dynamic UI content from API', async ({ page }) => {
    // Navigate to help page
    await page.click('a.nav-link[ng-href="#/help"]');
    await page.waitForLoadState('networkidle');
    
    // Wait for UI content to load
    await page.waitForSelector('h1:has-text("Help & Documentation")', { timeout: 10000 });
    
    // Verify dynamic content is displayed
    await expect(page.locator('h1')).toContainText('Help & Documentation');
    await expect(page.locator('p').first()).toContainText('Get help and guidance for using the COECheck assessment tool');
    
    // Verify GitHub link is dynamic
    await expect(page.locator('a[href*="github.com"]')).toBeVisible();
    
    // Verify video section has dynamic content
    await expect(page.locator('h2')).toContainText('Tutorial Video');
  });
});
