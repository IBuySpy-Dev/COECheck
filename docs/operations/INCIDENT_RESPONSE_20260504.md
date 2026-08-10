# Production Outage - Incident Response
**Date:** 2026-05-04 13:30 UTC  
**Status:** ACTIVE  
**Severity:** CRITICAL

---

## Situation Report

### Affected Services
- âŒ **App Service**: `<app-service-host>` â†’ HTTP 503 Application Error
- âŒ **Container App**: `aca-nextrung-dev.*.azurecontainerapps.io` â†’ Unresponsive
- âŒ **Overall**: Site down for all users

### Last Known Working State
- Commit: `bc0f126` (May 3)
- Change: "fix: Fix fallback download condition to only run on actual failure"

### Breaking Change (Current)
- Commit: `96e96ab` (May 4, 06:53 UTC)
- Change: `fix(#309): Fix Cosmos DB AAD authentication in production`
- Files Modified:
  - `.github/workflows/21a-deploy-appservice-zip.yml` (added COSMOS_DB_KEY deployment)
  - `app/config/cosmos-connection-manager.js` (changed auth strategy)

---

## Root Cause Analysis

### What Changed
1. **Old behavior**: Used `AzureCliCredential` for development, managed identity for production
2. **New behavior**: Uses `DefaultAzureCredential` for all environments
3. **Fallback**: Only falls back to key-based auth if `this.masterKey` is set
4. **Issue**: Connection fails if:
   - AAD/Managed Identity is not properly configured
   - `COSMOS_DB_KEY` environment variable is not set on App Service
   - Deployment did not successfully push these settings

### Failure Chain
```
App starts
  â†“
Tries DefaultAzureCredential (AAD)
  â†“
AAD fails (no managed identity OR misconfigured)
  â†“
Checks if COSMOS_DB_KEY exists
  â†“
If key not set â†’ throws error
  â†“
App crashes on startup
  â†“
HTTP 503 to users
```

---

## Recovery Options

### â­ OPTION 1: Quick Rollback (RECOMMENDED - Fastest)
**Time to Recovery:** ~5-10 minutes  
**Risk:** Low

```powershell
cd F:\Git\COECheck

# Revert the breaking commit
git revert 96e96ab -m "Rollback: Fix Cosmos DB auth - caused production outage"

# Push to master (this triggers CI)
git push origin master

# Manually deploy using workflow
gh workflow run 20-build-zip.yml -f environment=dev
gh workflow run 21a-deploy-appservice-zip.yml -f environment=dev -f webapp_name=app-nextrung-dev

# Verify health
gh workflow run 36-health-check.yml -f environment=dev -f deployment_url=https://<app-service-host>/
```

**After Rollback:**
- [ ] Health check passes
- [ ] Services responding (200 OK)
- [ ] Critical endpoints working
- [ ] File issue #310 for follow-up

---

### ðŸ”§ OPTION 2: Fix Configuration (Surgical - Better long-term)
**Time to Recovery:** ~10-15 minutes  
**Risk:** Medium (requires Azure CLI access)

**Prerequisites:** Azure CLI access to the subscription

```powershell
# 1. Check current App Service settings
az webapp config appsettings list -g rg-nextrung-dev -n app-nextrung-dev \
  --query "[?name=='COSMOS_DB_KEY' || name=='COSMOS_DB_ENDPOINT'].{name: name, value: substring(value,0,20)}" \
  -o table

# 2. Get Cosmos DB credentials (if available)
# From Terraform or Key Vault or infrastructure docs
$cosmosKey = "<paste-cosmos-db-primary-key>"
$cosmosEndpoint = "https://<cosmos-account>.documents.azure.com/

# 3. Update App Service settings
az webapp config appsettings set -g rg-nextrung-dev -n app-nextrung-dev \
  --settings \
    NODE_ENV=production \
    COSMOS_DB_ENDPOINT=$cosmosEndpoint \
    COSMOS_DB_KEY=$cosmosKey \
    ALLOW_COSMOS_KEY_FALLBACK=true \
    USE_MANAGED_IDENTITY=false

# 4. Restart App Service
az webapp restart -g rg-nextrung-dev -n app-nextrung-dev

# 5. Wait 30 seconds and check health
Start-Sleep -Seconds 30
curl -s -w "Status: %{http_code}\n" https://<app-service-host>/ | head -20

# 6. If still failing, try Option 1 (rollback)
```

---

### ðŸ“‹ OPTION 3: Code Fix (Long-term - Requires testing)
**Time to Recovery:** ~20-30 minutes  
**Risk:** Higher (requires code change + redeployment)

**Changes to make in `app/config/cosmos-connection-manager.js`:**

```javascript
// Add this after line 40 (in createClient method):
if (!this.useManagedIdentity && !this.masterKey && process.env.NODE_ENV === 'production') {
    logger.warn('Production requires either managed identity OR Cosmos DB key');
}

// Improve error handling around line 75-84:
} catch (error) {
    logger.error('AAD authentication failed', { 
        error: error.message, 
        strategy: 'managed identity',
        hasKey: !!this.masterKey,
        azureClientId: this.azureClientId,
        nodeEnv: process.env.NODE_ENV
    });
    
    if (this.masterKey) {
        logger.warn('Falling back to key-based authentication');
        return this.createKeyBasedClient();
    } else {
        throw new Error(
            `Cannot connect to Cosmos DB: ` +
            `AAD failed (${error.message}) and ` +
            `COSMOS_DB_KEY is not set. ` +
            `Set COSMOS_DB_KEY or ensure managed identity is configured.`
        );
    }
}
```

Then:
```powershell
git add app/config/cosmos-connection-manager.js
git commit -m "fix: Better Cosmos DB connection error diagnostics #310"
git push origin master
# Manually trigger deployment workflow
```

---

## Immediate Actions (Next 5 Minutes)

### Check Container App Logs
```powershell
# Get latest logs from Container App
az containerapp logs show -n aca-nextrung-dev -g rg-nextrung-dev --tail 50

# Check Container App status
az containerapp show -n aca-nextrung-dev -g rg-nextrung-dev \
  --query "{ name: name, state: properties.provisioningState, revision: properties.latestRevisionName }"
```

### Check App Service Logs
```powershell
# Streaming logs from App Service
az webapp log tail -n app-nextrung-dev -g rg-nextrung-dev --timeout 30

# Or download recent logs
az webapp log download -n app-nextrung-dev -g rg-nextrung-dev -d ./appservice-logs
```

### Check Application Insights
Access: https://portal.azure.com  
â†’ Resource Group: `rg-nextrung-dev`  
â†’ Application Insights: `appi-nextrung-dev`  
â†’ Failures / Exceptions / Performance

Look for:
- Cosmos DB connection errors
- Managed Identity failures
- Authentication errors

---

## Decision Tree

```
Is the site down?
â”œâ”€ YES: HTTP 503 on App Service
â”‚  â”œâ”€ Check COSMOS_DB_KEY set on App Service
â”‚  â”‚  â”œâ”€ NO: Set it (Option 2) â†’ Restart â†’ Check health
â”‚  â”‚  â”œâ”€ YES: Still failing â†’ Continue below
â”‚  â”‚  â””â”€ Else: Rollback (Option 1) â† FASTEST
â”‚  â”‚
â”‚  â”œâ”€ Check logs for AAD/Managed Identity errors
â”‚  â”œâ”€ If errors mention "DefaultAzureCredential failed"
â”‚  â”‚  â†’ Either fix config or rollback
â”‚  â”‚
â”‚  â””â”€ If no clear auth errors
â”‚     â†’ Investigate database connectivity
â”‚
â””â”€ YES: Container App unreachable
   â”œâ”€ Check Container App revision and logs
   â”œâ”€ If latest revision unhealthy
   â”‚  â†’ Rollback to previous revision
   â””â”€ If all revisions down
      â†’ Restart Container App or rollback commit
```

---

## Validation Checklist

- [ ] Health check passes: `GET /` returns 200
- [ ] Environment API works: `GET /api/environment` returns config
- [ ] Assessment types available: `GET /api/assessment-types/available` returns 200
- [ ] No infinite redirects detected
- [ ] Response time < 5 seconds
- [ ] Authentication flow starts (MSAL visible)
- [ ] Application Insights shows 0 errors for last 5 minutes

---

## Post-Incident Actions

1. **File follow-up issues:**
   - [ ] #310: Cosmos DB AAD auth - better diagnostics needed
   - [ ] #311: Deployment validation - ensure secrets are set before starting app
   - [ ] #312: Pre-deployment health check in CI pipeline

2. **Review:**
   - [ ] Why was deployment workflow not triggered? (Manual vs Auto)
   - [ ] Were app settings actually pushed during last manual deployment?
   - [ ] Why was this not caught in pre-production?

3. **Improve:**
   - [ ] Add deployment validation step to check all required environment variables
   - [ ] Add pre-flight check that Cosmos DB is reachable before app starts
   - [ ] Improve logging to catch these failures earlier

---

## Resources

- **App Service:** rg-nextrung-dev / app-nextrung-dev
- **Container App:** rg-nextrung-dev / aca-nextrung-dev
- **Cosmos DB:** rg-nextrung-dev / cosmos-nextrung-dev
- **Application Insights:** rg-nextrung-dev / appi-nextrung-dev
- **Breaking Commit:** 96e96ab (May 4, 06:53 UTC)
- **Previous Good Commit:** bc0f126 (May 3)

---

**Status:** RESPONDING  
**Last Updated:** 2026-05-04 13:30 UTC  
**On-Call:** [Your name]
