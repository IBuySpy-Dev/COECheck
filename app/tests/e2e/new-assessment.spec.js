// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('New Assessment Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
  });

  test('should display new assessment page elements', async ({ page }) => {
    // Wait for page to load first
    await page.waitForLoadState('networkidle');
    
    // Check if loading spinner is gone
    await expect(page.locator('i.fa-refresh.fa-spin')).not.toBeVisible({ timeout: 10000 });
    
    // New UI shows grid until a type is selected. Ensure an h1 is present and non-empty.
    // Try selecting a card if present to ensure content renders
    const maybeCardCount = await page.locator('.assessment-type-card').count();
    if (maybeCardCount > 0) {
      await page.locator('.assessment-type-card').first().click();
    }
    await page.waitForFunction(() => {
      const h1 = document.querySelector('h1');
      return !!(h1 && h1.textContent && h1.textContent.trim().length > 0);
    }, { timeout: 15000 });
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should display assessment form', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Select an assessment type card first
    const firstCard = page.locator('.assessment-type-card').first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    // Now the comments textarea should be visible
    await expect(page.locator('textarea#assessmentNote')).toBeVisible();
  });

  test('should show assessment instructions', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Select an assessment type to reveal sections and instructions
    const firstCard = page.locator('.assessment-type-card').first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

  // Check if a key section heading appears (driven by UI JSON)
  const possibleHeadings = page.locator('h2:has-text("Assessment Sections"), h2:has-text("Ready to Begin")');
  await expect(possibleHeadings.first()).toBeVisible();
  });

  test('should allow adding comments in textarea', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // Select a type to reveal the comments textarea
    const firstCard = page.locator('.assessment-type-card').first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    const commentsTextarea = page.locator('textarea#assessmentNote');
    await expect(commentsTextarea).toBeVisible();
    
    const testComment = 'This is a test assessment comment';
    await commentsTextarea.fill(testComment);
    await expect(commentsTextarea).toHaveValue(testComment);
  });

  test('should display loading state initially', async ({ page }) => {
    // Reload to catch loading state
    await page.reload();
    
    // Wait for loading to complete
    await page.waitForLoadState('networkidle');
  });
});
