# GitHub Secrets Configuration Guide
**Date:** 2025-08-17  
**Repository:** ivegamsft/COECheck  

## 🔐 Required GitHub Secrets

Based on the current Terraform deployment, the following secrets need to be configured in the GitHub repository:

### 🌐 Core Azure Authentication
```
AZURE_SUBSCRIPTION_ID=REDACTED-SUBSCRIPTION-ID
AZURE_TENANT_ID=REDACTED-TENANT-ID
AZURE_CLIENT_ID=REDACTED-CLIENT-ID
```

### 🏗️ Infrastructure & Resource Group
```
AZURE_RESOURCE_GROUP=rg-REDACTED
```

### 📦 Terraform State Management
```
TF_STATE_STORAGE_ACCOUNT=strgcoecheck86950state01
TF_STATE_CONTAINER=tfstate
TF_STATE_KEY=coecheck/terraform.tfstate
```

### 🚀 Deployment Targets
```
# App Service
APP_SERVICE_NAME=app-REDACTED

# Container Registry
ACR_LOGIN_SERVER=acr-REDACTED.azurecr.io
ACR_NAME=acr-REDACTED

# Container Apps
ACA_APP_NAME=aca-REDACTED
ACA_ENVIRONMENT_NAME=acae-coecheck-86950
```

### 📊 Monitoring & Testing
```
# Application Insights
APP_INSIGHTS_CONNECTION_STRING=InstrumentationKey=7d029760-c01d-4054-af54-163341f084c4;IngestionEndpoint=https://swedencentral-0.in.applicationinsights.azure.com/;LiveEndpoint=https://swedencentral.livediagnostics.monitor.azure.com/;ApplicationId=6e583abf-2dc6-4856-9a7d-5e77bd0ff81a

# Load Testing
LOAD_TEST_RESOURCE_ID=/subscriptions/REDACTED-SUBSCRIPTION-ID/resourceGroups/rg-REDACTED/providers/Microsoft.LoadTestService/loadTests/alt-COECheck-Production
```

## 🔧 How to Update GitHub Secrets

### Method 1: GitHub CLI (Recommended)
```bash
# Authenticate with GitHub
gh auth login

# Set core Azure secrets
gh secret set AZURE_SUBSCRIPTION_ID --body "REDACTED-SUBSCRIPTION-ID"
gh secret set AZURE_TENANT_ID --body "REDACTED-TENANT-ID"
gh secret set AZURE_CLIENT_ID --body "REDACTED-CLIENT-ID"

# Set resource group
gh secret set AZURE_RESOURCE_GROUP --body "rg-REDACTED"

# Set Terraform state secrets
gh secret set TF_STATE_STORAGE_ACCOUNT --body "strgcoecheck86950state01"
gh secret set TF_STATE_CONTAINER --body "tfstate"
gh secret set TF_STATE_KEY --body "coecheck/terraform.tfstate"

# Set deployment targets
gh secret set APP_SERVICE_NAME --body "app-REDACTED"
gh secret set ACR_LOGIN_SERVER --body "acr-REDACTED.azurecr.io"
gh secret set ACR_NAME --body "acr-REDACTED"
gh secret set ACA_APP_NAME --body "aca-REDACTED"
gh secret set ACA_ENVIRONMENT_NAME --body "acae-coecheck-86950"

# Set monitoring (Application Insights - multiline)
gh secret set APP_INSIGHTS_CONNECTION_STRING --body "InstrumentationKey=7d029760-c01d-4054-af54-163341f084c4;IngestionEndpoint=https://swedencentral-0.in.applicationinsights.azure.com/;LiveEndpoint=https://swedencentral.livediagnostics.monitor.azure.com/;ApplicationId=6e583abf-2dc6-4856-9a7d-5e77bd0ff81a"

# Set load testing
gh secret set LOAD_TEST_RESOURCE_ID --body "/subscriptions/REDACTED-SUBSCRIPTION-ID/resourceGroups/rg-REDACTED/providers/Microsoft.LoadTestService/loadTests/alt-COECheck-Production"
```

### Method 2: GitHub Web Interface
1. Go to: https://github.com/ivegamsft/COECheck/settings/secrets/actions
2. Click "New repository secret" for each secret
3. Copy the exact values from above

## 🎯 GitHub Environments

Ensure the following environments are configured:
- **Production**: https://github.com/ivegamsft/COECheck/settings/environments
  - Required reviewers (optional)
  - Deployment protection rules (optional)

## 🔄 OIDC Configuration Status

✅ **Federated Identity Credential**: Already configured
- **Subject**: `repo:ivegamsft/COECheck:environment:Production`
- **Credential ID**: `876ad3ba-22a5-4036-a929-0b8dfd635427`

## 🧪 Workflow Testing Priority

Test workflows in this order:

1. **01-ci.yml** - Unit tests (no secrets required)
2. **10-infra-plan.yml** - Terraform plan (requires Azure OIDC secrets)
3. **20-build-zip.yml** - Build artifacts
4. **30-build-container.yml** - Container build (requires ACR secrets)
5. **11-infra-apply.yml** - Infrastructure deployment (requires all Terraform secrets)

## ⚠️ Security Notes

- All secrets use GitHub OIDC authentication (no service principal keys)
- Managed identity authentication in Azure (no connection strings for data access)
- Terraform state uses Azure AD authentication (no storage keys)
- Container registry uses RBAC access (no admin credentials)

## 🚀 Next Steps

1. Update GitHub secrets using the commands above
2. Commit any pending changes to the repository
3. Test workflows starting with CI pipeline
4. Verify OIDC authentication works correctly
5. Test infrastructure deployment workflows
6. Test application deployment workflows

---
**Generated from**: Terraform outputs on 2025-08-17
