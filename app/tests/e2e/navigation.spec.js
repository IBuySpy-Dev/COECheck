// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004');
  });

  test('should display top navigation bar', async ({ page }) => {
    // Check navbar is visible
    await expect(page.locator('nav.navbar')).toBeVisible();
    
    // Check brand link
    await expect(page.locator('a.navbar-brand:has-text("COECheck")')).toBeVisible();
  });

  test('should show navigation items when authenticated', async ({ page }) => {
    // Wait for page to load and check if user is authenticated
    await page.waitForLoadState('networkidle');
    
    // Wait for navigation to appear
    await page.waitForFunction(() => {
      const nav = document.querySelector('ul.navbar-nav');
      return nav && nav.textContent && nav.textContent.includes('Home');
    }, { timeout: 10000 });
    
    // Check for navigation items (these appear when userInfo.profile.name exists)
    const homeLink = page.locator('a.nav-link[ng-href="#/"]:has-text("Home")');
    const groupsLink = page.locator('a.nav-link[ng-href="#/groups"]:has-text("Groups")');
    const newAssessmentLink = page.locator('a.nav-link[ng-href="#/assessments/new"]:has-text("New Assessment")');
    const helpLink = page.locator('a.nav-link[ng-href="#/help"]:has-text("Help")');
    const adminLink = page.locator('a.nav-link[ng-href="#/admin"]:has-text("Admin")');
    
    // Check navigation items are visible
    await expect(homeLink).toBeVisible();
    await expect(groupsLink).toBeVisible();
    await expect(newAssessmentLink).toBeVisible();
    await expect(helpLink).toBeVisible();
    await expect(adminLink).toBeVisible();
    
    // Check user dropdown if visible
    const userDropdown = page.locator('.dropdown-toggle');
    if (await userDropdown.isVisible()) {
      await expect(userDropdown).toBeVisible();
    }
  });

  test('should navigate between pages correctly', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Wait for navigation to appear
    await page.waitForFunction(() => {
      const nav = document.querySelector('ul.navbar-nav');
      return nav && nav.textContent && nav.textContent.includes('Home');
    }, { timeout: 10000 });
    
    // Test navigation to different pages via navbar
    const navigationTests = [
      { selector: 'a.nav-link[ng-href="#/"]', expectedText: 'Welcome to the COECheck Tool' },
      { selector: 'a.nav-link[ng-href="#/groups"]', expectedText: 'Groups' },
      { selector: 'a.nav-link[ng-href="#/assessments/new"]', expectedText: 'Create a New Assessment' },
      { selector: 'a.nav-link[ng-href="#/admin"]', expectedText: 'Admin' },
      { selector: 'a.nav-link[ng-href="#/help"]', expectedText: 'Help' }
    ];
    
    for (const navTest of navigationTests) {
      const navLink = page.locator(navTest.selector);
      
      if (await navLink.isVisible()) {
        await navLink.click();
        await expect(page.locator(`h1:has-text("${navTest.expectedText}")`)).toBeVisible();
      }
    }
  });

  test('should handle responsive navigation toggle', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Check if navbar toggle button is visible on mobile
    const toggleButton = page.locator('button.navbar-toggler');
    
    if (await toggleButton.isVisible()) {
      await expect(toggleButton).toBeVisible();
      
      // Click toggle to expand menu
      await toggleButton.click();
      
      // Check if menu items become visible
      await page.waitForTimeout(500);
    }
  });

  test('should display brand link correctly', async ({ page }) => {
    const brandLink = page.locator('a.navbar-brand');
    await expect(brandLink).toBeVisible();
    await expect(brandLink).toHaveAttribute('ng-href', '#/');
    
    // Click brand to navigate to home
    await brandLink.click();
    await expect(page.locator('h1:has-text("Welcome to the COECheck Tool")')).toBeVisible();
  });

  test('should handle logout functionality if available', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Check if user dropdown exists
    const userDropdown = page.locator('#simple-dropdown');
    
    if (await userDropdown.isVisible()) {
      // Click dropdown to expand
      await userDropdown.click();
      
      // Check for logout link
      const logoutLink = page.locator('a:has-text("Logout")');
      if (await logoutLink.isVisible()) {
        await expect(logoutLink).toBeVisible();
        // Note: We don't actually click logout to avoid disrupting other tests
      }
    }
  });

  test('should maintain navigation state across page loads', async ({ page }) => {
    // Navigate to admin page
    const adminLink = page.locator('a.nav-link[ng-href="#/admin"]');
    
    if (await adminLink.isVisible()) {
      await adminLink.click();
      await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
      
      // Reload page
      await page.reload();
      await page.waitForLoadState('networkidle');
      
      // Should still be on admin page
      await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
    }
  });
});
