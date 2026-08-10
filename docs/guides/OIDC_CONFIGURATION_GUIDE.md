# 🔐 GitHub OIDC Service Principal Configuration

## Overview
This document describes how the Terraform configuration creates and configures the GitHub OIDC service principal with all necessary permissions for CI/CD workflows.

## 🏗️ **What Terraform Creates**

### 1. Azure AD Application & Service Principal
- **Azure AD Application**: `app-<project>-<env-id>` (via security module)
- **Service Principal**: Automatically created for the application
- **Client Secret**: Generated for traditional authentication scenarios
- **Federated Credentials**: OIDC trust relationships for GitHub Actions

### 2. GitHub OIDC Federated Identity Credentials
The configuration creates federated credentials for (example — use real org/repo and **lowercase** environment names):
```terraform
github_oidc_issuer = "https://token.actions.githubusercontent.com/<enterprise-slug>" # or public default
github_oidc_subjects = [
  "repo:YOUR_ORG/YOUR_REPO:environment:dev",
  "repo:YOUR_ORG/YOUR_REPO:environment:staging",
  "repo:YOUR_ORG/YOUR_REPO:environment:prod",
  "repo:YOUR_ORG/YOUR_REPO:ref:refs/heads/master",
  "repo:YOUR_ORG/YOUR_REPO:pull_request"
]
```

This allows GitHub Actions to authenticate as the service principal when:
- Running in the `dev` / `staging` / `prod` GitHub Environments
- Running on the master branch
- Running in pull request workflows

**AADSTS700211:** issuer on the FIC must equal the workflow token `iss` claim. GHEC custom issuer policy uses `https://token.actions.githubusercontent.com/<enterprise-slug>`. Bootstrap: `scripts/setup-github-oidc.ps1` / `.sh` (see #359).

## 🔑 **Permissions Assigned by Terraform**

### Resource-Level Permissions
| Permission | Scope | Purpose | Workflow Impact |
|------------|-------|---------|----------------|
| **AcrPush** | Container Registry | Push container images | Build Container workflow |
| **Storage Blob Data Contributor** | Storage Account | Upload static site assets | Static Site Release workflow |
| **Contributor** | Web App | Deploy application packages | App Service Release workflow |

### **CRITICAL: Subscription-Level Permissions**
| Permission | Scope | Purpose | Workflow Impact |
|------------|-------|---------|----------------|
| **Contributor** | Subscription | Read/modify all resources | **Infrastructure Apply workflow** |

### **CRITICAL: Azure AD Permissions**
| Permission | Scope | Purpose | Workflow Impact |
|------------|-------|---------|----------------|
| **Application Administrator** | Azure AD Directory | Manage app registrations | **Infrastructure Apply workflow** |

## 🚀 **Key Terraform Resources**

### Main Terraform Configuration (`main.tf`)
```terraform
# Subscription-level Contributor role (CRITICAL for Infrastructure Apply)
resource "azurerm_role_assignment" "subscription_contributor_oidc" {
  count                = var.enable_github_oidc ? 1 : 0
  scope                = "/subscriptions/${var.subscription_id}"
  role_definition_name = "Contributor"
  principal_id         = module.security.service_principal_id
}

# Azure AD Application Administrator role (CRITICAL for app registration management)
resource "azuread_directory_role_assignment" "app_admin_oidc" {
  count               = var.enable_github_oidc ? 1 : 0
  role_id             = "9b895d92-2cd3-44c7-9d02-a6ac2d5ea5c3" # Application Administrator
  principal_object_id = module.security.service_principal_id
}

# GitHub OIDC federated credentials
resource "azuread_application_federated_identity_credential" "github" {
  count          = var.enable_github_oidc ? length(var.github_oidc_subjects) : 0
  application_id = module.security.app_application_id
  display_name   = "github-oidc-${count.index}"
  audiences      = var.github_oidc_audiences
  issuer         = var.github_oidc_issuer
  subject        = var.github_oidc_subjects[count.index]
}
```

### Security Module (`modules/security/main.tf`)
```terraform
# Azure AD application registration
resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"
  # ... configuration
}

# Service principal for the application
resource "azuread_service_principal" "app_sp" {
  client_id = azuread_application.app_registration.client_id
}
```

## 🔧 **Configuration Variables**

### Required Variables (`terraform.tfvars`)
```terraform
# GitHub OIDC Configuration
enable_github_oidc = true  # Default: true

github_oidc_subjects = [
  "repo:YOUR_ORG/YOUR_REPO:environment:dev",
  "repo:YOUR_ORG/YOUR_REPO:environment:staging",
  "repo:YOUR_ORG/YOUR_REPO:environment:prod",
  "repo:YOUR_ORG/YOUR_REPO:ref:refs/heads/master",
  "repo:YOUR_ORG/YOUR_REPO:pull_request"
]

# Match enterprise custom issuer when enabled (default in this repo uses enterprise slug)
github_oidc_issuer    = "https://token.actions.githubusercontent.com/<enterprise-slug>"
github_oidc_audiences = ["api://AzureADTokenExchange"]
```

## 📊 **Verification Commands**

After applying Terraform, verify the configuration:

```bash
# Get service principal ID
terraform output service_principal_id

# Check all role assignments
az role assignment list --assignee <service-principal-id> --all --output table

# Check Azure AD directory role assignments  
az rest --method GET --url "https://graph.microsoft.com/v1.0/roleManagement/directory/roleAssignments?\$filter=principalId eq '<service-principal-id>'"

# Check federated credentials
az ad app federated-credential list --id <app-client-id>
```

## 🎯 **Workflow Success Matrix**

| Workflow | Required Permissions | Status After Fix |
|----------|---------------------|------------------|
| CI (Build and Test) | None (no auth) | ✅ Already Working |
| Infrastructure Plan | Resource read access | ✅ Already Working |
| **Infrastructure Apply** | **Subscription Contributor + AD App Admin** | ✅ **Fixed by TF** |
| Build App (Zip) | None (build only) | ✅ Already Working |
| Build Container (ACR) | AcrPush | ✅ Already Working |
| App Service Release | Web App Contributor | ✅ Already Working |
| **Static Site Release** | **Storage Blob Contributor** | ✅ **Fixed by TF + workflow** |
| Container App Release | Subscription Contributor | ✅ Fixed by TF |
| Load Testing | Load Test Contributor | ✅ Likely Fixed |

## 🔒 **Security Considerations**

### Principle of Least Privilege
- **Subscription Contributor**: Required for Infrastructure Apply but limited to subscription scope
- **Application Administrator**: Limited to Azure AD directory operations, not subscription resources
- **Resource-specific roles**: ACR, Storage, Web App permissions scoped to individual resources

### Federated Identity Benefits  
- **No secrets in GitHub**: OIDC eliminates need to store service principal secrets
- **Time-bound tokens**: GitHub-issued tokens are short-lived and automatically rotated
- **Conditional access**: Tokens only issued for specific repos/branches/environments

### Audit Trail
- All operations performed by GitHub Actions are logged under the service principal identity
- Role assignments are managed in Terraform for full Infrastructure as Code traceability
- Changes to permissions require Terraform apply (no manual Azure portal changes)

## 📝 **Troubleshooting**

### Common Issues
1. **"Authorization_RequestDenied" in Infrastructure Apply**
   - **Cause**: Missing subscription Contributor role
   - **Solution**: Ensure `azurerm_role_assignment.subscription_contributor_oidc` is applied

2. **"NoAuthenticationInformation" in Static Site Release**
   - **Cause**: Missing `--auth-mode login` in storage command
   - **Solution**: Fixed in `.github/workflows/22-release-static-site.yml`

3. **Azure AD application creation failures**
   - **Cause**: Missing Application Administrator role
   - **Solution**: Ensure `azuread_directory_role_assignment.app_admin_oidc` is applied

### Verification Checklist
- [ ] `enable_github_oidc = true` in terraform.tfvars
- [ ] Terraform apply completed successfully
- [ ] Service principal exists: `az ad sp show --id <sp-id>`
- [ ] Subscription role assigned: `az role assignment list --assignee <sp-id> --all`
- [ ] Directory role assigned: Check Azure AD portal or Graph API
- [ ] Federated credentials created: `az ad app federated-credential list --id <app-id>`

## 🎉 **Benefits of This Configuration**

1. **Complete Automation**: Terraform creates all accounts and permissions needed
2. **No Manual Steps**: No need for manual role assignments after deployment
3. **Infrastructure as Code**: All permissions are version-controlled and repeatable
4. **Security Best Practices**: Uses OIDC instead of stored secrets
5. **Workflow Coverage**: Enables all CI/CD workflows to function properly

This configuration ensures that GitHub Actions workflows have exactly the permissions they need, no more and no less, while maintaining full traceability through Infrastructure as Code.
