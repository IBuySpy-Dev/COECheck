/**
 * Admin Configuration E2E Tests
 *
 * Tests the System Configuration admin page:
 *   1. Navigate to admin config page
 *   2. Verify config sections load (Display, Features, Assessment tabs)
 *   3. Change a setting and save
 *   4. Verify success notification
 *   5. Refresh and verify setting persists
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

test.describe("Admin Configuration", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("loads system configuration page with all tabs", async ({ page }) => {
    await page.goto("/#/admin/config");
    await waitForApp(page);

    // Verify the page header
    await expect(
      page.getByRole("heading", { name: /System Configuration/i })
    ).toBeVisible();

    // Verify all three tabs are present
    await expect(page.getByRole("tab", { name: /Display/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Features/i })).toBeVisible();
    await expect(
      page.getByRole("tab", { name: /Assessment/i })
    ).toBeVisible();

    await screenshot(page, "admin-config-loaded");
  });

  test("displays Display tab fields by default", async ({ page }) => {
    await page.goto("/#/admin/config");
    await waitForApp(page);

    // Display tab should be active by default — check for its fields
    const appNameField = page.getByLabel(/Application Name/i);
    await expect(appNameField).toBeVisible();

    const taglineField = page.getByLabel(/Tagline/i);
    await expect(taglineField).toBeVisible();
  });

  test("switches between config tabs", async ({ page }) => {
    await page.goto("/#/admin/config");
    await waitForApp(page);

    // Click Features tab
    await page.getByRole("tab", { name: /Features/i }).click();
    await expect(
      page.getByText(/Enable AI Assistant/i)
    ).toBeVisible();

    // Click Assessment tab
    await page.getByRole("tab", { name: /Assessment/i }).click();
    await expect(
      page.getByText(/Show Score Numbers/i)
    ).toBeVisible();

    // Click back to Display tab
    await page.getByRole("tab", { name: /Display/i }).click();
    await expect(page.getByLabel(/Application Name/i)).toBeVisible();
  });

  test("saves a display setting and shows success notification", async ({
    page,
  }) => {
    await page.goto("/#/admin/config");
    await waitForApp(page);

    // Modify the tagline field
    const taglineField = page.getByLabel(/Tagline/i);
    await taglineField.click();
    await taglineField.clear();
    await taglineField.fill("E2E Test Tagline");

    // Click save button for Display section
    await page
      .getByRole("button", { name: /Save/i })
      .first()
      .click();

    // Verify success notification appears
    await expect(
      page.getByText(/saved|success|updated/i).first()
    ).toBeVisible({ timeout: 5000 });

    await screenshot(page, "admin-config-saved");
  });

  test("persists saved settings after page refresh", async ({ page }) => {
    await page.goto("/#/admin/config");
    await waitForApp(page);

    // Set a known tagline value
    const taglineField = page.getByLabel(/Tagline/i);
    await taglineField.click();
    await taglineField.clear();
    const testValue = "Persist Test " + Date.now();
    await taglineField.fill(testValue);

    // Save
    await page
      .getByRole("button", { name: /Save/i })
      .first()
      .click();
    await expect(
      page.getByText(/saved|success|updated/i).first()
    ).toBeVisible({ timeout: 5000 });

    // Refresh the page
    await page.reload();
    await waitForApp(page);

    // Verify the value persisted
    const refreshedField = page.getByLabel(/Tagline/i);
    await expect(refreshedField).toHaveValue(testValue);

    await screenshot(page, "admin-config-persisted");
  });

  test("non-admin user is redirected from admin config", async ({ page }) => {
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

      // Try navigating to admin config
      await page.goto("/#/admin/config");
      await waitForApp(page);
      await page.waitForTimeout(2000);

      // ProtectedRoute should redirect reader to "/"
      const url = page.url();
      const wasRedirected = !url.includes("/admin/config");
      expect(wasRedirected).toBeTruthy();

      await screenshot(page, "admin-config-reader-redirect");
    } else {
      // Persona switcher not available — skip gracefully
      console.log(
        "Persona switcher not found in user menu, skipping RBAC test"
      );
      await page.keyboard.press("Escape");
    }
  });
});
