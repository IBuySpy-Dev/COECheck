# Azure AD Application API Exposure Fix - Manual Steps

## Problem
Your MSAL.js + OBO flow is failing with error:
**AADSTS50011: The resource principal named api://REDACTED-CLIENT-ID was not found in the tenant**

## Root Cause
The Azure AD application needs to expose an API scope for the On-Behalf-Of flow to work.

## Solution: Configure API Exposure via Azure Portal

### Step 1: Navigate to Azure AD App Registration
1. Go to https://portal.azure.com
2. Search for "Azure Active Directory" 
3. Click "App registrations" in the left menu
4. Find your app: **app-app-REDACTED** (App ID: REDACTED-CLIENT-ID)

### Step 2: Expose an API
1. Click on your application name
2. In the left menu, click **"Expose an API"**
3. Click **"+ Add a scope"**

### Step 3: Configure the Scope
Fill in these values:

**Application ID URI**: `api://REDACTED-CLIENT-ID`
(This should auto-populate)

**Scope name**: `access_as_user`

**Who can consent**: `Admins and users`

**Admin consent display name**: `Access COECheck as user`

**Admin consent description**: `Allow the application to access COECheck on behalf of the signed-in user`

**User consent display name**: `Access COECheck as user`

**User consent description**: `Allow the application to access COECheck on behalf of the signed-in user`

**State**: `Enabled`

### Step 4: Save
Click **"Add scope"**

### Step 5: Verify Configuration
After saving, you should see:
- Application ID URI: `api://REDACTED-CLIENT-ID`
- Scope: `api://REDACTED-CLIENT-ID/access_as_user`

## After Completing These Steps
1. Go back to your test page: http://localhost:3004/msal-obo-test.html
2. Try the login flow again
3. The "Login with MSAL" should now work without the AADSTS50011 error

## Alternative: Azure CLI Commands (if preferred)
```bash
# If Azure CLI is working, you can use these commands instead:
az ad app update --id REDACTED-CLIENT-ID --identifier-uris "api://REDACTED-CLIENT-ID"

# Create scope (requires JSON configuration)
# This is easier done through the portal
```

## Expected Result
After configuration, your MSAL.js application will be able to:
1. Authenticate users successfully
2. Request tokens with scope: `api://REDACTED-CLIENT-ID/access_as_user`
3. Pass those tokens to your backend for OBO flow
4. Backend can exchange tokens to call Microsoft Graph APIs
