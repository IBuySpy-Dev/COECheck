# COECheck Terraform Variables - LOCAL EXAMPLE
# WARNING: Do not commit real environment values to source control.
# Copy terraform.tfvars.example and create a local terraform.tfvars that is gitignored.

resource_group_name   = "rg-coecheck-YOUR_ENV_ID"
location              = "Sweden Central"
app_insights_name     = "appi-coecheck-YOUR_ENV_ID"
search_name           = "srch-coecheck-YOUR_ENV_ID"
storage_account_name  = "stcoecheckYOURENVID"
cdn_profile_name      = "cdnp-coecheck-YOUR_ENV_ID"
cdn_endpoint_name     = "cdne-coecheck-YOUR_ENV_ID"
app_service_plan_name = "asp-coecheck-YOUR_ENV_ID"
app_service_name      = "app-coecheck-YOUR_ENV_ID"
subscription_id       = "00000000-0000-0000-0000-000000000000"
tenant_id             = "00000000-0000-0000-0000-000000000000"

# GitHub OIDC subjects trusted for federated credentials
# Allows GitHub Actions runs in the specified environment to obtain tokens
github_oidc_subjects = [
  "repo:YOUR_ORG/YOUR_REPO:environment:Production",
  "repo:YOUR_ORG/YOUR_REPO:environment:prod",
  "repo:YOUR_ORG/YOUR_REPO:environment:dev",
  "repo:YOUR_ORG/YOUR_REPO:ref:refs/heads/master",
  "repo:YOUR_ORG/YOUR_REPO:pull_request"
]

# Cosmos DB firewall: include ACA outbound IP to allow container app access
cosmos_allowed_ip_ranges = [
  "0.0.0.0",           # Allow all (for development) - REMOVE FOR PRODUCTION
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access  
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5",     # Azure Portal access
  "YOUR_ACA_OUTBOUND_IP" # ACA outbound IP (Container Apps environment)
]

# Storage firewall: include ACA outbound IP to allow container app access  
storage_allowed_ip_ranges = [
  "REDACTED-IP-1",     # Azure Portal access
  "REDACTED-IP-2",      # Azure Portal access
  "REDACTED-IP-3",       # Azure Portal access
  "REDACTED-IP-4",      # Azure Portal access
  "REDACTED-IP-5",     # Azure Portal access
  "YOUR_ACA_OUTBOUND_IP" # ACA outbound IP (Container Apps environment)
]

# Additional redirect URIs for Azure AD app (include ACA hostname)
# Includes both Easy Auth callback and MSAL root URL redirects
additional_redirect_uris = [
  "https://aca-coecheck-YOUR_ENV_ID.YOUR_ACA_DOMAIN.azurecontainerapps.io/.auth/login/aad/callback",
  "https://aca-coecheck-YOUR_ENV_ID.YOUR_ACA_DOMAIN.azurecontainerapps.io/"
]
