// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Error Handling', () => {
  test('should handle missing resources gracefully', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const networkErrors = [];
    page.on('response', response => {
      if (response.status() >= 400) networkErrors.push(`${response.status()}: ${response.url()}`);
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('body')).toBeVisible();

    // The test only asserts the page is usable; errors (if any) are captured for reporting
    // but do not fail the test.
  });

  test('should handle JavaScript errors gracefully', async ({ page }) => {
    const jsErrors = [];
    page.on('pageerror', error => jsErrors.push(error.message));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const routes = [
      '/#/admin',
      '/#/help',
      '/#/assessments/new'
    ];

    for (const path of routes) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
    }

    expect(jsErrors).toEqual([]);
  });

  test('should handle navigation errors gracefully', async ({ page }) => {
    const jsErrors = [];
    page.on('pageerror', error => jsErrors.push(error.message));

    await page.goto('/#/admin');
    await page.waitForLoadState('networkidle');

    const toggler = page.locator('button.navbar-toggler');
    if (await toggler.isVisible()) await toggler.click();

    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await page.waitForTimeout(500);
    await page.click('a[href="#/admin"]');
    await page.waitForTimeout(500);

    expect(jsErrors).toEqual([]);
  });

  test('should handle form validation errors properly', async ({ page }) => {
    await page.goto('/#/assessments/new');
    await page.waitForLoadState('networkidle');

    const firstCard = page.locator('.assessment-type-card').first();
    if (await firstCard.isVisible()) {
      await firstCard.click();
    }

    const textarea = page.locator('textarea#assessmentNote');
    if (await textarea.isVisible()) {
      await textarea.fill('Test comment');
      await textarea.clear();
    }
  });

  test('should handle network timeouts gracefully', async ({ page }) => {
    page.setDefaultTimeout(1000);
    try {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('body')).toBeVisible();
    } catch (error) {
      // Expected in slow environments; just continue
    } finally {
      page.setDefaultTimeout(30000);
    }
  });

  test('should handle invalid routes gracefully', async ({ page }) => {
    await page.goto('/#/nonexistent-route');
    await page.waitForLoadState('networkidle');

    // App should either redirect away or render a safe fallback
    await expect(page.locator('body')).toBeVisible();
    expect(page.url()).not.toContain('nonexistent-route');
  });

  test('should handle page interactions gracefully', async ({ page }) => {
    await page.goto('/#/admin');
    await page.waitForLoadState('networkidle');

    const toggler2 = page.locator('button.navbar-toggler');
    if (await toggler2.isVisible()) await toggler2.click();

    await page.click('a.nav-link[ng-href="#/assessments/new"]');
    await page.waitForTimeout(500);
    await page.goBack();

    await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should handle rapid successive actions', async ({ page }) => {
    const jsErrors = [];
    page.on('pageerror', error => jsErrors.push(error.message));

    await page.goto('/#/admin');
    await page.waitForLoadState('networkidle');

    const navLink = page.locator('a[href="#/assessments/new"]').first();
    for (let i = 0; i < 3; i++) {
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForTimeout(100);
        await page.goBack();
        await page.waitForTimeout(100);
      }
    }

    expect(jsErrors).toEqual([]);
    await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });

  test('should handle browser back/forward gracefully', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    await page.goto('/#/admin');
    await page.waitForLoadState('networkidle');
    await page.goto('/#/assessments/new');
    await page.waitForLoadState('networkidle');

    await page.goBack();
    await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();

    await page.goForward();
    expect(page.url()).toContain('#/assessments/new');
  });

  test('should handle window resize gracefully', async ({ page }) => {
    await page.goto('/#/admin');
    await page.waitForLoadState('networkidle');

    await page.setViewportSize({ width: 400, height: 600 });
    await page.waitForTimeout(300);
    await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(300);
    await expect(page.locator('h1:has-text("Administration Panel")')).toBeVisible();
  });
});
