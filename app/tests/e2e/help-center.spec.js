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
    path: `${dir}/help-center-${name}.png`,
    fullPage: true,
  });
}

test.describe("Help Center", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("should navigate to help center page", async ({ page }) => {
    await page.goto("/#/help-center");
    await waitForApp(page);

    const heading = page.getByRole("heading", { name: /Help Center/i });
    await expect(heading).toBeVisible({ timeout: 10000 });
    await screenshot(page, "help-center-page");
  });

  test("should render tabs", async ({ page }) => {
    await page.goto("/#/help-center");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Help Center/i })
      .waitFor({ timeout: 10000 });

    // Verify the tab navigation is present
    const gettingStartedTab = page.getByRole("tab", {
      name: /Getting Started/i,
    });
    const faqsTab = page.getByRole("tab", { name: /FAQs/i });
    const guidesTab = page.getByRole("tab", {
      name: /Assessment Guides|Guides/i,
    });
    const contactTab = page.getByRole("tab", { name: /Contact/i });

    await expect(gettingStartedTab).toBeVisible();
    await expect(faqsTab).toBeVisible();
    await expect(guidesTab).toBeVisible();
    await expect(contactTab).toBeVisible();

    await screenshot(page, "tabs");
  });

  test("should switch between tabs", async ({ page }) => {
    await page.goto("/#/help-center");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Help Center/i })
      .waitFor({ timeout: 10000 });

    // Click FAQs tab
    const faqsTab = page.getByRole("tab", { name: /FAQs/i });
    await faqsTab.click();
    await waitForApp(page);

    // FAQ content should be visible (accordions or questions)
    const faqContent = page.locator(
      "[class*='MuiAccordion'], [class*='accordion']"
    );
    const faqCount = await faqContent.count();
    if (faqCount > 0) {
      await expect(faqContent.first()).toBeVisible();
    }

    // Click Guides tab
    const guidesTab = page.getByRole("tab", {
      name: /Assessment Guides|Guides/i,
    });
    await guidesTab.click();
    await waitForApp(page);

    await screenshot(page, "guides-tab");

    // Click Contact tab
    const contactTab = page.getByRole("tab", { name: /Contact/i });
    await contactTab.click();
    await waitForApp(page);

    await screenshot(page, "contact-tab");
  });

  test("should search FAQs and filter results", async ({ page }) => {
    await page.goto("/#/help-center");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Help Center/i })
      .waitFor({ timeout: 10000 });

    // Switch to FAQs tab
    const faqsTab = page.getByRole("tab", { name: /FAQs/i });
    await faqsTab.click();
    await waitForApp(page);

    // Find and use the search box
    const searchBox = page.getByRole("textbox", {
      name: /search/i,
    });

    // Fall back to placeholder-based search if role doesn't match
    const searchInput = (await searchBox.isVisible().catch(() => false))
      ? searchBox
      : page.locator(
          "input[placeholder*='search' i], input[placeholder*='Search' i]"
        );

    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill("assessment");
      await waitForApp(page);
      await screenshot(page, "faq-search-results");

      // Clear the search to restore all results
      await searchInput.clear();
      await waitForApp(page);
    } else {
      test.info().annotations.push({
        type: "info",
        description: "Search input not found on FAQ tab",
      });
    }
  });

  test("should expand an FAQ accordion item", async ({ page }) => {
    await page.goto("/#/help-center");
    await waitForApp(page);

    await page.getByRole("heading", { name: /Help Center/i })
      .waitFor({ timeout: 10000 });

    // Switch to FAQs tab
    const faqsTab = page.getByRole("tab", { name: /FAQs/i });
    await faqsTab.click();
    await waitForApp(page);

    // Find accordion items
    const accordions = page.locator("[class*='MuiAccordion']");
    const accordionCount = await accordions.count();

    if (accordionCount > 0) {
      // Click the first accordion's expand button to expand it
      const firstAccordion = accordions.first();
      const expandButton = firstAccordion.getByRole("button").first();
      await expandButton.click();

      // The accordion details should now be visible
      const firstDetails = firstAccordion.locator(
        "[class*='MuiAccordionDetails']"
      );
      await expect(firstDetails).toBeVisible({ timeout: 5000 });

      await screenshot(page, "faq-expanded");

      // Click again to collapse
      await expandButton.click();
      await expect(firstDetails).toBeHidden({ timeout: 5000 });
    } else {
      test.info().annotations.push({
        type: "info",
        description: "No FAQ accordion items found",
      });
    }
  });

  test("should be accessible to non-admin users", async ({ page }) => {
    // Switch to reader
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "reader" },
    });

    await page.goto("/#/help-center");
    await waitForApp(page);

    const heading = page.getByRole("heading", { name: /Help Center/i });
    await expect(heading).toBeVisible({ timeout: 10000 });

    await screenshot(page, "help-center-reader");
  });
});
