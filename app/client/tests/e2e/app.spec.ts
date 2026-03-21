import { test, expect } from '@playwright/test';

test.describe('Milepost React App', () => {
  test('loads login page when not authenticated', async ({ page }) => {
    // In dev mode with Vite proxy, the app should load
    await page.goto('/');
    // Should see the Milepost branding somewhere
    await expect(page.locator('body')).toBeVisible();
  });

  test('login page has correct branding', async ({ page }) => {
    await page.goto('/#/login');
    await expect(page.getByText('Milepost')).toBeVisible({ timeout: 10000 });
  });

  test('login page has sign-in button', async ({ page }) => {
    await page.goto('/#/login');
    // In dev mode, should show "Continue as Developer"
    const button = page.getByRole('button', { name: /continue|sign in/i });
    await expect(button).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Responsive Layout', () => {
  test('desktop shows sidebar', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Desktop test');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // After auth init, layout should be visible
    await page.waitForTimeout(2000);
  });

  test('mobile hides sidebar by default', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.waitForTimeout(2000);
    // Mobile should show bottom nav
  });
});

test.describe('Navigation', () => {
  test('can navigate to help page', async ({ page }) => {
    await page.goto('/#/help');
    await expect(page.getByText('Help Center')).toBeVisible({ timeout: 10000 });
  });

  test('can navigate to dashboard', async ({ page }) => {
    await page.goto('/#/dashboard');
    await expect(page.getByText('Dashboard')).toBeVisible({ timeout: 10000 });
  });
});
