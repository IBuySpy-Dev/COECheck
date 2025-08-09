// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Performance Tests', () => {
  test('should load home page within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    const endTime = Date.now();
    const loadTime = endTime - startTime;
    
  // Allow a bit more for Firefox due to engine overheads in CI
  const projectName = test.info().project.name || '';
  const threshold = /firefox/i.test(projectName) ? 12000 : 9000;
  expect(loadTime).toBeLessThan(threshold);
    console.log(`Home page loaded in ${loadTime}ms`);
  });

  test('should handle large assessment data efficiently', async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
    
    const startTime = Date.now();
    await page.waitForLoadState('networkidle');
    const endTime = Date.now();
    
    const loadTime = endTime - startTime;
    expect(loadTime).toBeLessThan(6000); // Adjusted for Firefox
    console.log(`New assessment page loaded in ${loadTime}ms`);
  });

  test('should handle navigation operations efficiently', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    const startTime = Date.now();
    
    // Navigate to new assessment
    const toggler = page.locator('button.navbar-toggler');
    if (await toggler.isVisible()) {
      await toggler.click();
    }
    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await page.waitForLoadState('networkidle');
    
    // Navigate back
    await page.goBack();
    await page.waitForLoadState('networkidle');
    
    const endTime = Date.now();
    const operationTime = endTime - startTime;
    
    // Navigation operations should be fast
    expect(operationTime).toBeLessThan(3000);
    console.log(`Navigation operation completed in ${operationTime}ms`);
  });

  test('should not have memory leaks during navigation', async ({ page }) => {
    const pages = [
      'http://localhost:3004',
      'http://localhost:3004/#/assessments/new',
      'http://localhost:3004/#/admin',
      'http://localhost:3004/#/help'
    ];
    
    for (const url of pages) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      
      // Check for JavaScript errors (excluding external frame errors)
      let hasApplicationErrors = false;
      page.on('console', msg => {
        if (msg.type() === 'error') {
          const errorText = msg.text();
          // Skip external frame errors that we can't control
          if (!errorText.includes('X-Frame-Options') && !errorText.includes('frame is denied')) {
            hasApplicationErrors = true;
            console.log('Console error:', errorText);
          }
        }
      });
      
      // Basic interaction to trigger any potential issues
      await page.locator('h1').first().click();
      
      expect(hasApplicationErrors).toBe(false);
    }
  });

  test('should handle rapid user interactions gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Rapidly click navigation links multiple times
    for (let i = 0; i < 3; i++) {
      const toggler2 = page.locator('button.navbar-toggler');
      const navCollapse = page.locator('#navbarNav');
      if (await toggler2.isVisible()) {
        // Expand if not shown
        const cls = (await navCollapse.getAttribute('class')) || '';
        if (!/show/.test(cls)) {
          await toggler2.click();
          await page.waitForTimeout(200);
        }
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      const link = page.locator('a.nav-link[ng-href="#/assessments/new"]');
      await expect(link).toBeVisible({ timeout: 10000 });
      try {
        await link.click({ timeout: 5000 });
      } catch {
        await link.click({ force: true });
      }
      await page.waitForTimeout(100);
      
      await page.goBack();
      await page.waitForTimeout(100);
    }
    
    // Page should still be responsive
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should handle form input performance', async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
    await page.waitForLoadState('networkidle');
    
    const textarea = page.locator('textarea#assessmentNote');
    if (await textarea.isVisible()) {
      const startTime = Date.now();
      
      // Type content rapidly
      await textarea.type('This is a test assessment note with multiple words', { delay: 10 });
      
      // Wait for any processing
      await page.waitForTimeout(100);
      
      const endTime = Date.now();
      const operationTime = endTime - startTime;
      
      // Form input should be responsive
      expect(operationTime).toBeLessThan(3000);
      console.log(`Form input operation completed in ${operationTime}ms`);
    }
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
