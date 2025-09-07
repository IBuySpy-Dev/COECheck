const express = require('express');
const router = express.Router();
const { oboMiddleware } = require('../middleware/obo-auth');
const { logger } = require('../utility/logger');
const { SCOPE_SETS } = require('../config/scopes');

/**
 * User API routes with On-Behalf-Of (OBO) flow
 * 
 * These routes demonstrate how to:
 * 1. Receive frontend MSAL token
 * 2. Exchange it for Microsoft Graph token via OBO
 * 3. Call Microsoft Graph APIs on behalf of the user
 */

// Get current user info using OBO to call Microsoft Graph
router.get(
  "/",
  oboMiddleware({
    requiredScopes: SCOPE_SETS.OBO_USER_PROFILE, // Use centralized scope configuration
    forceInDevelopment: false, // Set to true to test OBO in development
  }),
  async (req, res) => {
    try {
      logger.info("📝 Getting user info via OBO flow");

      // In development mode, return mock data that matches AAD structure
      if (process.env.NODE_ENV === "development") {
        return res.json({
          userPrincipalName: "developer@example.com",
          displayName: "Local Developer",
          givenName: "Local",
          surname: "Developer",
          mail: "developer@example.com",
          id: "local-dev-oid",
          authMethod: "mock",
        });
      }

      // In production, use the Graph token from OBO flow
      const graphToken = req.tokens.graphToken;

      // Call Microsoft Graph API using axios (more reliable than node-fetch v3)
      const axios = require("axios");
      const response = await axios.get("https://graph.microsoft.com/v1.0/me", {
        headers: {
          Authorization: `Bearer ${graphToken}`,
          "Content-Type": "application/json",
        },
      });

      const userData = response.data;

      logger.info("✅ User data retrieved via OBO flow", {
        userId: userData.id,
        userPrincipalName: userData.userPrincipalName,
      });

      res.json({
        ...userData,
        authMethod: "obo",
      });
    } catch (error) {
      logger.error("❌ Error getting user info via OBO", {
        error: error.message,
        correlationId: req.correlationId,
      });

      res.status(500).json({
        error: "Failed to get user information",
        message: error.message,
        correlationId: req.correlationId,
      });
    }
  }
);

// Get user's Microsoft Graph profile photo using OBO
router.get(
  "/photo",
  oboMiddleware({
    requiredScopes: SCOPE_SETS.OBO_USER_PROFILE, // Use centralized scope configuration
  }),
  async (req, res) => {
    try {
      if (process.env.NODE_ENV === "development") {
        return res.json({
          message: "Photo not available in development mode",
          authMethod: "mock",
        });
      }

      const graphToken = req.tokens.graphToken;

      // Call Microsoft Graph API for profile photo using axios
      const axios = require("axios");
      
      try {
        const response = await axios.get(
          "https://graph.microsoft.com/v1.0/me/photo/$value",
          {
            headers: {
              Authorization: `Bearer ${graphToken}`,
            },
            responseType: 'arraybuffer', // Handle binary data
          }
        );

        const photoBuffer = Buffer.from(response.data);
        const photoBase64 = photoBuffer.toString("base64");

        res.json({
          photo: `data:image/jpeg;base64,${photoBase64}`,
          authMethod: "obo",
        });
      } catch (photoError) {
        // Handle 404 (no photo) as expected case
        if (photoError.response && photoError.response.status === 404) {
          return res.json({ 
            message: "No profile photo found",
            authMethod: "obo" 
          });
        }
        throw photoError; // Re-throw other errors
      }
    } catch (error) {
      logger.error("❌ Error getting user photo via OBO", {
        error: error.message,
        correlationId: req.correlationId,
      });

      res.status(500).json({
        error: "Failed to get user photo",
        message: error.message,
        correlationId: req.correlationId,
      });
    }
  }
);

// Get user's calendar events using OBO (requires additional scope)
router.get(
  "/calendar",
  oboMiddleware({
    requiredScopes: SCOPE_SETS.OBO_USER_CALENDAR, // Use centralized scope configuration (requires admin consent in Azure AD)
  }),
  async (req, res) => {
    try {
      if (process.env.NODE_ENV === "development") {
        return res.json({
          value: [
            {
              subject: "Mock Meeting",
              start: { dateTime: new Date().toISOString() },
              end: { dateTime: new Date(Date.now() + 3600000).toISOString() },
            },
          ],
          authMethod: "mock",
        });
      }

      const graphToken = req.tokens.graphToken;

      // Call Microsoft Graph API for calendar
      const fetch = require("node-fetch");
      const response = await fetch(
        "https://graph.microsoft.com/v1.0/me/events?$top=10",
        {
          headers: {
            Authorization: `Bearer ${graphToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Microsoft Graph API error: ${response.status} ${response.statusText}`
        );
      }

      const calendarData = await response.json();

      res.json({
        ...calendarData,
        authMethod: "obo",
      });
    } catch (error) {
      logger.error("❌ Error getting calendar via OBO", {
        error: error.message,
        correlationId: req.correlationId,
      });

      res.status(500).json({
        error: "Failed to get calendar events",
        message: error.message,
        correlationId: req.correlationId,
      });
    }
  }
);

module.exports = router;
