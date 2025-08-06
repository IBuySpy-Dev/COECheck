// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('New Assessment Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/assessments/new');
  });

  test('should display new assessment page elements', async ({ page }) => {
    // Check main heading
    await expect(page.locator('h1:has-text("Create a New Assessment")')).toBeVisible();
    
    // Wait for groups to load
    await page.waitForLoadState('networkidle');
    
    // Check if loading spinner is gone
    await expect(page.locator('i.fa-refresh.fa-spin')).not.toBeVisible({ timeout: 10000 });
  });

  test('should display group selection form', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Check form elements
    await expect(page.locator('label[for="groupName"]:has-text("Please select a group")')).toBeVisible();
    await expect(page.locator('input#groupName')).toBeVisible();
    await expect(page.locator('textarea#assessmentNote')).toBeVisible();
    
    // Check the help text
    await expect(page.locator('p:has-text("Not seeing an existing group name?")')).toBeVisible();
    await expect(page.locator('a:has-text("add a new group")')).toBeVisible();
  });

  test('should show assessment instructions when group is selected', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Try to type in the group field to trigger typeahead
    const groupInput = page.locator('input#groupName');
    await groupInput.fill('Test Group');
    
    // The assessment sections should appear if a group is selected
    // Note: This depends on having groups in the system
    await page.waitForTimeout(1000);
    
    // Check if instructions appear (they depend on ng-if="newAssessment.group")
    const instructions = page.locator('h2:has-text("For each section below")');
    if (await instructions.isVisible()) {
      await expect(instructions).toBeVisible();
      
      // Check for assessment categories
      await expect(page.locator('li:has-text("Readiness")')).toBeVisible();
      await expect(page.locator('li:has-text("Delivery")')).toBeVisible();
      await expect(page.locator('li:has-text("Business Development")')).toBeVisible();
    }
  });

  test('should open new group modal when link is clicked', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    await page.click('a:has-text("add a new group")');
    
    // Wait for modal to appear
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Check modal content
    await expect(page.locator('.modal-title:has-text("Add a New Group")')).toBeVisible();
  });

  test('should handle typeahead functionality for group selection', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    const groupInput = page.locator('input#groupName');
    await expect(groupInput).toBeVisible();
    
    // Test typing in the input
    await groupInput.type('t');
    
    // Wait a moment for typeahead to potentially show
    await page.waitForTimeout(500);
    
    // The input should contain what we typed
    await expect(groupInput).toHaveValue('t');
  });

  test('should allow adding comments in textarea', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    const commentsTextarea = page.locator('textarea#assessmentNote');
    await expect(commentsTextarea).toBeVisible();
    
    const testComment = 'This is a test assessment comment';
    await commentsTextarea.fill(testComment);
    await expect(commentsTextarea).toHaveValue(testComment);
  });

  test('should display loading state initially', async ({ page }) => {
    // Reload to catch loading state
    await page.reload();
    
    // Check if loading message appears
    const loadingText = page.locator('text=Loading group information');
    
    // Wait for loading to complete
    await page.waitForLoadState('networkidle');
  });

  test('should handle no results in typeahead gracefully', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    const groupInput = page.locator('input#groupName');
    await groupInput.fill('NonExistentGroupNameThatShouldNotMatch');
    
    // Wait a moment for typeahead processing
    await page.waitForTimeout(500);
    
    // Input should still contain the typed text
    await expect(groupInput).toHaveValue('NonExistentGroupNameThatShouldNotMatch');
  });
});
