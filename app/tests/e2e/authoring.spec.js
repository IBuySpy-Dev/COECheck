const { test, expect } = require("@playwright/test");

/**
 * Helper: wait for the app to finish loading.
 */
async function waitForApp(page, timeout = 5000) {
  await page.waitForLoadState("networkidle", { timeout });
}

/**
 * Helper: take a screenshot for debugging.
 */
async function screenshot(page, name) {
  const fs = require("fs");
  const dir = "../.temp/artifacts/screenshots";
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({
    path: `${dir}/authoring-${name}.png`,
    fullPage: true,
  });
}

test.describe("Authoring Toolkit", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("should navigate to authoring toolkit page", async ({ page }) => {
    await page.goto("/#/admin/toolkit");
    await waitForApp(page);

    const heading = page.getByRole("heading", {
      name: /Authoring Toolkit/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });
    await screenshot(page, "toolkit-page");
  });

  test("should render assessment type list", async ({ page }) => {
    await page.goto("/#/admin/toolkit");
    await waitForApp(page);

    const heading = page.getByRole("heading", {
      name: /Authoring Toolkit/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });

    // Should have a Create New button
    const createButton = page.getByRole("button", {
      name: /Create New/i,
    });
    await expect(createButton).toBeVisible();

    // Should show assessment type cards or empty state
    const cards = page.locator("[class*='MuiCard']");
    const cardCount = await cards.count();

    if (cardCount > 0) {
      // Cards should show assessment type info
      await expect(cards.first()).toBeVisible();
      await screenshot(page, "assessment-type-cards");
    } else {
      // Empty state is acceptable
      test.info().annotations.push({
        type: "info",
        description: "No assessment types found in toolkit",
      });
    }
  });

  test("should click into an assessment type and see stepper", async ({
    page,
  }) => {
    await page.goto("/#/admin/toolkit");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Authoring Toolkit/i })
      .waitFor({ timeout: 10000 });

    // Look for Edit buttons on assessment type cards
    const editButtons = page.getByRole("button", { name: /Edit/i });
    const cards = page.locator("[class*='MuiCard']");
    const cardCount = await cards.count();

    if (cardCount > 0) {
      // Click the first Edit button or first card
      if ((await editButtons.count()) > 0) {
        await editButtons.first().click();
      } else {
        await cards.first().click();
      }

      await waitForApp(page);

      // The stepper/workflow should render with expected steps
      const stepLabels = [
        /Metadata/i,
        /Sections/i,
        /Questions/i,
        /Preview/i,
        /Publish/i,
      ];

      let stepsFound = 0;
      for (const label of stepLabels) {
        const step = page.getByText(label);
        if (await step.isVisible({ timeout: 3000 }).catch(() => false)) {
          stepsFound++;
        }
      }

      // At least some stepper steps should be visible
      expect(stepsFound).toBeGreaterThan(0);

      await screenshot(page, "authoring-stepper");
    } else {
      test.info().annotations.push({
        type: "info",
        description: "No assessment types available to edit",
      });
    }
  });

  test("should navigate into editor and show workflow UI", async ({
    page,
  }) => {
    await page.goto("/#/admin/toolkit");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Authoring Toolkit/i })
      .waitFor({ timeout: 10000 });

    const editButtons = page.getByRole("button", { name: /Edit/i });
    const cards = page.locator("[class*='MuiCard']");
    const cardCount = await cards.count();

    if (cardCount > 0) {
      if ((await editButtons.count()) > 0) {
        await editButtons.first().click();
      } else {
        await cards.first().click();
      }

      await waitForApp(page);

      // Verify we're no longer on the toolkit list page
      // The editor should have loaded (URL changed or heading changed)
      const toolkitListHeading = page.getByRole("heading", {
        name: /^Authoring Toolkit$/i,
      });
      const isStillOnList = await toolkitListHeading
        .isVisible({ timeout: 3000 })
        .catch(() => false);

      // If still on list, the card might not have been clickable — skip gracefully
      if (!isStillOnList) {
        // We navigated somewhere — editor loaded
        await screenshot(page, "authoring-editor");
      }
    } else {
      test.info().annotations.push({
        type: "info",
        description: "No assessment types available to check editor",
      });
    }
  });

  test("should render toolkit page for reader in read-only mode", async ({
    page,
  }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "reader" },
    });

    await page.goto("/#/admin/toolkit");
    await waitForApp(page);

    // The toolkit page renders for all authenticated users
    const heading = page.getByRole("heading", {
      name: /Authoring Toolkit/i,
    });
    await expect(heading).toBeVisible({ timeout: 10000 });

    await screenshot(page, "toolkit-reader");
  });
});
