# Diagnostic Report: App Service HTTP 503 Error (Issue #251)

## Root Cause Identified ✅

**App Service is not receiving required environment variables.**

### Why HTTP 503 Occurs

The app startup checks fail because critical environment variables are missing:

1. **AAD_CLIENT_ID** — Used to validate JWT tokens (lines 74-80 in server.js)
   - If missing: health endpoint returns 503
   - Message: "Missing AAD configuration"

2. **AAD_TENANT_ID** — Required for Azure AD authority
   - If missing: JWT validation fails
   - Result: All authenticated requests return 401/403

3. **COSMOS_DB_ENDPOINT** — Database connection URI
   - If missing: database client initialization fails
   - Result: health endpoint returns 503 (database unavailable)

4. **APPINSIGHTS_INSTRUMENTATIONKEY** — Telemetry setup
   - If missing: instrumentation not initialized
   - Non-critical but logged as error

### Problem Timeline

1. **Local dev** (F:\Git\COECheck\app): Uses .env or .env.local
   - ✅ Works fine (env vars loaded from files)

2. **GitHub Actions CI**: Uses workflow secrets
   - ✅ Works fine (secrets injected via GitHub Actions)

3. **App Service (Azure)**: Should use App Service → Configuration → Application settings
   - ❌ **MISSING** — No environment variables configured!
   - Result: App tries to load .env.production which is:
     - Gitignored (not deployed with app)
     - Contains hardcoded values (security issue)
   - Fallback fails, env vars remain unset, app returns 503

### Solution

#### Step 1: Get Terraform Outputs (Terraform state must be accessible)

\\\powershell
cd iac/TF
terraform output -json | ConvertFrom-Json | Select-Object 
  cosmos_db_endpoint, 
  app_insights_instrumentation_key, 
  aad_client_id, 
  aad_tenant_id
\\\

Expected output:
\\\
cosmos_db_endpoint                    : https://cosmos-coecheck-xxxxx.documents.azure.com:443/
app_insights_instrumentation_key      : xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
aad_client_id                         : xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
aad_tenant_id                         : 72f988bf-86f1-41af-91ab-2d7cd011db47
\\\

#### Step 2: Configure App Service Environment Variables

**Option A: Azure Portal (Manual)**

1. Navigate to: https://portal.azure.com
2. Search for: "app-nextrung-dev" (your App Service)
3. Left sidebar → Configuration
4. Tab: "Application settings"
5. Click: "+ New application setting"
6. Add each setting below:

| Name | Value | Source |
|------|-------|--------|
| NODE_ENV | production | literal |
| PORT | 8080 | literal |
| COSMOS_DB_ENDPOINT | (from terraform output) | Terraform |
| COSMOS_DB_DATABASE | coecheck | literal |
| USE_MANAGED_IDENTITY | true | literal |
| AAD_CLIENT_ID | (from terraform output) | Terraform |
| AAD_TENANT_ID | (from terraform output) | Terraform |
| TENANT_ID | (from terraform output) | Terraform |
| APPINSIGHTS_INSTRUMENTATIONKEY | (from terraform output) | Terraform |
| DOCUMENTATION_URL | https://raw.githubusercontent.com/IBuySpy-Dev/COECheck/master/README.md | literal |

7. Click: "Save" at the top
8. Wait for app restart (~30 seconds)

**Option B: Azure CLI (Automated)**

\\\powershell
./scripts/configure-app-service-env.ps1 
  -ResourceGroup rg-nextrung-dev 
  -AppServiceName app-nextrung-dev
\\\

**Option C: Terraform (Infrastructure as Code)**

Add to iac/TF/modules/app_service/main.tf:

\\\hcl
resource "azurerm_app_service_slot_virtual_network_swift_connection" "example" {
  # ... existing config ...

  app_settings = {
    NODE_ENV                            = "production"
    PORT                                = "8080"
    COSMOS_DB_ENDPOINT                  = var.cosmos_db_endpoint
    COSMOS_DB_DATABASE                  = "coecheck"
    USE_MANAGED_IDENTITY                = "true"
    AAD_CLIENT_ID                       = var.aad_client_id
    AAD_TENANT_ID                       = var.aad_tenant_id
    TENANT_ID                           = var.aad_tenant_id
    APPINSIGHTS_INSTRUMENTATIONKEY      = var.app_insights_instrumentation_key
    DOCUMENTATION_URL                   = "https://raw.githubusercontent.com/IBuySpy-Dev/COECheck/master/README.md"
  }
}
\\\

Then: \	erraform apply\

#### Step 3: Verify Configuration

After setting variables, test:

\\\powershell
# Test health endpoint
curl https://app-nextrung-dev.azurewebsites.net/health

# Expected response:
{
  "status": "OK",
  "timestamp": "2026-05-01T...",
  "environment": "production",
  "checks": {
    "auth": { "status": "OK" },
    "database": { "status": "OK" },
    "dependencies": { "status": "OK" }
  }
}
\\\

---

## Security Note

The file \.env.production\ should NOT be committed to git. It already exists in \.gitignore\ but contains hardcoded values for reference only. 

For security:
- ✅ Use Managed Identity for Cosmos DB access (no keys in env vars)
- ✅ Use Azure Managed Identity or Key Vault for secrets
- ✅ Never commit production env files to git

---

## Testing

### Local Development (Works)
\\\powershell
cd app
\="development"
\="3001"
npm ci
node server.js
# GET http://localhost:3001/health → 200 OK
\\\

### App Service (Broken Until Fixed)
Currently returns:
\\\
HTTP 503 Application Error
\\\

After Step 2 (setting env vars), should return:
\\\
HTTP 200 OK
{ "status": "OK", ... }
\\\

---

## Related Issues

- #230: Deploy to App Service
- #251: App Service startup timeout (this issue)
- #252: CI workflow failing (fixed in previous sprint)
