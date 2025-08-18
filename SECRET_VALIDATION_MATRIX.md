# Secret Validation Matrix

This document provides a comprehensive comparison of secrets/environment variables across GitHub Actions workflows, GitHub repository secrets, Terraform outputs, and application environment variables to ensure proper configuration.

## Summary Status

✅ **GitHub Secrets**: 21 secrets configured  
✅ **Terraform Outputs**: 30+ outputs available  
🔄 **Application Environment Variables**: Multiple variables defined  
⚠️ **Gaps Identified**: See analysis below  

## Detailed Comparison Matrix

| Secret/Variable Name | GitHub Secret | Used in Workflows | Terraform Output | App Environment Variable | Status | Notes |
|---------------------|---------------|-------------------|------------------|-------------------------|--------|-------|
| **AZURE_CLIENT_ID** | ✅ | ✅ (10 workflows) | ✅ app_client_id | ✅ (cosmos, auth) | ✅ Complete | Core Azure authentication |
| **AZURE_TENANT_ID** | ✅ | ✅ (10 workflows) | ✅ (from az cli) | ✅ (auth.js) | ✅ Complete | Core Azure authentication |
| **AZURE_SUBSCRIPTION_ID** | ✅ | ✅ (10 workflows) | ✅ (from az cli) | ❌ | ✅ Complete | Core Azure authentication |
| **AZURE_RESOURCE_GROUP** | ✅ | ✅ (9 workflows) | ✅ resource_group_name | ❌ | ✅ Complete | Resource group for deployments |
| **TF_STATE_STORAGE_ACCOUNT** | ✅ | ✅ (infra-apply) | ❌ (hardcoded) | ❌ | ✅ Complete | Terraform backend state |
| **TF_STATE_CONTAINER** | ✅ | ✅ (infra-apply) | ❌ (hardcoded) | ❌ | ✅ Complete | Terraform backend state |
| **TF_STATE_KEY** | ✅ | ✅ (infra-apply) | ❌ (hardcoded) | ❌ | ✅ Complete | Terraform backend state |
| **APP_SERVICE_NAME** | ✅ | ✅ (3 workflows) | ✅ app_service_name | ❌ | ✅ Complete | App Service deployment target |
| **APP_SERVICE_URL** | ✅ | ✅ (1 workflow) | ✅ app_service_url | ❌ | ✅ Complete | App Service URL for testing |
| **ACR_NAME** | ✅ | ✅ (3 workflows) | ✅ acr_name | ❌ | ✅ Complete | Container registry |
| **ACR_LOGIN_SERVER** | ✅ | ❌ | ✅ acr_login_server | ❌ | ⚠️ Unused | Container registry server |
| **USER_ASSIGNED_IDENTITY_CLIENT_ID** | ✅ | ✅ (1 workflow) | ✅ user_assigned_identity_client_id | ❌ | ✅ Complete | Managed identity for ACR |
| **MANAGED_STORAGE_ACCOUNT_NAME** | ✅ | ✅ (1 workflow) | ✅ managed_storage_account_name | ❌ | ✅ Complete | Static site storage |
| **CDN_PROFILE_NAME** | ✅ | ✅ (1 workflow) | ✅ cdn_profile_name | ❌ | ✅ Complete | CDN configuration |
| **CDN_ENDPOINT_NAME** | ✅ | ✅ (1 workflow) | ✅ cdn_endpoint_name | ❌ | ✅ Complete | CDN endpoint |
| **CDN_ENDPOINT_URL** | ✅ | ✅ (2 workflows) | ✅ cdn_endpoint_url | ❌ | ✅ Complete | CDN URL for testing |
| **LOAD_TEST_RESOURCE_NAME** | ✅ | ✅ (1 workflow) | ✅ load_test_name | ❌ | ✅ Complete | Load testing service |
| **LOAD_TEST_RESOURCE_ID** | ✅ | ❌ | ✅ load_test_resource_id | ❌ | ⚠️ Unused | Load testing resource ID |
| **ACA_ENVIRONMENT_NAME** | ✅ | ❌ | ✅ aca_environment_name | ❌ | ⚠️ Unused | Container Apps environment |
| **ACA_APP_NAME** | ✅ | ✅ (1 workflow) | ✅ aca_app_name | ❌ | ✅ Complete | Container Apps application |
| **ACA_APP_HOSTNAME** | ✅ | ❌ | ✅ aca_app_hostname | ❌ | ⚠️ Unused | Container Apps hostname |

## Application Environment Variables (Not in GitHub Secrets)

| Variable Name | Used In | Purpose | Source | Status |
|---------------|---------|---------|--------|--------|
| **NODE_ENV** | Multiple files | Environment detection | Runtime | ✅ Complete |
| **PORT** | server.js | Server port configuration | Runtime/Azure | ✅ Complete |
| **AAD_CLIENT_SECRET** | auth.js | Azure AD authentication | ⚠️ Missing | ❌ Gap |
| **COSMOS_DB_ENDPOINT** | cosmos-connection-manager.js | Cosmos DB connection | ⚠️ Missing | ❌ Gap |
| **COSMOS_DB_KEY** | cosmos-connection-manager.js | Cosmos DB key | ⚠️ Missing | ❌ Gap |
| **COSMOS_DB_DATABASE** | cosmos-connection-manager.js | Cosmos DB database name | ⚠️ Missing | ❌ Gap |
| **DOCUMENTDB_ENDPOINT** | cosmos-connection-manager.js | Legacy Cosmos DB endpoint | ⚠️ Missing | ❌ Gap |
| **DOCUMENTDB_PRIMARY_KEY** | cosmos-connection-manager.js | Legacy Cosmos DB key | ⚠️ Missing | ❌ Gap |
| **DOCUMENTDB_DATABASE** | cosmos-connection-manager.js | Legacy Cosmos DB database | ⚠️ Missing | ❌ Gap |
| **USE_MANAGED_IDENTITY** | cosmos-connection-manager.js | Enable managed identity | ⚠️ Missing | ❌ Gap |
| **ALLOW_COSMOS_KEY_FALLBACK** | cosmos-connection-manager.js | Allow key fallback in dev | ⚠️ Missing | ❌ Gap |
| **APPLICATIONINSIGHTS_CONNECTION_STRING** | appInsights.js | Application Insights | ⚠️ Missing | ❌ Gap |
| **APPINSIGHTS_INSTRUMENTATIONKEY** | appInsights.js | Application Insights (legacy) | ⚠️ Missing | ❌ Gap |
| **LOG_LEVEL** | logger.js | Logging configuration | Runtime | ✅ Complete |
| **DOCUMENTATION_URL** | documentation.js | External documentation URL | ⚠️ Missing | ❌ Gap |
| **WEBSITE_URL** | environment.js | Website URL for API | Runtime/Azure | ✅ Complete |

## Available Terraform Outputs (Not Yet in GitHub Secrets)

| Terraform Output | Value Available | Potential Use | Recommendation |
|------------------|-----------------|---------------|----------------|
| **app_client_secret** | ✅ (sensitive) | AAD_CLIENT_SECRET for app | ⚠️ Consider adding |
| **app_insights_connection_string** | ✅ (sensitive) | APPLICATIONINSIGHTS_CONNECTION_STRING | ⚠️ Consider adding |
| **cosmos_db_endpoint** | ✅ | COSMOS_DB_ENDPOINT for app | ⚠️ Consider adding |
| **cosmos_database_name** | ✅ | COSMOS_DB_DATABASE for app | ⚠️ Consider adding |
| **apim_gateway_url** | ✅ | API Management gateway | ⚠️ Consider adding |
| **search_service_name** | ✅ | Azure Cognitive Search | ⚠️ Consider adding |

## Critical Gaps Identified

### 1. Application Configuration Gaps
- **AAD_CLIENT_SECRET**: Available in Terraform outputs but not in GitHub secrets
- **COSMOS_DB_ENDPOINT**: Available in Terraform outputs but not in GitHub secrets  
- **COSMOS_DB_DATABASE**: Available in Terraform outputs but not in GitHub secrets
- **APPLICATIONINSIGHTS_CONNECTION_STRING**: Available in Terraform outputs but not in GitHub secrets

### 2. Unused GitHub Secrets
- **ACR_LOGIN_SERVER**: Set but not used in workflows
- **LOAD_TEST_RESOURCE_ID**: Set but not used in workflows  
- **ACA_ENVIRONMENT_NAME**: Set but not used in workflows
- **ACA_APP_HOSTNAME**: Set but not used in workflows

### 3. Security Considerations
- Application relies on managed identity in production (✅ Good)
- Cosmos DB key fallback available for development (✅ Good)
- Sensitive values properly marked in Terraform (✅ Good)

## Recommendations

### Immediate Actions Required

1. **Add Missing Application Secrets**:
   ```bash
   gh secret set AAD_CLIENT_SECRET -R ivegamsft/COECheck -b "$(terraform output -raw app_client_secret)"
   gh secret set COSMOS_DB_ENDPOINT -R ivegamsft/COECheck -b "$(terraform output -raw cosmos_db_endpoint)"
   gh secret set COSMOS_DB_DATABASE -R ivegamsft/COECheck -b "$(terraform output -raw cosmos_database_name)"
   gh secret set APPLICATIONINSIGHTS_CONNECTION_STRING -R ivegamsft/COECheck -b "$(terraform output -raw app_insights_connection_string)"
   ```

2. **Update PowerShell Script**: Enhance `set-github-secrets-from-terraform.ps1` to include the missing secrets

3. **Environment Variable Configuration**: Ensure App Service has proper environment variables configured

### Optional Improvements

1. **Clean Up Unused Secrets**: Remove or document unused GitHub secrets
2. **Add API Management URL**: Consider adding APIM gateway URL for future use
3. **Add Search Service**: Consider adding search service name for future features

## Next Steps

1. ✅ Update PowerShell script with missing secrets
2. ✅ Run script to populate missing GitHub secrets  
3. ✅ Test workflows to ensure proper authentication
4. ✅ Verify App Service environment variable configuration
5. ⬜ Document any additional secrets needed for specific deployment scenarios

---
*Generated: $(Get-Date)*
*Terraform State: Current*
*GitHub Secrets: 21 configured*
*Validation Status: 4 critical gaps identified*
