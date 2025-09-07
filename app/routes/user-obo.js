const express = require('express');
const router = express.Router();
const { oboMiddleware } = require('../middleware/obo-auth');
const { logger } = require('../utility/logger');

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
    requiredScopes: ["https://graph.microsoft.com/User.Read"], //TODO: THese are the wrong scopes, get these from config and use the terraform scopes
    forceInDevelopment: false, // Set to true to test OBO in development
  }),
  async (req, res) => {
    try {
      logger.info("📝 Getting user info via OBO flow");

      // In development mode, return mock data
      //TODO: Does this match what is returned from AAD?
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

      // Call Microsoft Graph API
      const fetch = require("node-fetch");
      //TODO: Fetch does not work
      const response = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: {
          Authorization: `Bearer ${graphToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(
          `Microsoft Graph API error: ${response.status} ${response.statusText}`
        );
      }

      const userData = await response.json();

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
    //TODO: THese are the wrong scopes, get these from config and use the terraform scopes
    requiredScopes: ["https://graph.microsoft.com/User.Read"],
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

      // Call Microsoft Graph API for profile photo
      const fetch = require("node-fetch");
      const response = await fetch(
        "https://graph.microsoft.com/v1.0/me/photo/$value",
        {
          headers: {
            Authorization: `Bearer ${graphToken}`,
          },
        }
      );

      if (response.status === 404) {
        return res.json({ message: "No profile photo found" });
      }

      if (!response.ok) {
        throw new Error(
          `Microsoft Graph API error: ${response.status} ${response.statusText}`
        );
      }

      const photoBuffer = await response.buffer();
      const photoBase64 = photoBuffer.toString("base64");

      res.json({
        photo: `data:image/jpeg;base64,${photoBase64}`,
        authMethod: "obo",
      });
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
    //TODO: THese are the wrong scopes, get these from config and use the terraform scopes. If these are needed, ensure they are in terraform
    requiredScopes: [
      "https://graph.microsoft.com/User.Read",
      "https://graph.microsoft.com/Calendars.Read",
    ],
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
