// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Environment Health Check', () => {
  test('should load the application homepage', async ({ page }) => {
    await page.goto('/');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check that the page title is correct
    await expect(page).toHaveTitle(/Assessment Center|NextRung/);
    
    // Check that key elements are present
    await expect(page.locator('h1')).toContainText(/Welcome to the Assessment Center/i);
  });

  test('should have working navigation', async ({ page }) => {
    await page.goto('/');
    
    // Wait for navigation to load
    await page.waitForSelector('nav', { timeout: 10000 });
    
    // Check that navigation elements exist
    const nav = page.locator('nav');
    await expect(nav).toBeVisible();
  });

  test('should load JavaScript and CSS resources', async ({ page }) => {
    const responses = [];
    page.on('response', response => responses.push(response));
    
    await page.goto('/');
    
    // Wait for all resources to load
    await page.waitForLoadState('networkidle');
    
    // Check that critical resources loaded successfully
    const criticalResources = responses.filter(response => {
      const url = response.url();
      return (url.includes('.js') || url.includes('.css')) && 
             (url.includes('app.js') || url.includes('main.css') || url.includes('angular'));
    });
    
    expect(criticalResources.length).toBeGreaterThan(0);
    
    // Check that resources loaded with 200 status
    const failedResources = criticalResources.filter(response => !response.ok());
    if (failedResources.length > 0) {
      console.log('Failed resources:', failedResources.map(r => ({ url: r.url(), status: r.status() })));
    }
    expect(failedResources.length).toBe(0);
  });

  test('should have API endpoints accessible', async ({ page }) => {
    await page.goto('/');
    
    // Test environment API
    const envResponse = await page.request.get('/api/environment');
    expect(envResponse.ok()).toBeTruthy();
    
    const envData = await envResponse.json();
    expect(envData).toHaveProperty('env');
    expect(envData).toHaveProperty('version');
  });

  test('should handle authentication state', async ({ page }) => {
    await page.goto('/');

    // Wait for authentication to initialize
    await page.waitForLoadState('networkidle');

    // Updated selectors to match new top-nav structure
    // Prefer the inline user name, otherwise fall back to login link or dropdown visibility
  const authIndicator = page.locator('.user-name, .login-link, .user-dropdown');
  await expect(authIndicator.first()).toBeVisible({ timeout: 15000 });
  });

  test('should be responsive on different screen sizes', async ({ page }) => {
    await page.goto('/');
    
    // Test desktop view
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
    
    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
    
    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should log environment information', async ({ page }) => {
    const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:1337';
    const testEnv = process.env.CI ? 'CI' : 'Local';
    
    console.log('🌐 Test Environment:', testEnv);
    console.log('🔗 Base URL:', baseURL);
    console.log('🖥️  User Agent:', await page.evaluate(() => navigator.userAgent));
    
    await page.goto('/');
    
    // Get page title and URL for logging
    const title = await page.title();
    const url = page.url();
    
    console.log('📄 Page Title:', title);
    console.log('🎯 Final URL:', url);
    
    // Log any console errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('❌ Console Error:', msg.text());
      }
    });
  });
});
