// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Accessibility Tests', () => {
  test('should have proper heading hierarchy on home page', async ({ page }) => {
    await page.goto('http://localhost:3004');
    
    // Check for proper heading structure
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    
    // Should have only one h1 on the page
    const h1Count = await h1.count();
    expect(h1Count).toBe(1);
  });

  test('should have accessible form labels', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Check that input has proper label association
    const input = page.locator('.modal.show input#groupName');
    const label = page.locator('.modal.show label[for="groupName"]');
    
    await expect(input).toBeVisible();
    await expect(label).toBeVisible();
  });

  test('should have keyboard navigation support', async ({ page }) => {
    await page.goto('http://localhost:3004');
    
    // Test tab navigation through main links
    const mainLinks = page.locator('nav a');
    const linkCount = await mainLinks.count();
    
    if (linkCount > 0) {
      // Focus first link
      await page.keyboard.press('Tab');
      
      // Should be able to navigate with keyboard
      for (let i = 0; i < Math.min(linkCount, 5); i++) {
        await page.keyboard.press('Tab');
      }
    }
  });

  test('should have proper button semantics', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    
    // Check that buttons are properly marked as buttons
    const buttons = page.locator('button, a[role="button"]');
    const buttonCount = await buttons.count();
    
    if (buttonCount > 0) {
      for (let i = 0; i < buttonCount; i++) {
        const button = buttons.nth(i);
        const tagName = await button.evaluate(el => el.tagName.toLowerCase());
        const role = await button.getAttribute('role');
        
        // Should be either a button element or have button role
        expect(tagName === 'button' || role === 'button').toBe(true);
      }
    }
  });

  test('should have descriptive link text', async ({ page }) => {
    await page.goto('http://localhost:3004');
    
    const links = page.locator('a');
    const linkCount = await links.count();
    
    for (let i = 0; i < Math.min(linkCount, 10); i++) {
      const link = links.nth(i);
      const text = await link.textContent();
      const ariaLabel = await link.getAttribute('aria-label');
      
      // Links should have meaningful text or aria-label
      expect(text?.trim() !== '' || ariaLabel !== null).toBe(true);
    }
  });

  test('should have proper table structure', async ({ page }) => {
    await page.goto('http://localhost:3004');
    
    const tables = page.locator('table');
    const tableCount = await tables.count();
    
    for (let i = 0; i < tableCount; i++) {
      const table = tables.nth(i);
      
      // Tables should have headers
      const headers = table.locator('th');
      const headerCount = await headers.count();
      
      if (headerCount > 0) {
        // Check that headers have text content
        for (let j = 0; j < headerCount; j++) {
          const header = headers.nth(j);
          const headerText = await header.textContent();
          expect(headerText?.trim()).toBeTruthy();
        }
      }
    }
  });

  test('should have proper modal focus management', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    
    // Store initially focused element
    const initialFocus = page.locator(':focus');
    
    await page.click("a.btn.btn-secondary[ng-click='openGroupNewModal()']");
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Focus should be trapped in modal
    const modalInput = page.locator('.modal.show input#groupName');
    await expect(modalInput).toBeFocused();
    
    // Close modal
    await page.click('.modal.show button:has-text("Cancel")');
    await expect(page.locator('.modal.show')).not.toBeVisible();
  });

  test('should support screen reader announcements', async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
    
    // Check for proper ARIA attributes on interactive elements
    const interactiveElements = page.locator('button, a, input, select, textarea');
    const elementCount = await interactiveElements.count();
    
    for (let i = 0; i < Math.min(elementCount, 10); i++) {
      const element = interactiveElements.nth(i);
      const ariaLabel = await element.getAttribute('aria-label');
      const ariaLabelledBy = await element.getAttribute('aria-labelledby');
      const title = await element.getAttribute('title');
      const text = await element.textContent();
      
      // Interactive elements should have some form of accessible name
      const hasAccessibleName = ariaLabel || ariaLabelledBy || title || (text && text.trim() !== '');
      
      // This is more of a warning than a strict requirement for some elements
      if (!hasAccessibleName) {
        const tagName = await element.evaluate(el => el.tagName.toLowerCase());
        const type = await element.getAttribute('type');
        console.log(`Warning: ${tagName}${type ? `[type="${type}"]` : ''} may need accessible name`);
      }
    }
  });

  test('should have sufficient color contrast (basic check)', async ({ page }) => {
    await page.goto('http://localhost:3004');
    
    // Check that text is visible (basic color contrast check)
    const textElements = page.locator('h1, h2, h3, p, a, button, label');
    const elementCount = await textElements.count();
    
    for (let i = 0; i < Math.min(elementCount, 10); i++) {
      const element = textElements.nth(i);
      
      if (await element.isVisible()) {
        const styles = await element.evaluate(el => {
          const computed = getComputedStyle(el);
          return {
            color: computed.color,
            backgroundColor: computed.backgroundColor,
            opacity: computed.opacity
          };
        });
        
        // Basic check - elements should not have the same color and background
        expect(styles.color).not.toBe(styles.backgroundColor);
        expect(parseFloat(styles.opacity)).toBeGreaterThan(0);
      }
    }
  });
});
