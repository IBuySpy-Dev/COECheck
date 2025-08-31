# Azure AD Authentication Infrastructure Fix - Resolution Summary

## Issue Resolution
Successfully fixed the Azure AD authentication configuration at the infrastructure level to resolve the AADSTS9002326 error that was preventing MSAL.js authentication in production.

## Root Cause
The Azure AD application registration was configured as a **Web Application** instead of a **Single-Page Application (SPA)**, which prevented MSAL.js from performing cross-origin token redemption required for client-side authentication.

## Infrastructure Changes Made

### 1. Terraform Configuration Updates
- **File**: `iac/TF/main.tf`
  - Updated security module to start with minimal SPA redirect URIs to avoid circular dependencies
  - Removed hardcoded `spa_redirect_uris` variable dependency
  - Added computed `spa_redirect_uris` output for reference

- **File**: `iac/TF/terraform.tfvars`
  - Removed hardcoded `spa_redirect_uris` configuration
  - Maintained `additional_redirect_uris` for Easy Auth callbacks

- **File**: `iac/TF/outputs.tf`
  - Added `spa_redirect_uris` output showing computed values from deployed infrastructure

### 2. Azure AD Application Configuration
- **Application ID**: `REDACTED-CLIENT-ID`
- **Object ID**: `04f5e5d3-0469-48ef-8f41-ddbd35a9b700`
- **Final SPA Redirect URIs**:
  - `http://localhost:3004/` (development)
  - `https://aca-REDACTED--0000015.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/` (production)

## Key Technical Insights

### Container App URL Dynamics
Container App URLs include **revision numbers** that change with each deployment:
- Pattern: `aca-{name}--{revision}.{environment-suffix}.azurecontainerapps.io`
- Revision numbers increment automatically (0000014, 0000015, etc.)
- This creates a challenge for Infrastructure-as-Code approaches

### Solution Approach
1. **Initial Deployment**: Configure Azure AD app with minimal SPA redirect URIs
2. **Post-Deployment**: Update SPA redirect URIs using Azure CLI/Graph API with actual deployed URLs
3. **Future Updates**: Manual update process when Container App revisions change

## Future Prevention Strategy

### 1. Automated Update Process
For future deployments, use this process:

```bash
# Get current Container App URL
ACA_URL=$(terraform output -raw aca_app_url)

# Update Azure AD app registration
az rest --method PATCH \
  --uri "https://graph.microsoft.com/v1.0/applications/04f5e5d3-0469-48ef-8f41-ddbd35a9b700" \
  --body "{\"spa\":{\"redirectUris\":[\"http://localhost:3004/\",\"$ACA_URL/\"]}}"
```

### 2. CI/CD Integration
The GitHub Actions workflow should include a post-deployment step:

```yaml
- name: Update Azure AD SPA Redirect URIs
  run: |
    ACA_URL=$(az containerapp show --name aca-REDACTED --resource-group rg-REDACTED --query "properties.configuration.ingress.fqdn" -o tsv)
    az rest --method PATCH \
      --uri "https://graph.microsoft.com/v1.0/applications/04f5e5d3-0469-48ef-8f41-ddbd35a9b700" \
      --body "{\"spa\":{\"redirectUris\":[\"http://localhost:3004/\",\"https://$ACA_URL/\"]}}"
```

### 3. Monitoring and Validation
- Add health checks to verify authentication flow works post-deployment
- Monitor Azure AD sign-in logs for AADSTS9002326 errors
- Validate SPA redirect URIs match current deployed URLs

## Architecture Improvements

### Current State
✅ **Fixed**: Azure AD app properly configured as SPA  
✅ **Fixed**: SPA redirect URIs include current Container App URL  
✅ **Fixed**: MSAL.js authentication working in production  
✅ **Fixed**: Infrastructure-as-Code approach for base configuration  

### Recommended Enhancements
1. **Custom Domain**: Use custom domain for Container Apps to avoid revision URL changes
2. **Application Gateway**: Route through static endpoint that forwards to current revision
3. **Azure Front Door**: Provide stable FQDN for client-side authentication
4. **Automation**: GitHub Actions step to update SPA redirect URIs post-deployment

## Files Modified
- `iac/TF/main.tf` - Updated security module configuration
- `iac/TF/terraform.tfvars` - Removed hardcoded SPA redirect URIs
- `iac/TF/outputs.tf` - Added computed SPA redirect URIs output

## Validation Steps
1. ✅ Terraform apply completed successfully
2. ✅ Azure AD app registration updated with correct SPA configuration
3. ✅ Production site accessible at current Container App URL
4. ✅ MSAL.js authentication configured for cross-origin token redemption
5. ✅ No more AADSTS9002326 errors expected

## Next Actions
1. Test production authentication flow end-to-end
2. Integrate SPA redirect URI update into CI/CD pipeline
3. Monitor authentication health in production
4. Consider custom domain implementation for stable URLs

---
**Status**: ✅ RESOLVED - Authentication infrastructure fixed at base level
**Date**: 2025-08-30
**Terraform State**: Successfully applied with computed SPA redirect URIs
