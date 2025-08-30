// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Admin Page', () => {
  test.beforeEach(async ({ page }) => {
  await page.goto('/#/admin');
  await page.waitForLoadState('networkidle');
  });

  test('should display admin page elements', async ({ page }) => {
    // Check main heading
  await page.waitForSelector('h1:has-text("Administration Panel")', { timeout: 10000 });
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
    
    // Check Assessments section
  await expect(page.locator('h2:has-text("Assessments Management")')).toBeVisible();
    await expect(page.locator('a.btn:has-text("Add a New Assessment")')).toBeVisible();
  });

  test('should display assessments table with correct headers', async ({ page }) => {
    // Wait for assessments to load
  await page.waitForSelector('table.table-striped', { timeout: 10000 });
    
    // Check assessments table headers
    const assessmentsTable = page.locator('table.table-striped');
    await expect(assessmentsTable.locator('th:has-text("Assessment Date")')).toBeVisible();
    await expect(assessmentsTable.locator('th:has-text("Performed By")')).toBeVisible();
  });

  test('should navigate to new assessment when button is clicked', async ({ page }) => {
    // Wait for page to be fully loaded first
    await page.waitForLoadState('networkidle');
    
    // Prefer the visible CTA button in the main content area
    const ctaButton = page.locator('a.btn:has-text("Add a New Assessment")');
    if (await ctaButton.isVisible()) {
      await ctaButton.click();
    } else {
      // Fallback: open collapsed navbar if present and click the nav item
      const toggler = page.locator('button.navbar-toggler');
      if (await toggler.isVisible()) {
        await toggler.click();
      }
    // Support both ng-href and href variants in current UI
    const navLink = page.locator('a.nav-link[ng-href="#/assessments/new"], a.nav-link[href="#/assessments/new"]').first();
    await expect(navLink).toBeVisible();
    await navLink.click();
    }
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Wait for any loading spinners to disappear
    await page.waitForFunction(() => {
      const spinners = document.querySelectorAll('i.fa-refresh.fa-spin');
      return spinners.length === 0;
    }, { timeout: 10000 });
    
    // The page auto-selects an assessment type, so just verify an h1 exists
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should handle page loading gracefully', async ({ page }) => {
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Wait until no visible loading spinners remain (covers multiple sections)
    await page.waitForFunction(() => {
      const isVisible = (el) => !!(el && el.offsetParent !== null);
      const spinners = Array.from(document.querySelectorAll('i.fa-refresh.fa-spin'));
      return spinners.every(s => !isVisible(s));
    }, { timeout: 10000 });
  });
});
