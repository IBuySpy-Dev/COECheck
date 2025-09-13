# Example Terraform Variables Configuration
# Copy this file to terraform.tfvars and customize values for your environment

# Core Azure Configuration
resource_group_name   = "rg-REDACTED"
location              = "Sweden Central"
subscription_id       = "REDACTED-SUBSCRIPTION-ID"
tenant_id             = "REDACTED-TENANT-ID"

# Application Services
app_insights_name     = "appi-REDACTED"
search_name           = "srch-REDACTED"
storage_account_name  = "st-REDACTED"
cdn_profile_name      = "cdnp-coecheck-86950"
cdn_endpoint_name     = "cdne-coecheck-86950"
app_service_plan_name = "asp-coecheck-86950"
app_service_name      = "app-REDACTED"

# Container Services
acr_name              = "acr-REDACTED"
aca_environment_name  = "acae-coecheck-86950"
aca_app_name          = "aca-REDACTED"

# Data Services
cosmos_db_account_name = "cosmos-REDACTED"
apim_name             = "apim-REDACTED"
managed_storage_account_name = "st-REDACTEDmi"

# GitHub OIDC subjects trusted for federated credentials
# Allows GitHub Actions runs in the specified environment to obtain tokens
github_oidc_subjects = [
  "repo:ivegamsft/COECheck:environment:Production",
  "repo:ivegamsft/COECheck:environment:prod",
  "repo:ivegamsft/COECheck:environment:dev",
  "repo:ivegamsft/COECheck:ref:refs/heads/master",
  "repo:ivegamsft/COECheck:pull_request"
]

# Cosmos DB firewall: use valid IP ranges (removed placeholder)
cosmos_allowed_ip_ranges = [
  "0.0.0.0",           # Allow all (for development) - REMOVE FOR PRODUCTION
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access  
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5"      # Azure Portal access
]

# Storage firewall: use valid IP ranges (removed placeholder)
storage_allowed_ip_ranges = [
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5"      # Azure Portal access
]

# Additional redirect URIs for Azure AD app (updated with actual hostname)
additional_redirect_uris = [
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/.auth/login/aad/callback",
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/"
]