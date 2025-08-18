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
  "repo:ivegamsft/COECheck:ref:refs/heads/master",
  "repo:ivegamsft/COECheck:pull_request"
]
