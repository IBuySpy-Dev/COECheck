const { test, expect } = require("@playwright/test");

test("Simple connectivity test", async ({ page }) => {
  await page.goto("/"); // Use relative URL, baseURL will be prepended automatically
  await expect(page).toHaveTitle(/Assessment Center/);
  console.log("✅ Simple connectivity test passed");
});
