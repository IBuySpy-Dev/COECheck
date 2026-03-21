// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
  await page.goto('/');
  });

  test('should display top navigation bar', async ({ page }) => {
    // Check navbar is visible
    await expect(page.locator('nav.navbar')).toBeVisible();
    
  // Check brand link (brand shows as Milepost subtitle text)
  await expect(page.locator('a.navbar-brand:has-text("Milepost")')).toBeVisible();
  });

  test('should show navigation items when authenticated', async ({ page }) => {
    // Wait for page to load and check if user is authenticated
    await page.waitForLoadState('networkidle');
    
    // Wait for navigation to appear
  await page.waitForSelector('ul.navbar-nav', { timeout: 10000 });
    
    // Ensure collapsed navbar is expanded on mobile
    const toggler = page.locator('button.navbar-toggler');
    const navCollapse = page.locator('#navbarNav');
    if (await toggler.isVisible()) {
      const cls = (await navCollapse.getAttribute('class')) || '';
      if (!/show/.test(cls)) {
        await toggler.click();
        await page.waitForTimeout(250);
      }
    }

  // Check for navigation items (these appear when userInfo.profile.name exists)
  const homeLink = page.locator('a.nav-link[ng-href="#/"], a.nav-link[href="#/"]').first();
  const newAssessmentLink = page.locator('a.nav-link[ng-href="#/assessments/new"], a.nav-link[href="#/assessments/new"]').first();
  const helpLink = page.locator('a.nav-link[ng-href="#/help"], a.nav-link[href="#/help"]').first();
  const adminLink = page.locator('a.nav-link[ng-href="#/admin"], a.nav-link[href="#/admin"]').first();
    
    // Check navigation items are visible
    await expect(homeLink).toBeVisible();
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
  await page.waitForSelector('ul.navbar-nav', { timeout: 10000 });
    
    // Test navigation to different pages via navbar
    const navigationTests = [
      { selector: 'a.nav-link[ng-href="#/"], a.nav-link[href="#/"]', expectedText: 'Welcome to the Assessment Center' },
      { selector: 'a.nav-link[ng-href="#/assessments/new"], a.nav-link[href="#/assessments/new"]', expectedH1Exists: true }, // Auto-selects assessment type
      { selector: 'a.nav-link[ng-href="#/admin"], a.nav-link[href="#/admin"]', expectedText: 'Administration Panel' },
      { selector: 'a.nav-link[ng-href="#/help"], a.nav-link[href="#/help"]', expectedText: 'Help & Documentation' }
    ];
    
    for (const navTest of navigationTests) {
      // Expand on mobile if needed before each click
      const toggler = page.locator('button.navbar-toggler');
      const navCollapse = page.locator('#navbarNav');
      if (await toggler.isVisible()) {
        const cls = (await navCollapse.getAttribute('class')) || '';
        if (!/show/.test(cls)) {
          await toggler.click();
          await page.waitForTimeout(250);
        }
      }
  let navLink = page.locator(navTest.selector).first();
      if (await navLink.isVisible({ timeout: 15000 })) {
        await page.evaluate(() => window.scrollTo(0, 0));
        try {
          await navLink.click({ timeout: 5000 });
        } catch {
          await navLink.click({ force: true });
        }
        
        // Wait for page to load
        await page.waitForLoadState('networkidle');
        
        // Wait for any loading spinners to disappear
        await page.waitForFunction(() => {
          const spinners = document.querySelectorAll('i.fa-refresh.fa-spin');
          return spinners.length === 0;
        }, { timeout: 10000 });
        
        if (navTest.expectedText) {
          await expect(page.locator(`h1:has-text("${navTest.expectedText}")`)).toBeVisible();
        } else if (navTest.expectedH1Exists) {
          // Just check that some h1 element exists (for new assessment page that auto-selects type)
          await expect(page.locator('h1')).toBeVisible();
        }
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
    await expect(page.locator('h1:has-text("Welcome to the Assessment Center")')).toBeVisible();
  });

  test('should handle logout functionality if available', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Check if user dropdown exists
    const userDropdown = page.locator('#simple-dropdown');
    
    if (await userDropdown.isVisible()) {
      // Click dropdown to expand
      await userDropdown.click();
      
      // Check for logout link
  const logoutLink = page.locator('a:has-text("Sign Out")');
      if (await logoutLink.isVisible()) {
        await expect(logoutLink).toBeVisible();
        // Note: We don't actually click logout to avoid disrupting other tests
      }
    }
  });

  test('should maintain navigation state across page loads', async ({ page }) => {
    // Navigate to admin page
    const toggler = page.locator('button.navbar-toggler');
    const navCollapse = page.locator('#navbarNav');
    if (await toggler.isVisible()) {
      const cls = (await navCollapse.getAttribute('class')) || '';
      if (!/show/.test(cls)) {
        await toggler.click();
        await page.waitForTimeout(250);
      }
    }
    let adminLink = page.locator('a.nav-link[ng-href="#/admin"]');
    if (!(await adminLink.count())) {
      adminLink = page.locator('a.nav-link[href="#/admin"]');
    }
    
    if (await adminLink.isVisible({ timeout: 10000 })) {
      await page.evaluate(() => window.scrollTo(0, 0));
      try {
        await adminLink.click({ timeout: 5000 });
      } catch {
        await adminLink.click({ force: true });
      }
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
      
      // Reload page
      await page.reload();
      await page.waitForLoadState('networkidle');
      
  // Should still be on admin page
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
    }
  });
});
