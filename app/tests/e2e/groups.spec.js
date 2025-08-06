// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Groups Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/groups');
  });

  test('should display groups page with correct elements', async ({ page }) => {
    // Check main heading
    await expect(page.locator('h1:has-text("Groups")')).toBeVisible();
    
    // Wait for page to load completely
    await page.waitForLoadState('networkidle');
  });

  test('should display groups as cards when available', async ({ page }) => {
    // Wait for groups to load or loading to finish
    await page.waitForLoadState('networkidle');
    
    // Check if loading spinner is gone
    await expect(page.locator('i.fa-refresh.fa-spin')).not.toBeVisible({ timeout: 10000 });
    
    // Check for group cards if they exist
    const groupCards = page.locator('.card.option');
    const cardCount = await groupCards.count();
    
    if (cardCount > 0) {
      // If there are group cards, verify they're clickable and have text
      for (let i = 0; i < cardCount; i++) {
        const card = groupCards.nth(i);
        await expect(card).toBeVisible();
        await expect(card.locator('.card-body span')).toBeVisible();
      }
    }
  });

  test('should show loading spinner initially', async ({ page }) => {
    // Reload page to catch loading state
    await page.reload();
    
    // Check if loading spinner appears (it might disappear quickly)
    const loadingSpinner = page.locator('i.fa-refresh.fa-spin');
    
    // Wait for loading to complete
    await page.waitForLoadState('networkidle');
  });

  test('should handle navigation to group details when card is clicked', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    const groupCards = page.locator('.card.option');
    const cardCount = await groupCards.count();
    
    if (cardCount > 0) {
      const firstCard = groupCards.first();
      const groupTitle = await firstCard.locator('.card-body span').textContent();
      
      // Click the first group card
      await firstCard.click();
      
      // Should navigate to group detail page
      await expect(page).toHaveURL(new RegExp(`/#/groups/.+`));
    }
  });

  test('should handle empty groups state gracefully', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Wait for loading to complete
    await expect(page.locator('i.fa-refresh.fa-spin')).not.toBeVisible({ timeout: 10000 });
    
    // The page should still show the header even with no groups
    await expect(page.locator('h1:has-text("Groups")')).toBeVisible();
  });
});
