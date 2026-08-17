# GitHub Secrets Configuration Guide
**Project:** NextRung  
**Date:** 2025-08-17  
**Repository:** IBuySpy-Dev/COECheck  

## 🔐 Required GitHub Secrets

Based on the current Terraform deployment, the following secrets need to be configured in the GitHub repository:

### 🌐 Core Azure Authentication
```
AZURE_SUBSCRIPTION_ID=<your-subscription-id>
AZURE_TENANT_ID=<your-tenant-id>
AZURE_CLIENT_ID=<your-app-client-id>
```

### 🏗️ Infrastructure & Resource Group
```
AZURE_RESOURCE_GROUP=<your-resource-group>
```

### 📦 Terraform State Management
```
TF_STATE_STORAGE_ACCOUNT=<your-state-storage-account>
TF_STATE_CONTAINER=tfstate
TF_STATE_KEY=coecheck/terraform.tfstate
```

### 🚀 Deployment Targets
```
# App Service
APP_SERVICE_NAME=<your-app-service-name>

# Container Registry
ACR_LOGIN_SERVER=<your-acr>.azurecr.io
ACR_NAME=<your-acr>

# Container Apps
ACA_APP_NAME=<your-aca-app>
ACA_ENVIRONMENT_NAME=<your-aca-env>
```

### 📊 Monitoring & Testing
```
# Application Insights
APP_INSIGHTS_CONNECTION_STRING=<your-appinsights-connection-string>

# Load Testing
LOAD_TEST_RESOURCE_ID=/subscriptions/<sub-id>/resourceGroups/<rg>/providers/Microsoft.LoadTestService/loadTests/<name>
```

## 🔧 How to Update GitHub Secrets

### Method 1: GitHub CLI (Recommended)
```bash
# Authenticate with GitHub
gh auth login

# Set core Azure secrets
gh secret set AZURE_SUBSCRIPTION_ID --body "<your-subscription-id>"
gh secret set AZURE_TENANT_ID --body "<your-tenant-id>"
gh secret set AZURE_CLIENT_ID --body "<your-app-client-id>"

# Set resource group
gh secret set AZURE_RESOURCE_GROUP --body "<your-resource-group>"

# Set Terraform state secrets
gh secret set TF_STATE_STORAGE_ACCOUNT --body "<your-state-storage-account>"
gh secret set TF_STATE_CONTAINER --body "tfstate"
gh secret set TF_STATE_KEY --body "coecheck/terraform.tfstate"

# Set deployment targets
gh secret set APP_SERVICE_NAME --body "<your-app-service-name>"
gh secret set ACR_LOGIN_SERVER --body "<your-acr>.azurecr.io"
gh secret set ACR_NAME --body "<your-acr>"
gh secret set ACA_APP_NAME --body "<your-aca-app>"
gh secret set ACA_ENVIRONMENT_NAME --body "<your-aca-env>"

# Set monitoring (Application Insights - multiline)
gh secret set APP_INSIGHTS_CONNECTION_STRING --body "<your-appinsights-connection-string>"

# Set load testing
gh secret set LOAD_TEST_RESOURCE_ID --body "/subscriptions/<sub-id>/resourceGroups/<rg>/providers/Microsoft.LoadTestService/loadTests/<name>"
```

### Method 2: GitHub Web Interface
1. Go to: https://github.com/IBuySpy-Dev/COECheck/settings/secrets/actions
2. Click "New repository secret" for each secret
3. Copy the exact values from above

## 🎯 GitHub Environments

Ensure the following environments are configured:
- **Production**: https://github.com/IBuySpy-Dev/COECheck/settings/environments
  - Required reviewers (optional)
  - Deployment protection rules (optional)

## 🔄 OIDC Configuration Status

✅ **Federated Identity Credentials**: configured on the MSAL app registration.

Four credentials exist because GitHub emits a different `subject` claim per trigger
type. Each is a trust rule, not a secret — possession of a subject string proves
nothing; Azure validates GitHub's token signature.

| Name | Subject | Covers |
|---|---|---|
| `github-oidc-0` | `repo:IBuySpy-Dev/COECheck:environment:prod` | Jobs in the `prod` GitHub Environment |
| `github-oidc-1` | `repo:IBuySpy-Dev/COECheck:environment:dev` | Jobs in the `dev` GitHub Environment |
| `github-oidc-2` | `repo:IBuySpy-Dev/COECheck:ref:refs/heads/master` | Any job on `master` |
| `github-oidc-3` | `repo:IBuySpy-Dev/COECheck:pull_request` | Any job on a pull request (the plan lane) |

Environment names are **lowercase** and must match the GitHub Environment exactly.
A casing mismatch produces `AADSTS70025` at login.

Verify the live set with:

```bash
az ad app federated-credential list --id <app-object-id> \
  --query "[].{name:name, subject:subject}" -o table
```

> **⚠️ These four are live in Azure but NOT in Terraform state (#771).** They were
> destroyed by an address-reuse trap and restored out-of-band from Entra audit logs.
> Do not enable `enable_github_oidc` without first reading the warning in
> `iac/TF/github_oidc.tf` — doing so creates a *second* identity while
> `AZURE_CLIENT_ID` still points at this app.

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
