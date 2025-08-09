const { test, expect } = require('@playwright/test');

test.describe('Dynamic UI Pages', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
  });

  test('Admin page should load dynamic UI content from API', async ({ page }) => {
    // Navigate to admin page
    // Open collapsed navbar on mobile if needed
    const toggler = page.locator('button.navbar-toggler');
    const navCollapse = page.locator('#navbarNav');
    if (await toggler.isVisible()) {
      const cls = (await navCollapse.getAttribute('class')) || '';
      if (!/show/.test(cls)) {
        await toggler.click();
        await page.waitForTimeout(250);
      }
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    const adminLink = page.locator('a.nav-link[ng-href="#/admin"]');
    await expect(adminLink).toBeVisible({ timeout: 10000 });
    try {
      await adminLink.click({ timeout: 5000 });
    } catch {
      await adminLink.click({ force: true });
    }
    await page.waitForLoadState('networkidle');
    
    // Wait for UI content to load
    await page.waitForSelector('h1:has-text("Administration Panel")', { timeout: 10000 });
    
    // Verify dynamic content is displayed
    await expect(page.locator('h1')).toContainText('Administration Panel');
    await expect(page.locator('h3')).toContainText('System Management');
    await expect(page.locator('p[ng-if="ui.description"]')).toContainText('Manage assessments and system settings for the COECheck assessment tool');
    
  // Verify assessments section has dynamic content
  await expect(page.locator('h2:has-text("Assessments Management")')).toBeVisible();
  });

  test('Help page should load dynamic UI content from API', async ({ page }) => {
    // Navigate to help page
    const toggler2 = page.locator('button.navbar-toggler');
    const navCollapse2 = page.locator('#navbarNav');
    if (await toggler2.isVisible()) {
      const cls = (await navCollapse2.getAttribute('class')) || '';
      if (!/show/.test(cls)) {
        await toggler2.click();
        await page.waitForTimeout(300);
      }
    }
    await page.waitForFunction(() => !!document.querySelector('ul.navbar-nav'), { timeout: 10000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    let helpLink = page.locator('a.nav-link[ng-href="#/help"]');
    if (!(await helpLink.count())) {
      // Fallback to href attribute if Angular hasn't populated ng-href
      helpLink = page.locator('a.nav-link[href="#/help"]');
    }
    await expect(helpLink).toBeVisible({ timeout: 10000 });
    try {
      await helpLink.click({ timeout: 5000 });
    } catch {
      await helpLink.click({ force: true });
    }
    await page.waitForLoadState('networkidle');
    
    // Wait for UI content to load
    await page.waitForSelector('h1:has-text("Help & Documentation")', { timeout: 10000 });
    
    // Verify dynamic content is displayed
    await expect(page.locator('h1')).toContainText('Help & Documentation');
    await expect(page.locator('p').first()).toContainText('Get help and guidance for using the COECheck assessment tool');
    
    // Verify GitHub link is dynamic
    await expect(page.locator('a[href*="github.com"]')).toBeVisible();
    
    // Verify video section has dynamic content
    await expect(page.locator('h2:has-text("Tutorial Video")')).toBeVisible();
  });
});
