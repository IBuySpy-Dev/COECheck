module.exports = function (app) {
  var apiVersion = require("../middleware/api-version");

  // Create versioned router — all API routes live under /api/v1
  var v1 = apiVersion.createVersionedRouter(1);

  // In development mode, use the simplified routes without authentication
  // Use production_local to test MSAL authentication locally
  if (process.env.NODE_ENV === "development") {
    console.log("Using development routes");
    // Use dev-routes.js which has simplified routes without authentication
    const devRoutes = require("../routes/dev-routes");

    // Environment route (common to both modes)
    v1.use("/environment", require("../routes/environment"));
    v1.use("/ui", require("../routes/ui"));

    // Development-specific routes FIRST (before conflicting middleware)
    v1.get("/dev/users", devRoutes.getMockUsers); // Get available mock users
    v1.post("/dev/switch-user", devRoutes.switchMockUser); // Switch between mock users

    // Override standard routes with development versions
    v1.get("/schema", devRoutes.getSchema);
    v1.get("/schema/:assessmentType", devRoutes.getSchema);
    v1.get("/assessments", devRoutes.getAssessments);
    v1.get("/assessments/:id", devRoutes.getAssessment);
    v1.post("/assessments/my", devRoutes.getMyAssessments);
    v1.post("/assessments", devRoutes.createAssessment);
    v1.delete("/assessments/:id", devRoutes.deleteAssessment);
    v1.get("/assessment-types", devRoutes.getAssessmentTypes);
    v1.post("/assessment-types", devRoutes.createAssessmentType);
    v1.get(
      "/assessment-types/available",
      devRoutes.getAvailableAssessmentTypes
    );
    v1.get(
      "/assessment-types/default",
      devRoutes.getDefaultAssessmentType
    );
    v1.put("/assessment-types/:id/set-default", devRoutes.setDefaultAssessmentType);
    v1.post("/assessment-types/:id/publish", devRoutes.publishAssessmentType);
    v1.put("/assessment-types/:id", devRoutes.updateAssessmentType);
    v1.delete("/assessment-types/:id", devRoutes.deleteAssessmentType);
    v1.get("/documentation", devRoutes.getDocumentation);
    v1.get("/documentation/help", devRoutes.getHelp);
    v1.get("/user", devRoutes.getUserInfo); // Override user info for development

    // OBO test routes for development
    v1.use("/user-obo", require("../routes/user-obo"));
    // CDN diagnostics
    v1.use("/cdn", require("../routes/cdn-test"));
    // Test routes for MSAL and RBAC testing
    v1.use("/test", require("../routes/test"));

    // Serve the MSAL test page
    app.get("/test/msal-rbac", function (req, res) {
      res.sendFile(
        require("path").join(__dirname, "../public/msal-rbac-test.html")
      );
    });

    // Serve the RBAC debug console
    app.get("/debug-rbac", function (req, res) {
      res.sendFile(
        require("path").join(__dirname, "../public/debug-rbac.html")
      );
    });

    // Assessment instances routes for development (mock responses)
    v1.get("/assessment-instances", function (req, res) {
      res.json([]); // Return empty array for development
    });
    v1.post("/assessment-instances", function (req, res) {
      res.json({
        id: "dev-instance-" + Date.now(),
        message: "Mock assessment instance created",
      });
    });

    // Admin user management & activity log (development — no auth required)
    app.use("/api/admin", require("../routes/admin-users"));
    // Admin data management routes (development — no auth required)
    app.use("/api/admin", require("../routes/admin-data"));

    // Admin assessment type authoring routes (development — no auth required)
    v1.use("/admin/assessment-types", require("../routes/assessment-type-authoring"));
    // Admin system configuration routes (development — no auth required)
    app.use("/api/admin", require("../routes/admin-config"));

    // User auto-registration middleware (development)
    app.use(require("../middleware/user-registration"));
  } else {
    // In production, use the regular routes with authentication
    console.log("Using production routes with authentication");
    const authenticate = require("../middleware/authenticate");

    // Production routes with full authentication and Cosmos DB
    v1.use("/schema", authenticate, require("../routes/schema"));
    v1.use("/assessments", authenticate, require("../routes/assessments"));
    v1.use(
      "/assessment-types",
      authenticate,
      require("../routes/assessment-types")
    );
    v1.use(
      "/assessment-instances",
      authenticate,
      require("../routes/assessment-instances")
    );
    v1.use("/documentation", require("../routes/documentation"));
    v1.use("/user", authenticate, require("../routes/user"));
    v1.use("/user-obo", require("../routes/user-obo"));

    // Environment and UI routes (common to both modes)
    v1.use("/environment", require("../routes/environment"));
    v1.use("/ui", require("../routes/ui"));

    // CDN diagnostics
    v1.use("/cdn", require("../routes/cdn-test"));
    // Test routes for MSAL and RBAC testing
    v1.use("/test", require("../routes/test"));

    // Serve the MSAL test page
    app.get("/test/msal-rbac", function (req, res) {
      res.sendFile(
        require("path").join(__dirname, "../public/msal-rbac-test.html")
      );
    });

    // Serve the RBAC debug console
    app.get("/debug-rbac", function (req, res) {
      res.sendFile(
        require("path").join(__dirname, "../public/debug-rbac.html")
      );
    });

    // Admin data management routes (production - requires authentication)
    app.use("/api/admin", authenticate, require("../routes/admin-data"));

    // Admin user management & activity log (production — admin only)
    const authorize = require("../middleware/authorize");
    app.use("/api/admin", authenticate, authorize.requireAdmin, require("../routes/admin-users"));

    // Admin assessment type authoring routes (production — requires authentication)
    v1.use("/admin/assessment-types", authenticate, require("../routes/assessment-type-authoring"));
    // Admin system configuration routes (production — admin only)
    app.use("/api/admin", authenticate, authorize.requireAdmin, require("../routes/admin-config"));

    // User auto-registration middleware (production)
    app.use(require("../middleware/user-registration"));
  }

  // Mount versioned API router
  app.use("/api/v1", v1);

  // Reject unsupported API versions (e.g., /api/v99/...)
  app.use(apiVersion.rejectUnsupportedVersions());

  // Backward-compatible redirects: /api/* → /api/v1/*
  app.use(apiVersion.backwardCompatibleRedirect());

  // 404 for API routes only; non-API routes fall through to SPA fallback
  app.use(function (req, res, next) {
    if (req.path.startsWith('/api')) {
      res.status(404).send("No content could be located at this URL.");
    } else {
      next();
    }
  });
};
