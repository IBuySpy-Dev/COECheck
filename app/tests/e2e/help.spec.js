// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Help Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/help');
  });

  test('should display help page elements', async ({ page }) => {
    // Check main heading
    await expect(page.locator('h1:has-text("Help")')).toBeVisible();
    
    // Check GitHub link
    const githubLink = page.locator('a[href="https://github.com/GSIAzureCOE/COECheck"]');
    await expect(githubLink).toBeVisible();
    await expect(githubLink).toHaveAttribute('target', '_blank');
  });

  test('should display tutorial video section', async ({ page }) => {
    await expect(page.locator('h2:has-text("Tutorial Video")')).toBeVisible();
    await expect(page.locator('text=Coming Soon')).toBeVisible();
    
    // Check for embedded video iframe
    const iframe = page.locator('iframe[name="azuremediaplayer"]');
    await expect(iframe).toBeVisible();
  });

  test('should display help content area', async ({ page }) => {
    // Check that the help content div exists (content is loaded dynamically)
    const helpContentDiv = page.locator('div[ng-bind-html="helpContent"]');
    await expect(helpContentDiv).toBeVisible();
  });

  test('should have responsive layout with columns', async ({ page }) => {
    // Check for Bootstrap column classes
    await expect(page.locator('.col-sm-6').first()).toBeVisible();
    await expect(page.locator('.col-sm-6').last()).toBeVisible();
  });

  test('should apply custom CSS styles', async ({ page }) => {
    // The page includes custom styles for images
    const images = page.locator('.container-fluid img');
    if (await images.count() > 0) {
      // Images should have max-width: 100% applied via CSS
      const firstImage = images.first();
      const maxWidth = await firstImage.evaluate(img => getComputedStyle(img).maxWidth);
      expect(maxWidth).toBe('100%');
    }
  });

  test('should handle external links correctly', async ({ page }) => {
    const githubLink = page.locator('a[href="https://github.com/GSIAzureCOE/COECheck"]');
    
    // Link should open in new tab
    await expect(githubLink).toHaveAttribute('target', '_blank');
  });

  test('should load page without errors', async ({ page }) => {
    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    
    // Check that no JavaScript errors occurred
    let hasError = false;
    page.on('console', msg => {
      if (msg.type() === 'error') {
        hasError = true;
      }
    });
    
    // Interact with page to trigger any potential errors
    await page.locator('h1').click();
    
    expect(hasError).toBe(false);
  });
});
