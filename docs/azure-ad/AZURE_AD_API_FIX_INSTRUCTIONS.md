# Azure AD API Exposure Configuration

How to configure Azure AD (Entra ID) application API scopes for the MSAL.js + On-Behalf-Of (OBO) authentication flow used by NextRung.

## When This Is Needed

If you see this error during MSAL login:

> **AADSTS50011**: The resource principal named `api://<YOUR_CLIENT_ID>` was not found in the tenant

This means the Azure AD application needs to expose an API scope for the OBO flow.

## Prerequisites

- Azure Portal access with **Application Administrator** or **Cloud Application Administrator** role
- The AAD Client ID from your Terraform output or `AAD_CLIENT_ID` environment variable

## Configuration Steps

### Step 1: Navigate to App Registration

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Microsoft Entra ID** → **App registrations**
3. Find your NextRung app registration (the `AAD_CLIENT_ID` value)

### Step 2: Expose an API

1. Click on your application
2. In the left menu, click **"Expose an API"**
3. Set the **Application ID URI** to `api://<YOUR_CLIENT_ID>` (should auto-populate)
4. Click **"+ Add a scope"**

### Step 3: Configure the Scope

| Field | Value |
|-------|-------|
| **Scope name** | `access_as_user` |
| **Who can consent** | Admins and users |
| **Admin consent display name** | Access NextRung as user |
| **Admin consent description** | Allow the application to access NextRung on behalf of the signed-in user |
| **User consent display name** | Access NextRung as user |
| **User consent description** | Allow the application to access NextRung on your behalf |
| **State** | Enabled |

Click **"Add scope"** to save.

### Step 4: Verify

After saving, confirm:
- Application ID URI: `api://<YOUR_CLIENT_ID>`
- Scope: `api://<YOUR_CLIENT_ID>/access_as_user`

### Alternative: Azure CLI

```bash
# Replace <YOUR_CLIENT_ID> with your actual AAD application client ID
az ad app update \
  --id <YOUR_CLIENT_ID> \
  --identifier-uris "api://<YOUR_CLIENT_ID>"
```

> **Note**: Scope creation via CLI requires a JSON manifest update. The portal is recommended for this step.

## Verify the Fix

1. Start the app locally: `cd app && node server.js`
2. Navigate to the login page
3. The MSAL login should complete without the AADSTS50011 error

## How It Works

After configuration, the authentication flow is:

1. **Frontend** (MSAL.js) authenticates the user via Azure AD
2. **Frontend** requests a token with scope `api://<YOUR_CLIENT_ID>/access_as_user`
3. **Backend** validates the JWT token against the Azure AD tenant
4. **Backend** (optional) exchanges the token via OBO flow to call Microsoft Graph APIs

## Related Configuration

- **Terraform**: The `security` module in `iac/TF/modules/security/` manages the app registration
- **Environment variables**: `AAD_CLIENT_ID` and `AAD_TENANT_ID` in `app/.env`
- **MSAL config**: `app/client/src/auth/AuthProvider.tsx`
- **JWT validation**: `app/middleware/jwt-auth.js`

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| AADSTS50011 | API scope not configured | Follow steps above |
| AADSTS65001 | User consent not granted | Admin must grant consent in portal |
| AADSTS700016 | App not found in tenant | Verify `AAD_CLIENT_ID` and `AAD_TENANT_ID` |
| AADSTS7000218 | Missing required claim | Check `scopes.js` configuration |

## SPA router + token validation notes (#579)

### BrowserRouter (required with MSAL redirect)

MSAL browser redirect uses `response_mode=fragment` by default. The SPA **must** use
`BrowserRouter` (not `HashRouter`). With `HashRouter`, the auth code in `location.hash`
is treated as a client route, so `handleRedirectPromise()` never completes and the UI
stays on `/login` after a successful Entra sign-in.

Express already serves `client/dist/index.html` for non-API routes (SPA fallback), which
is what `BrowserRouter` needs under AFD / ACA / App Service.

### Access token version (JWT middleware)

Entra app `accessTokenAcceptedVersion` / `requestedAccessTokenVersion` may be `2`.
Access tokens then use:

- `iss`: `https://login.microsoftonline.com/{tenantId}/v2.0`
- `aud`: `api://{clientId}` (or bare `{clientId}` in some registrations)

`app/middleware/jwt-auth.js` accepts **both** v1 (`sts.windows.net`) and v2 issuers and
both audience shapes. Do not pin JWT validation to a single issuer string.

### API client token wiring

`AuthProvider` must call `setTokenGetter(getAccessToken)` so axios attaches the Bearer
access token on protected API calls (`/api/v1/user`, etc.).

