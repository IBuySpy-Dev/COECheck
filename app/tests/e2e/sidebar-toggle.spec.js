// Playwright smoke test for sidebar/drawer toggle
// Ensures the hamburger button toggles the mobile drawer in the React app.

import { test, expect } from '@playwright/test';

test.describe('Sidebar Toggle Smoke', () => {
  test('toggles sidebar via hamburger menu', async ({ page }) => {
    // Set small viewport to trigger mobile drawer behavior
    await page.setViewportSize({ width: 600, height: 800 });
    await page.goto('/#/');
    await page.waitForLoadState('networkidle');

    // Click hamburger button (TopNav toggle)
    const toggleBtn = page.locator('button[aria-label="Toggle sidebar"]');
    await expect(toggleBtn).toBeVisible();

    // Click to open mobile drawer
    await toggleBtn.click();
    await page.waitForTimeout(300);

    // Drawer should show navigation items (use .first() since bottom nav also has "Home")
    const drawerHomeLink = page.locator('[class*="MuiDrawer"] >> text=Home');
    await expect(drawerHomeLink).toBeVisible();

    // Click backdrop or navigate to close
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  });
});
