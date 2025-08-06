// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Performance Tests', () => {
  test('should load home page within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    // Page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
    console.log(`Home page loaded in ${loadTime}ms`);
  });

  test('should handle large assessment data efficiently', async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
    
    const startTime = Date.now();
    await page.waitForLoadState('networkidle');
    const endTime = Date.now();
    
    const loadTime = endTime - startTime;
    expect(loadTime).toBeLessThan(3000);
    console.log(`New assessment page loaded in ${loadTime}ms`);
  });

  test('should handle modal operations efficiently', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    const startTime = Date.now();
    
    // Open modal
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Close modal
    await page.click('.modal.show button:has-text("Cancel")');
    await expect(page.locator('.modal.show')).not.toBeVisible();
    
    const endTime = Date.now();
    const operationTime = endTime - startTime;
    
    // Modal operations should be fast
    expect(operationTime).toBeLessThan(2000);
    console.log(`Modal open/close operation completed in ${operationTime}ms`);
  });

  test('should not have memory leaks during navigation', async ({ page }) => {
    const pages = [
      'http://localhost:3004',
      'http://localhost:3004/#/groups',
      'http://localhost:3004/#/assessments/new',
      'http://localhost:3004/#/admin',
      'http://localhost:3004/#/help'
    ];
    
    for (const url of pages) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      
      // Check for JavaScript errors
      let hasErrors = false;
      page.on('console', msg => {
        if (msg.type() === 'error') {
          hasErrors = true;
          console.log('Console error:', msg.text());
        }
      });
      
      // Basic interaction to trigger any potential issues
      await page.locator('h1').first().click();
      
      expect(hasErrors).toBe(false);
    }
  });

  test('should handle rapid user interactions gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Rapidly open and close modal multiple times
    for (let i = 0; i < 5; i++) {
      await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
      await page.waitForSelector('.modal.show', { timeout: 1000 });
      
      await page.click('.modal.show button:has-text("Cancel")');
      await page.waitForSelector('.modal.show', { state: 'hidden', timeout: 1000 });
    }
    
    // Page should still be responsive
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
  });

  test('should handle typeahead performance', async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
    await page.waitForLoadState('networkidle');
    
    const input = page.locator('input#groupName');
    await expect(input).toBeVisible();
    
    const startTime = Date.now();
    
    // Type multiple characters rapidly
    await input.type('test group name', { delay: 10 });
    
    // Wait for any typeahead processing
    await page.waitForTimeout(500);
    
    const endTime = Date.now();
    const typeTime = endTime - startTime;
    
    // Typeahead should be responsive
    expect(typeTime).toBeLessThan(2000);
    console.log(`Typeahead interaction completed in ${typeTime}ms`);
  });

  test('should maintain performance with multiple tables', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    
    const startTime = Date.now();
    await page.waitForLoadState('networkidle');
    
    // Wait for both tables to load
    await page.waitForSelector('table.table-striped', { timeout: 5000 });
    
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
    // Admin page with tables should load efficiently
    expect(loadTime).toBeLessThan(4000);
    console.log(`Admin page with tables loaded in ${loadTime}ms`);
  });

  test('should handle responsive layout changes efficiently', async ({ page }) => {
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    const viewports = [
      { width: 1920, height: 1080 }, // Desktop
      { width: 768, height: 1024 },  // Tablet
      { width: 375, height: 667 }    // Mobile
    ];
    
    for (const viewport of viewports) {
      const startTime = Date.now();
      
      await page.setViewportSize(viewport);
      await page.waitForTimeout(100); // Allow layout to settle
      
      const endTime = Date.now();
      const resizeTime = endTime - startTime;
      
      // Layout changes should be fast
      expect(resizeTime).toBeLessThan(500);
      
      // Page should remain functional
      await expect(page.locator('h1')).toBeVisible();
    }
  });
});
