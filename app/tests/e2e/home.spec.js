// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Home Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004');
  });

  test('should display welcome message and navigation', async ({ page }) => {
    // Check that the main heading is present
    await expect(page.locator('h1:has-text("Welcome to the COECheck Tool")')).toBeVisible();
    
    // Wait for the TopNavController to set userInfo and navigation to become visible
    await page.waitForFunction(() => {
      const nav = document.querySelector('ul.navbar-nav');
      return nav && nav.textContent && nav.textContent.includes('Home');
    }, { timeout: 10000 });
    
    // Check navigation items
    await expect(page.locator('a.nav-link[ng-href="#/"]:has-text("Home")')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/groups"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/assessments/new"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/admin"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/help"]')).toBeVisible();
  });

  test('should show assessments table', async ({ page }) => {
    // Check that the assessments table exists
    await expect(page.locator('table.table')).toBeVisible();
    
    // Check table headers
    await expect(page.locator('th:has-text("Group")')).toBeVisible();
    await expect(page.locator('th:has-text("Assessment Date")')).toBeVisible();
    await expect(page.locator('th:has-text("Performed By")')).toBeVisible();
  });

  test('should navigate to new assessment when create link is clicked', async ({ page }) => {
    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await expect(page.locator('h1:has-text("Create a New Assessment")')).toBeVisible();
  });

  test('should navigate to groups page', async ({ page }) => {
    await page.click('a.nav-link[ng-href="#/groups"]');
    await expect(page.locator('h1:has-text("Groups")')).toBeVisible();
  });

  test('should navigate to admin page', async ({ page }) => {
    await page.click('a.nav-link[ng-href="#/admin"]');
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
  });

  test('should navigate to help page', async ({ page }) => {
    await page.click('a.nav-link[ng-href="#/help"]');
    await expect(page.locator('h1:has-text("Help")')).toBeVisible();
  });
});
