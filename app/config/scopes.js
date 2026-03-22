// Centralized scope configuration for Azure AD and Microsoft Graph
// This ensures consistency across all authentication flows

//TODO: This should not have secrets. Throw if not configured properly. For development, use .env file or local config that is not checked in.
const ENV = {
    AAD_CLIENT_ID: process.env.AAD_CLIENT_ID || 'REDACTED-CLIENT-ID',
    AAD_TENANT_ID: process.env.AAD_TENANT_ID || 'REDACTED-TENANT-ID'
};

// Application-specific scopes for our NextRung API
const APP_SCOPES = {
    // Scope for accessing our backend API (used by frontend)
    ACCESS_AS_USER: `api://${ENV.AAD_CLIENT_ID}/access_as_user`,
    
    // Alternative format for some contexts
    ACCESS_AS_USER_SHORT: 'access_as_user'
};

// Microsoft Graph scopes for OBO flow
const GRAPH_SCOPES = {
    // Basic user profile information
    USER_READ: 'https://graph.microsoft.com/User.Read',
    
    // User profile photo
    USER_READ_BASIC_ALL: 'https://graph.microsoft.com/User.ReadBasic.All',
    
    // Calendar access (optional - requires admin consent)
    CALENDARS_READ: 'https://graph.microsoft.com/Calendars.Read',
    
    // Group memberships (if needed for role checking)
    GROUP_READ_ALL: 'https://graph.microsoft.com/Group.Read.All'
};

// Default scope sets for different use cases
const SCOPE_SETS = {
    // For frontend authentication (requesting access to our API)
    FRONTEND_AUTH: [APP_SCOPES.ACCESS_AS_USER],
    
    // For OBO flow to access Microsoft Graph basic profile
    OBO_USER_PROFILE: [GRAPH_SCOPES.USER_READ],
    
    // For OBO flow to access Microsoft Graph user info and photo
    OBO_USER_EXTENDED: [GRAPH_SCOPES.USER_READ, GRAPH_SCOPES.USER_READ_BASIC_ALL],
    
    // For OBO flow to access calendar (requires additional permissions in Azure AD)
    OBO_USER_CALENDAR: [GRAPH_SCOPES.USER_READ, GRAPH_SCOPES.CALENDARS_READ],
    
    // For development/testing
    DEVELOPMENT: ['openid', 'profile', 'email']
};

module.exports = {
    APP_SCOPES,
    GRAPH_SCOPES,
    SCOPE_SETS,
    ENV
};
