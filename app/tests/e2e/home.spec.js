// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Home Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3004');
  });

  test('should display dynamic UI content from API', async ({ page }) => {
    // Wait for the page to load and API calls to complete
    await page.waitForLoadState('networkidle');
    
    // Wait for the title to have actual content (not empty)
    await page.waitForFunction(() => {
      const h1 = document.querySelector('h1');
      return h1 && h1.textContent && h1.textContent.trim().length > 0;
    }, { timeout: 10000 });
    
    // Check that dynamic UI content is loaded
    await expect(page.locator('h1')).toBeVisible();
    
    // Verify the title is dynamically loaded (not hardcoded)
    const title = await page.locator('h1').textContent();
    expect(title).toBeTruthy();
    if (title) {
      expect(title.trim()).toContain('Welcome');
    }
    
    // Check for description and instructions
    await expect(page.locator('h3').first()).toBeVisible();
    await expect(page.locator('h3').nth(1)).toBeVisible();
  });

  test('should load UI definition from API endpoint', async ({ page }) => {
    // Listen for the API call to /api/ui/home
    const uiApiPromise = page.waitForResponse(response => 
      response.url().includes('/api/ui/home') && response.status() === 200,
      { timeout: 15000 }
    );
    
    // Reload the page to trigger the API call
    await page.reload();
    
    // Verify the API call was made
    const uiApiResponse = await uiApiPromise;
    expect(uiApiResponse.status()).toBe(200);
    
    // Verify the response contains expected UI structure
    const uiData = await uiApiResponse.json();
    expect(uiData).toHaveProperty('pageKey', 'home');
    expect(uiData).toHaveProperty('title');
    expect(uiData).toHaveProperty('description');
    expect(uiData).toHaveProperty('table');
    expect(uiData.table).toHaveProperty('columns');
    expect(uiData).toHaveProperty('actions');
  });

  test('should display dynamic table structure', async ({ page }) => {
    // Wait for the page to load and table to be rendered
    await page.waitForLoadState('networkidle');
    
    // Wait for table content to be populated
    await page.waitForFunction(() => {
      const table = document.querySelector('table.table');
      const headers = document.querySelectorAll('thead th');
      return table && headers.length > 0;
    }, { timeout: 10000 });
    
    await expect(page.locator('table.table')).toBeVisible();
    
    // Check that table title is dynamic
    const tableTitle = page.locator('h2');
    await expect(tableTitle).toBeVisible();
    
    // Check table headers are dynamically generated
    const headers = page.locator('thead th');
    await expect(headers).toHaveCount(3); // Should have 3 columns based on UI definition
    
    // Verify specific column headers
    await expect(page.locator('th:has-text("Group")')).toBeVisible();
    await expect(page.locator('th:has-text("Assessment Date")')).toBeVisible();
    await expect(page.locator('th:has-text("Performed By")')).toBeVisible();
  });

  test('should show dynamic empty state message', async ({ page }) => {
    // Wait for page load and check if table shows empty state
    await page.waitForLoadState('networkidle');
    
    // Wait for table to be populated
    await page.waitForFunction(() => {
      const table = document.querySelector('table.table');
      return table && table.querySelector('tbody');
    }, { timeout: 10000 });
    
    await expect(page.locator('table.table')).toBeVisible();
    
    // If no assessments are present, check for dynamic empty message
    const assessmentRows = page.locator('tbody tr');
    const rowCount = await assessmentRows.count();
    
    if (rowCount === 1) {
      // Should show empty state with dynamic text
      const emptyCell = page.locator('tbody td[colspan]');
      await expect(emptyCell).toBeVisible();
      
      const emptyText = await emptyCell.textContent();
      expect(emptyText).toBeTruthy();
      if (emptyText) {
        expect(emptyText.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('should display dynamic action links', async ({ page }) => {
    // Wait for page load
    await page.waitForLoadState('networkidle');
    
    // Wait for action links to be populated
    await page.waitForFunction(() => {
      const link = document.querySelector('h3 a');
      return link && link.textContent && link.textContent.trim().length > 0;
    }, { timeout: 10000 });
    
    // Check for dynamic action link text
    const actionLink = page.locator('h3 a');
    await expect(actionLink).toBeVisible();
    
    const linkText = await actionLink.textContent();
    expect(linkText).toBeTruthy();
    if (linkText) {
      expect(linkText.trim().length).toBeGreaterThan(0);
    }
    
    // Verify the link has proper href
    const href = await actionLink.getAttribute('ng-href');
    expect(href).toBeTruthy();
  });

  test('should show dynamic loading text', async ({ page }) => {
    // Intercept the API call to delay it and capture loading state
    await page.route('**/api/ui/home', async route => {
      // Delay the response to see loading state
      await new Promise(resolve => setTimeout(resolve, 1000));
      route.continue();
    });
    
    // Reload page to trigger API call with delay
    await page.reload();
    
    // Check for loading indicator and text
    const loadingIndicator = page.locator('.fa-spin');
    const loadingText = page.locator('[ng-if="loading"]');
    
    // Loading should be visible initially
    await expect(loadingIndicator).toBeVisible({ timeout: 500 });
    
    // Verify loading text is present
    const loadingTextContent = await loadingText.textContent();
    expect(loadingTextContent).toBeTruthy();
  });

  test('should navigate to new assessment when dynamic action link is clicked', async ({ page }) => {
    // Wait for page load
    await page.waitForLoadState('networkidle');
    
    // Click the dynamic action link
    const actionLink = page.locator('h3 a[ng-href]');
    await expect(actionLink).toBeVisible();
    await actionLink.click();
    
    // Should navigate to new assessment page
    await expect(page.locator('h1:has-text("Create a New Assessment")')).toBeVisible();
  });

  test('should handle UI API errors gracefully', async ({ page }) => {
    // Intercept API call and return error
    await page.route('**/api/ui/home', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Server error' })
      });
    });
    
    // Reload page to trigger failed API call
    await page.reload();
    
    // Page should still load with fallback content or error handling
    // The page should not completely break
    await expect(page.locator('body')).toBeVisible();
    
    // Navigation should still work
    await expect(page.locator('.navbar')).toBeVisible();
  });

  test('should maintain navigation functionality', async ({ page }) => {
    // Wait for the TopNavController to set userInfo and navigation to become visible
    await page.waitForFunction(() => {
      const nav = document.querySelector('ul.navbar-nav');
      return nav && nav.textContent && nav.textContent.includes('Home');
    }, { timeout: 10000 });
    
    // Check navigation items are still functional
    await expect(page.locator('a.nav-link[ng-href="#/"]:has-text("Home")')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/groups"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/assessments/new"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/admin"]')).toBeVisible();
    await expect(page.locator('a.nav-link[ng-href="#/help"]')).toBeVisible();
  });

  test('should navigate to groups page', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.click('a.nav-link[ng-href="#/groups"]');
    await expect(page.locator('h1:has-text("Groups")')).toBeVisible();
  });

  test('should navigate to admin page', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.click('a.nav-link[ng-href="#/admin"]');
    await expect(page.locator('h1:has-text("Admin")')).toBeVisible();
  });

  test('should navigate to help page', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    await page.click('a.nav-link[ng-href="#/help"]');
    await expect(page.locator('h1:has-text("Help")')).toBeVisible();
  });
});
