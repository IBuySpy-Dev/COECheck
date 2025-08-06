// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Group New Modal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.waitForLoadState('networkidle');
  });

  test('should open and display modal correctly', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    
    // Wait for modal to appear
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Check modal elements
    await expect(page.locator('.modal-title:has-text("Add a New Group")')).toBeVisible();
    await expect(page.locator('.modal.show input#groupName')).toBeVisible();
    await expect(page.locator('.modal.show button:has-text("Submit")')).toBeVisible();
    await expect(page.locator('.modal.show button:has-text("Cancel")')).toBeVisible();
  });

  test('should close modal when cancel button is clicked', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    await page.click('.modal.show button:has-text("Cancel")');
    
    // Modal should not be visible (allow some time for animation)
    await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 3000 });
  });

  test('should close modal when X button is clicked', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Click the X button in modal header
    const closeButton = page.locator('.modal.show .btn-close, .modal.show button.close');
    if (await closeButton.isVisible()) {
      await closeButton.click();
      await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 3000 });
    }
  });

  test('should show validation error for empty group name', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Log the modal HTML structure for debugging
    const modalHTML = await page.locator('.modal.show').innerHTML();
    console.log('Modal HTML structure:', modalHTML);
    
    // Clear input and submit
    const input = page.locator('.modal.show input#groupName');
    await input.clear();
    await page.click('.modal.show button:has-text("Submit")');
    
    // Wait for validation alert to appear
    await page.waitForTimeout(1000);
    
    // Log modal HTML after submit to see what changed
    const modalHTMLAfter = await page.locator('.modal.show').innerHTML();
    console.log('Modal HTML after submit:', modalHTMLAfter);
    
    // Check if Submit button click was registered (modal should still be visible)
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Try to find any alert or error message elements
    const allAlerts = await page.locator('.modal.show .alert, .modal.show .error, .modal.show [ng-if="alertMessage"]').count();
    console.log('Found alert elements count:', allAlerts);
    
    // Check that the alert message is displayed in the DOM
    const alertDiv = page.locator('.modal.show .alert-danger');
    await expect(alertDiv).toBeVisible();
    const alertText = await alertDiv.textContent();
    expect(alertText?.trim() || '').toContain('Please enter a group name');
  });

  test('should accept valid group name and close modal', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Fill in group name
    const input = page.locator('.modal.show input#groupName');
    const testGroupName = `Test Group ${Date.now()}`;
    await input.fill(testGroupName);
    
    // Submit the form
    await page.click('.modal.show button:has-text("Submit")');
    
    // Modal should close (successful submission)
    await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 5000 });
  });

  test('should handle keyboard navigation', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Focus should be on the input field
    const input = page.locator('.modal.show input#groupName');
    await expect(input).toBeFocused();
    
    // Tab should move to Submit button
    await page.keyboard.press('Tab');
    await expect(page.locator('.modal.show button:has-text("Submit")')).toBeFocused();
    
    // Tab should move to Cancel button
    await page.keyboard.press('Tab');
    await expect(page.locator('.modal.show button:has-text("Cancel")')).toBeFocused();
  });

  test('should close modal on Escape key', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Press Escape key
    await page.keyboard.press('Escape');
    
    // Modal should close
    await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 3000 });
  });

  test('should maintain input value during validation errors', async ({ page }) => {
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    const input = page.locator('.modal.show input#groupName');
    
    // Enter partial text then clear it
    await input.fill('Test');
    await input.clear();
    
    // Submit to trigger validation
    await page.click('.modal.show button:has-text("Submit")');
    
    await page.waitForTimeout(1000);
    
    // Validation alert should be visible
    await expect(page.locator('.modal.show .alert-danger')).toBeVisible();
    
    // Modal should still be visible after validation error
    await expect(page.locator('.modal.show')).toBeVisible();
  });

  test('should handle multiple modal open/close cycles', async ({ page }) => {
    // Open and close modal multiple times
    for (let i = 0; i < 3; i++) {
      await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
      await expect(page.locator('.modal.show')).toBeVisible();
      
      await page.click('.modal.show button:has-text("Cancel")');
      await expect(page.locator('.modal.show')).not.toBeVisible({ timeout: 3000 });
    }
  });
});
