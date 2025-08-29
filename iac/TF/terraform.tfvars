resource_group_name   = "rg-REDACTED"
location              = "Sweden Central"
app_insights_name     = "appi-REDACTED"
search_name           = "srch-coecheck-44729"
storage_account_name  = "st-REDACTED"
cdn_profile_name      = "cdnp-coecheck-86950"
cdn_endpoint_name     = "cdne-coecheck-86950"
app_service_plan_name = "asp-coecheck-86950"
app_service_name      = "app-REDACTED"
subscription_id       = "REDACTED-SUBSCRIPTION-ID"
tenant_id             = "REDACTED-TENANT-ID" # Active tenant from az account show

# GitHub OIDC subjects trusted for federated credentials
# Allows GitHub Actions runs in the specified environment to obtain tokens
github_oidc_subjects = [
  "repo:ivegamsft/COECheck:environment:Production",
  "repo:ivegamsft/COECheck:environment:prod",
  "repo:ivegamsft/COECheck:environment:dev",
  "repo:ivegamsft/COECheck:ref:refs/heads/master",
  "repo:ivegamsft/COECheck:pull_request"
]

# Cosmos DB firewall: include ACA outbound IP to allow container app access
cosmos_allowed_ip_ranges = [
  "0.0.0.0",           # Allow all (for development) - REMOVE FOR PRODUCTION
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access  
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5",     # Azure Portal access
  "4.225.82.212"       # ACA outbound IP (Container Apps environment)
]

# Storage firewall: include ACA outbound IP to allow container app access  
storage_allowed_ip_ranges = [
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5",     # Azure Portal access
  "4.225.82.212"       # ACA outbound IP (Container Apps environment)
]

# Additional redirect URIs for Azure AD app (include ACA hostname)
# Includes both Easy Auth callback and MSAL root URL redirects
additional_redirect_uris = [
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/.auth/login/aad/callback",
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/"
]

# SPA redirect URIs for MSAL.js Single-Page Application configuration
# Required for cross-origin token redemption with MSAL.js
spa_redirect_uris = [
  "https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io/"
]
