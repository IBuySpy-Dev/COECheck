const { logger } = require('../utility/logger');
const { apiLimiter, authLimiter } = require('../middleware/rate-limiter');

module.exports = function (app) {
  var apiVersion = require("../middleware/api-version");

  app.use("/api", apiLimiter);

  // Create versioned router — all API routes live under /api/v1
  var v1 = apiVersion.createVersionedRouter(1);

  // Version info endpoint (no auth required)
  v1.get("/version", function (req, res) {
    res.json({
      version: apiVersion.CURRENT_VERSION,
      supported: apiVersion.SUPPORTED_VERSIONS,
      deprecated: [],
      latest: apiVersion.CURRENT_VERSION,
    });
  });

  // In development mode, use the simplified routes without authentication
  // Use production_local to test MSAL authentication locally
  if (process.env.NODE_ENV === "development") {
    logger.info('Using development routes');
    // Use dev-routes.js which has simplified routes without authentication
    const devRoutes = require("../routes/dev-routes");

    // Environment route (common to both modes)
    v1.use("/environment", require("../routes/environment"));
    v1.use("/ui", require("../routes/ui"));

    // Development-specific routes FIRST (before conflicting middleware)
    v1.get("/dev/users", devRoutes.getMockUsers); // Get available mock users
    v1.post("/dev/switch-user", authLimiter, devRoutes.switchMockUser); // Switch between mock users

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
    v1.get("/documentation/faqs", devRoutes.getFaqs);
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

    // Assessment history routes (development — no auth required)
    v1.use("/assessments/history", require("../routes/assessment-history"));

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

    // Feature flags (public — no auth required)
    v1.use("/flags", require("../routes/feature-flags"));

    // Client telemetry (no auth required — accepts batched events from frontend)
    v1.use("/telemetry", require("../routes/telemetry"));

    // AI generation routes (development — no auth required)
    v1.use("/ai", require("../routes/ai-generate"));

    // Admin routes (development — no auth required)
    v1.use("/admin", require("../routes/admin-users"));
    v1.use("/admin", require("../routes/admin-data"));
    v1.use("/admin/assessment-types", require("../routes/assessment-type-authoring"));
    v1.use("/admin", require("../routes/admin-config"));
    v1.use("/admin/group-mappings", require("../routes/admin-group-mappings"));
    v1.use("/admin/teams", require("../routes/admin-teams"));
    v1.use("/admin/faqs", require("../routes/admin-faqs"));
    v1.use("/groups", require("../routes/group-coordinator"));

    // User auto-registration middleware (development)
    app.use(require("../middleware/user-registration"));
  } else {
    // In production, use the regular routes with authentication
    logger.info('Using production routes with authentication');
    const authenticate = require("../middleware/authenticate");

    // Group-based role enrichment middleware (maps Entra group IDs → app roles)
    const enrichRoles = require("../middleware/enrich-roles");

    // Production routes with full authentication and Cosmos DB
    v1.use("/schema", authenticate, enrichRoles, require("../routes/schema"));
    v1.use("/assessments/history", authenticate, enrichRoles, require("../routes/assessment-history"));
    v1.use("/assessments", authenticate, enrichRoles, require("../routes/assessments"));
    v1.use(
      "/assessment-types",
      authenticate,
      enrichRoles,
      require("../routes/assessment-types")
    );
    v1.use(
      "/assessment-instances",
      authenticate,
      enrichRoles,
      require("../routes/assessment-instances")
    );
    v1.use("/documentation", require("../routes/documentation"));
    v1.use("/user", authenticate, enrichRoles, require("../routes/user"));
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

    // Feature flags (public — no auth required)
    v1.use("/flags", require("../routes/feature-flags"));

    // Client telemetry (no auth required — accepts batched events from frontend)
    v1.use("/telemetry", require("../routes/telemetry"));

    // AI generation routes (production — requires authentication + author role)
    const authorize = require("../middleware/authorize");
    v1.use("/ai", authenticate, enrichRoles, authorize.requireAuthor, require("../routes/ai-generate"));

    // Admin routes (production — requires authentication + admin role)
    v1.use("/admin", authenticate, enrichRoles, require("../routes/admin-data"));
    v1.use("/admin", authenticate, enrichRoles, authorize.requireAdmin, require("../routes/admin-users"));
    v1.use("/admin/assessment-types", authenticate, enrichRoles, require("../routes/assessment-type-authoring"));
    v1.use("/admin", authenticate, enrichRoles, authorize.requireAdmin, require("../routes/admin-config"));
    v1.use("/admin/group-mappings", authenticate, enrichRoles, authorize.requireAdmin, require("../routes/admin-group-mappings"));
    v1.use("/admin/teams", authenticate, enrichRoles, authorize.requireAdmin, require("../routes/admin-teams"));
    v1.use("/admin/faqs", authenticate, enrichRoles, authorize.requireAdmin, require("../routes/admin-faqs"));
    v1.use("/groups", authenticate, enrichRoles, authorize.requireContributor, require("../routes/group-coordinator"));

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
