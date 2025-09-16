// Playwright smoke test for sidebar toggle (not yet committed)
// Ensures hamburger button toggles sidebar collapsed state.
// NOTE: Requires server running at BASE_URL (set via env) and dev user logged or mock auth.

import { test, expect } from '@playwright/test';

const baseUrl = process.env.BASE_URL || 'http://localhost:3004';

test.describe('Sidebar Toggle Smoke', () => {
  test('toggles sidebar collapsed state', async ({ page }) => {
    await page.goto(baseUrl + '/#/');

    // Sidebar element
    const sidebar = page.locator('#sidebarNav');
    await expect(sidebar).toBeVisible();

    // Initially may be open or collapsed depending on localStorage; record state
    const initiallyCollapsed = await sidebar.getAttribute('class').then(c => /collapsed/.test(c || ''));

    // Click hamburger button in top nav
    const toggleBtn = page.locator('button[aria-label="Toggle sidebar"], button:has(i.fa-bars)').first();
    await expect(toggleBtn).toBeVisible();

    await toggleBtn.click();
    await page.waitForTimeout(150); // allow transition

    const afterFirst = await sidebar.getAttribute('class');
    expect(/collapsed/.test(afterFirst || '')).toBe(!initiallyCollapsed);

    await toggleBtn.click();
    await page.waitForTimeout(150);

    const afterSecond = await sidebar.getAttribute('class');
    expect(/collapsed/.test(afterSecond || '')).toBe(initiallyCollapsed);
  });
});
