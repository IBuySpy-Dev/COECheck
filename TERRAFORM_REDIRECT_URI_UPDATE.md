# Terraform Configuration Update: Azure AD Redirect URIs

## Summary
Updated Terraform configuration to include the correct redirect URIs for both Azure Container Apps (ACA) and traditional App Service deployments, supporting both Easy Auth and MSAL authentication flows.

## Changes Made

### 1. Updated `terraform.tfvars`
**File**: `iac/TF/terraform.tfvars`

**Before**:
```terraform
additional_redirect_uris = [
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/.auth/login/aad/callback"
]
```

**After**:
```terraform
# Additional redirect URIs for Azure AD app (include ACA hostname)
# Includes both Easy Auth callback and MSAL root URL redirects
additional_redirect_uris = [
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/.auth/login/aad/callback",
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/",
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io"
]
```

### 2. Added ACA URL Output
**File**: `iac/TF/outputs.tf`

Added a convenient output for the full HTTPS URL:
```terraform
output "aca_app_url" {
  description = "Full HTTPS URL of the Azure Container App"
  value       = try("https://${azurerm_container_app.coecheck_aca.latest_revision_fqdn}", null)
}
```

## Architecture Overview

### Azure AD Application Registration
The Terraform configuration creates an Azure AD app registration with the following redirect URIs:

1. **App Service Easy Auth**: `https://app-REDACTED.azurewebsites.net/.auth/login/aad/callback`
2. **ACA Easy Auth**: `https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/.auth/login/aad/callback`
3. **MSAL Root URL**: `https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/`

> **Note**: Azure AD requires redirect URIs without path segments to have a trailing slash. The URI without trailing slash (`https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io`) was automatically removed during Terraform validation.

### Authentication Flow Support
- **Easy Auth**: Used for server-side authentication and authorization
- **MSAL**: Used for client-side JavaScript authentication (supports SPA authentication patterns)

## Terraform Module Structure

### Security Module
**Location**: `iac/TF/modules/security/main.tf`

The security module handles Azure AD app registration with configurable redirect URIs:
```terraform
resource "azuread_application" "app_registration" {
  display_name = "app-${var.app_name}"

  web {
    redirect_uris = concat([
      "https://${var.app_name}.azurewebsites.net/.auth/login/aad/callback"
    ], var.additional_redirect_uris)
    implicit_grant {
      access_token_issuance_enabled = true
      id_token_issuance_enabled     = true
    }
  }
}
```

### Variable Configuration
**Location**: `iac/TF/variables.tf`

```terraform
variable "additional_redirect_uris" {
  description = "Additional redirect URIs for the Azure AD application"
  type        = list(string)
  default     = []
}
```

## Environment Variables
The Container App is configured with the necessary Azure AD environment variables:

```terraform
env {
  name  = "AAD_CLIENT_ID"
  value = module.security.app_client_id
}
env {
  name  = "AAD_TENANT_ID"
  value = var.tenant_id
}
```

## Deployment Process

### To Apply Changes
1. Navigate to the Terraform directory:
   ```bash
   cd iac/TF
   ```

2. Initialize Terraform (if needed):
   ```bash
   terraform init -reconfigure -backend-config=backend.hcl
   ```

3. Plan the changes:
   ```bash
   terraform plan -out=tfplan
   ```

4. Apply the changes:
   ```bash
   terraform apply tfplan
   ```

### Verification
After applying, verify the redirect URIs are correctly configured:
```bash
az ad app show --id $(terraform output -raw app_client_id) --query "web.redirectUris" -o table
```

## Benefits
1. **Dual Authentication Support**: Supports both Easy Auth (server-side) and MSAL (client-side) authentication patterns
2. **Flexible Deployment**: Works with both App Service and Container Apps
3. **Infrastructure as Code**: All redirect URIs are managed through Terraform
4. **Environment Consistency**: Ensures consistent configuration across deployments

## Next Steps
- When deploying to new environments, update the `additional_redirect_uris` variable in the corresponding terraform.tfvars file
- For different Container Apps hostnames, adjust the URLs accordingly
- Consider parameterizing the hostname if supporting multiple deployment environments
