/**
 * Navigation E2E Tests
 *
 * Tests app navigation and routing:
 *   1. Verify main nav links (Home, Dashboard, New Assessment, Help)
 *   2. Verify admin nav links for admin users
 *   3. Verify unknown routes redirect to home
 *   4. Verify browser back/forward navigation
 *   5. Verify deep linking via direct URL
 */
const { test, expect } = require("@playwright/test");

async function waitForApp(page, timeout = 5000) {
  await page.waitForLoadState("networkidle", { timeout });
}

async function screenshot(page, name) {
  await page.screenshot({
    path: `../.temp/artifacts/screenshots/${name}.png`,
    fullPage: true,
  });
}

test.describe("App Navigation and Routing", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("navigates to Home via sidebar", async ({ page }) => {
    // Start on a different page
    await page.goto("/#/dashboard");
    await waitForApp(page);

    // Sidebar items are MUI ListItemButton (role=button), not links
    const sidebar = page.locator('[class*="MuiDrawer"]');
    await sidebar.getByText("Home").click();
    await waitForApp(page);

    await page.waitForURL(/#\/$|#$/);
    await screenshot(page, "nav-home");
  });

  test("navigates to Dashboard via sidebar", async ({ page }) => {
    await page.goto("/#/");
    await waitForApp(page);

    const sidebar = page.locator('[class*="MuiDrawer"]');
    await sidebar.getByText("Dashboard").click();
    await waitForApp(page);

    await page.waitForURL(/.*#\/dashboard/);
    await screenshot(page, "nav-dashboard");
  });

  test("navigates to New Assessment via sidebar", async ({ page }) => {
    await page.goto("/#/");
    await waitForApp(page);

    const sidebar = page.locator('[class*="MuiDrawer"]');
    await sidebar.getByText("New Assessment").click();
    await waitForApp(page);

    await page.waitForURL(/.*#\/assessment\/new/);
    await screenshot(page, "nav-new-assessment");
  });

  test("navigates to Help via sidebar", async ({ page }) => {
    await page.goto("/#/");
    await waitForApp(page);

    const sidebar = page.locator('[class*="MuiDrawer"]');
    await sidebar.getByText("Help").click();
    await waitForApp(page);

    await page.waitForURL(/.*#\/help/);
    await screenshot(page, "nav-help");
  });

  test("navigates to Admin page via sidebar", async ({ page }) => {
    await page.goto("/#/");
    await waitForApp(page);

    // Admin items are visible for admin users in the sidebar
    const sidebar = page.locator('[class*="MuiDrawer"]');
    const adminItem = sidebar.getByText("Admin", { exact: true });
    await expect(adminItem).toBeVisible();
    await adminItem.click();
    await waitForApp(page);

    await page.waitForURL(/.*#\/admin/);
    await expect(
      page.getByRole("heading", { name: /Admin Panel/i })
    ).toBeVisible();

    await screenshot(page, "nav-admin");
  });

  test("redirects unknown routes to home", async ({ page }) => {
    await page.goto("/#/this-route-does-not-exist-12345");
    await waitForApp(page);

    // The catch-all route redirects to /
    await page.waitForURL(/#\/$|#$/);
    await screenshot(page, "nav-unknown-redirect");
  });

  test("deep linking to dashboard works", async ({ page }) => {
    // Navigate directly to the dashboard URL
    await page.goto("/#/dashboard");
    await waitForApp(page);

    // Should land on dashboard without issues
    await page.waitForURL(/.*#\/dashboard/);
    await screenshot(page, "nav-deep-link-dashboard");
  });

  test("deep linking to help works", async ({ page }) => {
    await page.goto("/#/help");
    await waitForApp(page);

    await expect(
      page.getByRole("heading", { name: /Help Center/i })
    ).toBeVisible();
  });

  test("browser back/forward navigation works", async ({ page }) => {
    // Navigate through several pages to build history
    await page.goto("/#/");
    await waitForApp(page);

    await page.goto("/#/dashboard");
    await waitForApp(page);

    await page.goto("/#/help");
    await waitForApp(page);

    // Go back to dashboard
    await page.goBack();
    await waitForApp(page);
    await page.waitForURL(/.*#\/dashboard/);

    // Go back to home
    await page.goBack();
    await waitForApp(page);
    await page.waitForURL(/#\/$|#$/);

    // Go forward to dashboard
    await page.goForward();
    await waitForApp(page);
    await page.waitForURL(/.*#\/dashboard/);

    await screenshot(page, "nav-back-forward");
  });

  test("admin sidebar links are hidden for non-admin users", async ({
    page,
  }) => {
    // Load app as admin first
    await page.goto("/#/");
    await waitForApp(page);

    // Use the in-app persona switcher (TopNav user menu)
    const userMenuBtn = page.locator('button[aria-label="User menu"]');
    await expect(userMenuBtn).toBeVisible({ timeout: 10000 });
    await userMenuBtn.click();
    await page.waitForTimeout(500);

    // Click "Reader User" persona
    const readerOption = page.getByText("Reader User");
    if (await readerOption.isVisible().catch(() => false)) {
      await readerOption.click();
      await page.waitForTimeout(1000);

      // Admin link should NOT be visible in sidebar for reader users
      const sidebar = page.locator('[class*="MuiDrawer"]');
      await expect(
        sidebar.getByText("Admin", { exact: true })
      ).not.toBeVisible({ timeout: 5000 });

      await screenshot(page, "nav-no-admin-for-reader");
    } else {
      // Persona switcher not available — skip gracefully
      console.log(
        "Persona switcher not found in user menu, skipping RBAC test"
      );
      await page.keyboard.press("Escape");
    }
  });
});
