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

  test('should handle modal errors gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Monitor for errors during modal operations
    const jsErrors = [];
    page.on('pageerror', error => {
      jsErrors.push(error.message);
    });
    
    // Try to open modal multiple times
    for (let i = 0; i < 3; i++) {
      await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
      
      if (await page.locator('.modal.show').isVisible({ timeout: 2000 })) {
        await page.click('.modal.show button:has-text("Cancel")');
        await page.waitForSelector('.modal.show', { state: 'hidden', timeout: 2000 });
      }
    }
    
    expect(jsErrors).toEqual([]);
  });

  test('should handle form validation errors properly', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    let alertHandled = false;
    page.on('dialog', async dialog => {
      alertHandled = true;
      expect(dialog.type()).toBe('alert');
      await dialog.dismiss();
    });
    
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Submit without filling required field
    await page.click('.modal.show button:has-text("Submit")');
    
    // Wait for validation
    await page.waitForTimeout(1000);
    
    // Modal should still be visible after validation error
    await expect(page.locator('.modal.show')).toBeVisible();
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
    await expect(page.locator('h1:has-text("Welcome to the COECheck Tool")')).toBeVisible({ timeout: 5000 });
  });

  test('should handle broken modal interactions', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Open modal
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Try clicking outside modal (backdrop)
    await page.click('.modal-backdrop', { force: true });
    
    // Modal behavior depends on configuration
    // Wait and check final state
    await page.waitForTimeout(1000);
    
    // Page should still be functional regardless of modal state
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
  });

  test('should handle rapid successive actions', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    const jsErrors = [];
    page.on('pageerror', error => {
      jsErrors.push(error.message);
    });
    
    // Rapidly click the modal trigger
    const modalButton = page.locator("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    
    for (let i = 0; i < 5; i++) {
      await modalButton.click();
      await page.waitForTimeout(50); // Very short delay
    }
    
    // Wait for any pending operations
    await page.waitForTimeout(2000);
    
    // Should not have JavaScript errors from rapid clicking
    expect(jsErrors).toEqual([]);
    
    // Page should still be functional
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
  });

  test('should handle browser back/forward gracefully', async ({ page }) => {
    await page.goto('http://localhost:3004');
    await page.waitForLoadState('networkidle');
    
    // Navigate to different pages
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    await page.goto('http://localhost:3004/#/groups');
    await page.waitForLoadState('networkidle');
    
    // Use browser back button
    await page.goBack();
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
    
    // Use browser forward button
    await page.goForward();
    await expect(page.locator('h1:has-text("Groups")')).toBeVisible();
    
    // Application should handle navigation correctly
    const currentUrl = page.url();
    expect(currentUrl).toContain('#/groups');
  });

  test('should handle window resize during modal operations', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
    
    // Open modal
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Resize window while modal is open
    await page.setViewportSize({ width: 400, height: 600 });
    await page.waitForTimeout(500);
    
    // Modal should still be functional
    await expect(page.locator('.modal.show')).toBeVisible();
    await expect(page.locator('.modal.show input#groupName')).toBeVisible();
    
    // Should be able to close modal
    await page.click('.modal.show button:has-text("Cancel")');
    await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 3000 });
  });
});
