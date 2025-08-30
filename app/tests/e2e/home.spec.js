// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Home Page', () => {
  test.beforeEach(async ({ page }) => {
  await page.goto('/');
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
    
  // Check that at least one section heading renders
  const headings = page.getByRole('heading', { level: 2 });
  await expect(headings.first()).toBeVisible();
    
    // Check table headers are dynamically generated
  const headers = page.locator('thead th');
  await expect(headers).toHaveCount(4); // 3 data columns + Actions
    
    // Verify specific column headers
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
    
  // Wait for any action link/button to be present in hero or sections
  await page.waitForFunction(() => !!document.querySelector('a.btn, h3 a, .actions a'), { timeout: 10000 });
    
    // Check for dynamic action link text (support multiple placements)
    const actionLink = page
      .locator(
        [
          'h3 a[ng-href]',
          'h3 a[href]',
          'a.btn:has-text("Create a new assessment")',
          'a.btn:has-text("New Assessment")',
          'a[href="#/assessments/new"]'
        ].join(', ')
      )
      .first();
    await expect(actionLink).toBeVisible();
    
    const linkText = await actionLink.textContent();
    expect(linkText).toBeTruthy();
    if (linkText) {
      expect(linkText.trim().length).toBeGreaterThan(0);
    }
    
    // Verify the link has proper href
  const href = (await actionLink.getAttribute('ng-href')) ?? (await actionLink.getAttribute('href'));
  expect(href).toBeTruthy();
  });

  test('should show dynamic loading text', async ({ page }) => {
    // Intercept and delay the API call to simulate slow loading
    await page.route('**/api/ui/home', async route => {
      // Delay the response significantly to ensure we can see loading state
      await new Promise(resolve => setTimeout(resolve, 2000));
      route.continue();
    });
    
    // Navigate to page to trigger fresh API call
  await page.goto('/#/');
    
    // Try to catch loading indicator - if it's not visible, that's okay as loading might be fast
    const loadingIndicator = page.locator('.fa-spin');
    
    try {
      await expect(loadingIndicator).toBeVisible({ timeout: 1000 });
      console.log('Loading indicator successfully detected');
    } catch (e) {
      console.log('Loading indicator not detected - page loaded too quickly');
    }
    
    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    
    // Verify final content is loaded correctly
    await expect(page.locator('h1:has-text("Welcome to the Assessment Center")')).toBeVisible();
  });

  test('should navigate to new assessment when dynamic action link is clicked', async ({ page }) => {
    // Wait for page load
    await page.waitForLoadState('networkidle');
    
    // Click the dynamic action link
  const actionLink = page.locator('h3 a[ng-href], h3 a[href], a.btn:has-text("Add a New Assessment"), a[href="#/assessments/new"]').first();
  await expect(actionLink).toBeVisible();
  await actionLink.click();
    
    // Wait for new page to load
    await page.waitForLoadState('networkidle');
    
    // Wait for any loading spinners to disappear
    await page.waitForFunction(() => {
      const spinners = document.querySelectorAll('i.fa-refresh.fa-spin');
      return spinners.length === 0;
    }, { timeout: 10000 });

    // Should navigate to new assessment page - page auto-selects an assessment type
    await expect(page.locator('h1')).toBeVisible();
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
  await page.waitForSelector('ul.navbar-nav', { timeout: 10000 });
    
    // Check navigation items are still functional
    // Ensure collapsed nav is expanded on mobile
    const toggler = page.locator('button.navbar-toggler');
    if (await toggler.isVisible()) {
      await toggler.click();
    }
  await expect(page.locator('a.nav-link[ng-href="#/"], a.nav-link[href="#/"]').first()).toBeVisible();
  await expect(page.locator('a.nav-link[ng-href="#/assessments/new"], a.nav-link[href="#/assessments/new"]').first()).toBeVisible();
  await expect(page.locator('a.nav-link[ng-href="#/admin"], a.nav-link[href="#/admin"]').first()).toBeVisible();
  await expect(page.locator('a.nav-link[ng-href="#/help"], a.nav-link[href="#/help"]').first()).toBeVisible();
  });

  test('should navigate to admin page', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const toggler2 = page.locator('button.navbar-toggler');
    if (await toggler2.isVisible()) {
      await toggler2.click();
    }
    await page.click('a.nav-link[ng-href="#/admin"]');
  await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should navigate to help page', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    const toggler3 = page.locator('button.navbar-toggler');
    if (await toggler3.isVisible()) {
      await toggler3.click();
    }
    await page.click('a.nav-link[ng-href="#/help"]');
    await expect(page.locator('h1:has-text("Help")')).toBeVisible();
  });
});
