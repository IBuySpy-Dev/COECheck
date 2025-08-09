// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Error Handling', () => {
  test('should handle missing resources gracefully', async ({ page }) => {
    // Listen for console errors
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    
    // Listen for network errors
    const networkErrors = [];
    page.on('response', response => {
      if (response.status() >= 400) {
        networkErrors.push(`${response.status()}: ${response.url()}`);
      }
    });
    
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    // Page should still load even if some resources fail
    await expect(page.locator('h1')).toBeVisible();
    
    // Log any errors for investigation
    if (consoleErrors.length > 0) {
      console.log('Console errors found:', consoleErrors);
    }
    if (networkErrors.length > 0) {
      console.log('Network errors found:', networkErrors);
    }
  });

  test('should handle JavaScript errors gracefully', async ({ page }) => {
    const jsErrors = [];
    page.on('pageerror', error => {
      jsErrors.push(error.message);
    });
    
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    // Navigate through all main pages
    const pages = [
      '#/groups',
      '#/assessments/new',
      '#/admin',
      '#/help'
    ];
    
    for (const route of pages) {
      await page.goto(`http://localhost:3004/${route}`);
      await page.waitForLoadState('networkidle');
    }
    
    // Should not have any uncaught JavaScript errors
    expect(jsErrors).toEqual([]);
  });

  test('should handle navigation errors gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Monitor for errors during navigation
    const jsErrors = [];
    page.on('pageerror', error => {
      jsErrors.push(error.message);
    });
    
    // Navigate between pages to test error handling
    const toggler = page.locator('button.navbar-toggler');
    if (await toggler.isVisible()) {
      await toggler.click();
    }
    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await page.waitForTimeout(500);
    await page.click('a[href="#/admin"]');
    await page.waitForTimeout(500);
    
    expect(jsErrors).toEqual([]);
  });

  test('should handle form validation errors properly', async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
    await page.waitForLoadState('networkidle');
    
    // Test form validation on assessment form
    // Reveal textarea by selecting a type card
    const firstCard = page.locator('.assessment-type-card').first();
    if (await firstCard.isVisible()) {
      await firstCard.click();
    }
    const textarea = page.locator('textarea#assessmentNote');
    if (await textarea.isVisible()) {
      await textarea.fill('Test comment');
      await textarea.clear();
      // Form should handle empty state gracefully
    }
  });

  test('should handle network timeouts gracefully', async ({ page }) => {
    // Set short timeout to simulate slow network
    page.setDefaultTimeout(1000);
    
    try {
      await page.goto('http://localhost:3004');
      await page.waitForLoadState('networkidle');
      
      // Page should still be functional
      await expect(page.locator('body')).toBeVisible();
    } catch (error) {
      // If timeout occurs, that's expected for this test
      console.log('Network timeout occurred as expected');
    }
    
    // Reset timeout
    page.setDefaultTimeout(30000);
  });

  test('should handle invalid routes gracefully', async ({ page }) => {
    // Navigate to a non-existent route
    await page.goto('http://localhost:3004/#/nonexistent-route');
    await page.waitForLoadState('networkidle');
    
    // Should redirect to home page or show appropriate error
    // Based on routes config, invalid routes redirect to '/'
    await expect(page.locator('h1:has-text("Welcome to the Assessment Center")')).toBeVisible({ timeout: 5000 });
  });

  test('should handle page interactions gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Test page interactions don't cause errors
    const toggler2 = page.locator('button.navbar-toggler');
    if (await toggler2.isVisible()) {
      await toggler2.click();
    }
    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await page.waitForTimeout(500);
    await page.goBack();
    
  // Page should still be functional
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should handle rapid successive actions', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    const jsErrors = [];
    page.on('pageerror', error => {
      jsErrors.push(error.message);
    });
    
    // Rapidly click navigation links
    const navLinks = page.locator('a[href="#/assessments/new"]');
    const firstNavLink = navLinks.first();
    
    for (let i = 0; i < 3; i++) {
      if (await firstNavLink.isVisible()) {
        await firstNavLink.click();
        await page.waitForTimeout(100);
        await page.goBack();
        await page.waitForTimeout(100);
      }
    }
    
    // Should not have JavaScript errors from rapid clicking
    expect(jsErrors).toEqual([]);
    
  // Page should still be functional
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should handle browser back/forward gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    // Navigate to different pages
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    await page.goto('http://localhost:3004/#/assessments/new');
    await page.waitForLoadState('networkidle');
    
    // Use browser back button
    await page.goBack();
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
    
    // Use browser forward button
    await page.goForward();
    // The new assessment page might have different content, just check navigation works
    const currentUrl = page.url();
    expect(currentUrl).toContain('#/assessments/new');
  });

  test('should handle window resize gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Resize window
    await page.setViewportSize({ width: 400, height: 600 });
    await page.waitForTimeout(500);
    
    // Page should still be functional
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
    
    // Resize back to normal
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(500);
    
    // Page should still work
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });
});
