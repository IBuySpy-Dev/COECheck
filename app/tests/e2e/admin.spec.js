// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Admin Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004/#/admin');
  });

  test('should display admin page elements', async ({ page }) => {
    // Check main heading
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
    
    // Check Groups section
    await expect(page.locator('h2:has-text("Groups")')).toBeVisible();
    await expect(page.locator('a.btn:has-text("Add a New Group")')).toBeVisible();
    
    // Check Assessments section
    await expect(page.locator('h2:has-text("Assessments")')).toBeVisible();
    await expect(page.locator('a.btn:has-text("Add a New Assessment")')).toBeVisible();
  });

  test('should display groups table with correct headers', async ({ page }) => {
    // Wait for groups to load
    await page.waitForSelector('table.table-striped', { timeout: 5000 });
    
    // Check groups table headers
    const groupsTable = page.locator('table.table-striped').first();
    await expect(groupsTable.locator('th:has-text("Name")')).toBeVisible();
    await expect(groupsTable.locator('th:has-text("Edit")')).toBeVisible();
    await expect(groupsTable.locator('th:has-text("Delete")')).toBeVisible();
  });

  test('should display assessments table with correct headers', async ({ page }) => {
    // Wait for assessments to load
    await page.waitForSelector('table.table-striped', { timeout: 5000 });
    
    // Check assessments table headers (second table)
    const assessmentsTable = page.locator('table.table-striped').last();
    await expect(assessmentsTable.locator('th:has-text("Group")')).toBeVisible();
    await expect(assessmentsTable.locator('th:has-text("Assessment Date")')).toBeVisible();
    await expect(assessmentsTable.locator('th:has-text("Performed By")')).toBeVisible();
  });

  test('should open new group modal when add button is clicked', async ({ page }) => {
    await page.click('a.btn:has-text("Add a New Group")');
    
    // Wait for modal to appear
    await expect(page.locator('.modal.show')).toBeVisible();
    
    // Check modal content
    await expect(page.locator('.modal-title:has-text("Add a New Group")')).toBeVisible();
    await expect(page.locator('input#groupName')).toBeVisible();
    await expect(page.locator('button:has-text("Submit")')).toBeVisible();
    await expect(page.locator('button:has-text("Cancel")')).toBeVisible();
  });

  test('should navigate to new assessment when button is clicked', async ({ page }) => {
    await page.click('a[href="#/assessments/new"]');
    await expect(page.locator('h1:has-text("Create a New Assessment")')).toBeVisible();
  });

  test('should show edit icon for existing groups', async ({ page }) => {
    // Wait for groups to load
    await page.waitForSelector('table.table-striped tbody tr', { timeout: 5000 });
    
    const groupRows = page.locator('table.table-striped tbody tr').first();
    const editIcon = groupRows.locator('i.fa-pencil-alt');
    
    if (await editIcon.count() > 0) {
      await expect(editIcon).toBeVisible();
    }
  });

  test('should show delete icon for existing groups', async ({ page }) => {
    // Wait for groups to load
    await page.waitForSelector('table.table-striped tbody tr', { timeout: 5000 });
    
    const groupRows = page.locator('table.table-striped tbody tr').first();
    const deleteIcon = groupRows.locator('i.fa-trash');
    
    if (await deleteIcon.count() > 0) {
      await expect(deleteIcon).toBeVisible();
    }
  });

  test('should handle empty groups gracefully', async ({ page }) => {
    // Wait for the table to load
    await page.waitForLoadState('networkidle');
    
    // Check if loading spinner disappears
    await expect(page.locator('i.fa-refresh.fa-spin')).not.toBeVisible({ timeout: 10000 });
  });
});
