const { ConfidentialClientApplication } = require("@azure/msal-node");
const { logger } = require("../utility/logger");
const { SCOPE_SETS } = require("../config/scopes");

/**
 * On-Behalf-Of (OBO) Flow Middleware for Express.js
 *
 * This middleware:
 * 1. Extracts the access token from the frontend (MSAL.js)
 * 2. Uses OBO flow to exchange it for tokens to call downstream APIs (Microsoft Graph, etc.)
 * 3. Attaches the downstream tokens to the request object
 *
 * Best Practices:
 * - Uses token caching to avoid repeated OBO calls
 * - Implements proper error handling and logging
 * - Supports multiple downstream APIs
 */

class OBOTokenManager {
  constructor() {
    this.msalConfig = {
      auth: {
        clientId: process.env.AAD_CLIENT_ID,
        clientSecret: process.env.AAD_CLIENT_SECRET,
        authority: `https://login.microsoftonline.com/${process.env.AAD_TENANT_ID}`,
      },
    };

    this.msalClient = new ConfidentialClientApplication(this.msalConfig);
    this.tokenCache = new Map(); // Simple in-memory cache (consider Redis for production)
    this.CACHE_DURATION = 50 * 60 * 1000; // 50 minutes (tokens expire in 60 minutes)
  }

  /**
   * Generate cache key for OBO tokens
   */
  getCacheKey(userToken, scopes) {
    const tokenHash = require("crypto")
      .createHash("sha256")
      .update(userToken)
      .digest("hex")
      .substring(0, 16);
    const scopesHash = require("crypto")
      .createHash("sha256")
      .update(scopes.sort().join(","))
      .digest("hex")
      .substring(0, 16);
    return `obo_${tokenHash}_${scopesHash}`;
  }

  /**
   * Exchange user token for downstream API token using OBO flow
   */
  async exchangeTokenOBO(userAccessToken, scopes) {
    try {
      const cacheKey = this.getCacheKey(userAccessToken, scopes);

      // Check cache first
      const cachedToken = this.tokenCache.get(cacheKey);
      if (cachedToken && cachedToken.expiresAt > Date.now()) {
        logger.info("🎯 Using cached OBO token", { scopes });
        return cachedToken.accessToken;
      }

      logger.info("🔄 Exchanging token via OBO flow", { scopes });

      const oboRequest = {
        oboAssertion: userAccessToken,
        scopes: scopes,
        skipCache: false, // Use MSAL's built-in cache
      };

      const response = await this.msalClient.acquireTokenOnBehalfOf(oboRequest);

      if (response && response.accessToken) {
        // Cache the token
        this.tokenCache.set(cacheKey, {
          accessToken: response.accessToken,
          expiresAt: Date.now() + this.CACHE_DURATION,
        });

        logger.info("✅ OBO token exchange successful", { scopes });
        return response.accessToken;
      } else {
        throw new Error("No access token returned from OBO flow");
      }
    } catch (error) {
      logger.error("❌ OBO token exchange failed", {
        error: error.message,
        scopes,
        correlationId: error.correlationId,
      });
      throw error;
    }
  }

  /**
   * Clean expired tokens from cache
   */
  cleanCache() {
    const now = Date.now();
    for (const [key, value] of this.tokenCache.entries()) {
      if (value.expiresAt <= now) {
        this.tokenCache.delete(key);
      }
    }
  }
}

// Only create the OBO manager if we're not in development mode
let oboManager = null;

// Initialize the OBO manager only when needed and not in development mode
function getOBOManager() {
  if (!oboManager && process.env.NODE_ENV !== "development") {
    // Validate required environment variables
    if (
      !process.env.AAD_CLIENT_ID ||
      !process.env.AAD_CLIENT_SECRET ||
      !process.env.AAD_TENANT_ID
    ) {
      throw new Error(
        "Azure AD credentials are required for OBO authentication. Please set AAD_CLIENT_ID, AAD_CLIENT_SECRET, and AAD_TENANT_ID environment variables."
      );
    }
    oboManager = new OBOTokenManager();

    // Clean cache every 10 minutes
    setInterval(() => oboManager.cleanCache(), 10 * 60 * 1000);
  }
  return oboManager;
}

/**
 * Express middleware for OBO token exchange
 */
function oboMiddleware(options = {}) {
  const {
    requiredScopes = SCOPE_SETS.OBO_USER_PROFILE, // Use centralized scope configuration from config/scopes.js
    skipAuthCheck = false,
  } = options;

  return async (req, res, next) => {
    try {
      // Skip in development mode unless explicitly required
      if (
        process.env.NODE_ENV === "development" &&
        !options.forceInDevelopment
      ) {
        logger.info("🚧 Skipping OBO in development mode");
        req.tokens = {
          graphToken: "mock-graph-token",
          userToken: "mock-user-token",
        };
        return next();
      }

      // Extract Bearer token from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        if (skipAuthCheck) {
          return next();
        }
        return res.status(401).json({
          error: "Unauthorized",
          message: "Bearer token required for OBO flow",
        });
      }

      const userToken = authHeader.substring(7); // Remove 'Bearer ' prefix

      // Get the OBO manager (this will create it if needed)
      const manager = getOBOManager();
      if (!manager) {
        throw new Error("OBO manager not available in development mode");
      }

      // Exchange for downstream tokens
      const graphToken = await manager.exchangeTokenOBO(
        userToken,
        requiredScopes
      );

      // Attach tokens to request for downstream use
      req.tokens = {
        userToken: userToken,
        graphToken: graphToken,
      };

      logger.info("🎯 OBO middleware completed successfully");
      next();
    } catch (error) {
      logger.error("❌ OBO middleware error", {
        error: error.message,
        correlationId: req.correlationId,
        path: req.path,
      });

      // Check if it's an authentication error
      if (
        error.message.includes("AADSTS") ||
        error.message.includes("invalid_grant")
      ) {
        return res.status(401).json({
          error: "Authentication failed",
          message: "Unable to exchange token for downstream API access",
          details:
            process.env.NODE_ENV === "development" ? error.message : undefined,
        });
      }

      // Other errors
      res.status(500).json({
        error: "Internal server error",
        message: "Token exchange failed",
        correlationId: req.correlationId,
      });
    }
  };
}

module.exports = {
  oboMiddleware,
  OBOTokenManager,
};
