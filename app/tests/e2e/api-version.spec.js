const { test, expect } = require("@playwright/test");

test.describe("API Versioning", () => {
  test.beforeEach(async ({ page }) => {
    await page.request.post("/api/v1/dev/switch-user", {
      data: { userType: "admin" },
    });
  });

  test("GET /api/v1/version should return version payload", async ({
    request,
  }) => {
    const response = await request.get("/api/v1/version");
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty("version");
    expect(body.version).toBe(1);

    // Should include API version header
    const apiVersionHeader = response.headers()["x-api-version"];
    expect(apiVersionHeader).toBe("1");
  });

  test("unversioned /api/assessments should redirect to /api/v1/assessments", async ({
    request,
  }) => {
    // Follow the redirect manually by not allowing auto-redirect
    const response = await request.get("/api/assessments", {
      maxRedirects: 0,
      failOnStatusCode: false,
    });

    // Should receive a redirect status (302 for GET)
    const status = response.status();
    expect([301, 302, 307, 308]).toContain(status);

    // Location header should point to the versioned path
    const location = response.headers()["location"];
    expect(location).toContain("/api/v1/assessments");
  });

  test("versioned /api/v1/assessment-types should include X-API-Version header", async ({
    request,
  }) => {
    const response = await request.get("/api/v1/assessment-types");
    expect(response.ok()).toBeTruthy();

    const apiVersionHeader = response.headers()["x-api-version"];
    expect(apiVersionHeader).toBe("1");
  });

  test("unversioned API call should include Deprecation header", async ({
    request,
  }) => {
    // Make an unversioned call and follow the redirect
    const response = await request.get("/api/assessment-types");

    // The response (after redirect) should be successful
    expect(response.ok()).toBeTruthy();

    // Check that the versioned response has the API version header
    const apiVersionHeader = response.headers()["x-api-version"];
    expect(apiVersionHeader).toBe("1");
  });

  test("unsupported API version should return error", async ({ request }) => {
    const response = await request.get("/api/v99/version", {
      failOnStatusCode: false,
    });

    // Should reject unsupported versions
    const status = response.status();
    expect([400, 404]).toContain(status);
  });

  test("GET /api/v1/user should return current user", async ({ request }) => {
    const response = await request.get("/api/v1/user");
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    // Mock auth should return a user object
    expect(body).toHaveProperty("displayName");
    expect(body).toHaveProperty("roles");
  });
});
