variable "subscription_id" {
  description = "Azure Subscription ID. Local: gitignored terraform.tfvars. CI: TF_VAR_subscription_id ← secrets.AZURE_SUBSCRIPTION_ID (set-github-secrets-from-terraform.ps1). Never generate tfvars in CI."
  type        = string
  sensitive   = true
  validation {
    condition     = length(trimspace(var.subscription_id)) > 0
    error_message = "subscription_id is required via terraform.tfvars (local) or TF_VAR_subscription_id / AZURE_SUBSCRIPTION_ID secret (CI)."
  }
}

variable "tenant_id" {
  description = "Azure Tenant ID. Local: terraform.tfvars. CI: TF_VAR_tenant_id ← secrets.AZURE_TENANT_ID."
  type        = string
  sensitive   = true
  validation {
    condition     = length(trimspace(var.tenant_id)) > 0
    error_message = "tenant_id is required via terraform.tfvars (local) or TF_VAR_tenant_id / AZURE_TENANT_ID secret (CI)."
  }
}

# ---------------------------------------------------------------------------
# CAF naming: only base tokens are required. Resource names are generated in
# naming.tf (local.names). Optional overrides default to null for brownfield
# lock-in via CI TF_VAR_* from terraform outputs — never hardcode env names here.
# ---------------------------------------------------------------------------

variable "resource_group_name" {
  description = "Optional override. Default: CAF rg-{workload}-{env} (naming.tf)"
  type        = string
  default     = null
  nullable    = true
}

variable "location" {
  description = "Azure region for the resources"
  type        = string
  default     = "eastus2"
}

variable "name_instance" {
  description = "Stable uniqueness token for globally unique names (ACR, storage). Null = md5(subscription|workload|env)[:4]. Do not change after first apply."
  type        = string
  default     = null
  nullable    = true
}

variable "network_name_suffix" {
  description = "Optional override for PE/network name suffix. Default: {workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "log_analytics_workspace_name" {
  description = "Optional override. Default: CAF log-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "app_insights_name" {
  description = "Optional override. Default: CAF appi-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "search_name" {
  description = "Optional override. Default: CAF srch-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "storage_account_name" {
  description = "Deprecated unused alias — static origin uses managed_storage_account_name"
  type        = string
  default     = null
  nullable    = true
}

variable "cdn_profile_name" {
  description = "Optional override (unused when deploy_cdn=false). Default: CAF cdnp-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "cdn_endpoint_name" {
  description = "Optional override (unused when deploy_cdn=false). Default: CAF cdne-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "app_service_plan_name" {
  description = "Optional override. Default: CAF asp-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "app_service_name" {
  description = "Optional override. Default: CAF app-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "cosmos_db_account_name" {
  description = "Optional override. Default: CAF cosmos-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "cosmos_db_database_name" {
  description = "Optional override. Default: {workload}"
  type        = string
  default     = null
  nullable    = true
}

variable "apim_name" {
  description = "Optional override (unused when deploy_apim=false). Default: CAF apim-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "apim_publisher_email" {
  description = "Publisher email for the API Management service"
  type        = string
  default     = "admin@nextrung.com"
}

variable "apim_sku_name" {
  description = "SKU name for the API Management service"
  type        = string
  default     = "Developer_1"
}

variable "cosmos_allowed_ip_ranges" {
  description = "List of IP address ranges allowed to access Cosmos DB"
  type        = list(string)
  default = [
    # Add allowed IP ranges in terraform.tfvars
    # Example: "203.0.113.0", "198.51.100.0"
    # Azure Portal IPs are documented at https://learn.microsoft.com/en-us/azure/cosmos-db/how-to-configure-firewall
  ]
}

variable "storage_allowed_ip_ranges" {
  description = "List of IP address ranges allowed to access Storage account (firewall)"
  type        = list(string)
  default = [
    # Add allowed IP ranges in terraform.tfvars
    # Example: "203.0.113.0", "198.51.100.0"
  ]
}

variable "managed_storage_account_name" {
  description = "Optional override. Default: CAF st{workload}{env}{instance} (max 24)"
  type        = string
  default     = null
  nullable    = true
}

variable "cdn_location" {
  description = "Location for CDN resources"
  type        = string
  default     = "westeurope"
}

variable "deploy_cdn" {
  description = "DEPRECATED no-op (ADR-003). Classic CDN removed from platform; use iac/edge Front Door. Keep false."
  type        = bool
  default     = false
}

variable "deploy_apim" {
  description = "Whether to deploy API Management (deploy after core infra is up)"
  type        = bool
  default     = false
}

variable "cosmos_containers" {
  description = "Optional override of app Cosmos container IDs. Null = local.app_cosmos_containers in naming.tf (app schema, not CAF Azure names)."
  type        = list(string)
  default     = null
  nullable    = true
}

variable "app_service_plan_sku" {
  description = "SKU for the App Service Plan"
  type        = string
  default     = "B2"
}

variable "azure_search_sku" {
  description = "SKU for Azure Search service"
  type        = string
  default     = "basic"
}

variable "azure_search_location" {
  description = "Optional override region for Azure AI Search when primary region has capacity constraints"
  type        = string
  default     = null
}

variable "deploy_azure_search" {
  description = "Whether to deploy Azure AI Search (disable when region capacity blocks create)"
  type        = bool
  default     = false
}

# Global tagging variables
variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default = {
    Environment = "Production"
    Application = "NextRung"
    ManagedBy   = "Terraform"
  }
}

variable "environment" {
  description = "CAF environment token (dev, test, stage, prod). Used to generate all resource names."
  type        = string
  default     = "dev"
  validation {
    condition     = contains(["dev", "test", "stage", "prod", "production"], lower(var.environment))
    error_message = "environment must be one of: dev, test, stage, prod."
  }
}

variable "application_name" {
  description = "CAF workload short name (lowercase recommended). Used to generate all resource names."
  type        = string
  default     = "nextrung"
}

# Azure Container Registry (ACR)
variable "acr_name" {
  description = "Optional override. Default: CAF acr{workload}{env}{instance} (globally unique)"
  type        = string
  default     = null
  nullable    = true
}

variable "acr_sku" {
  description = "SKU for the Azure Container Registry"
  type        = string
  default     = "Standard"
}

variable "acr_admin_enabled" {
  description = "ACR admin user. Must remain false (#446 / AUDIT-004) — AcrPush (OIDC deploy SP) and AcrPull (app MI) only."
  type        = bool
  default     = false
  validation {
    condition     = var.acr_admin_enabled == false
    error_message = "acr_admin_enabled must be false. Use OIDC AcrPush + managed identity AcrPull (BaseCoat RBAC-only, #446)."
  }
}

variable "assign_acr_pull_to_webapp" {
  description = "Assign AcrPull role to the App's managed identity (for future container usage)"
  type        = bool
  default     = true
}

# GitHub OIDC Federated Identity for CI/CD
variable "enable_github_oidc" {
  description = "Enable dedicated per-lane GitHub Actions OIDC deploy identity (gha-{workload}-{env}) with FICs + RG-scoped RBAC (#445)"
  type        = bool
  default     = true
}

variable "github_repository" {
  description = "GitHub owner/repo used to build default OIDC subjects (repo:ORG/REPO:...)"
  type        = string
  default     = "IBuySpy-Dev/COECheck"
}

variable "github_oidc_issuer" {
  description = "OIDC issuer for GitHub Actions. GitHub Enterprise Cloud orgs often use https://token.actions.githubusercontent.com/<enterprise-slug> — match the issuer in workflow OIDC token claims. Override via terraform.tfvars or TF_VAR_github_oidc_issuer from GH secrets."
  type        = string
  default     = "https://token.actions.githubusercontent.com/ibuyspy"
}

variable "github_oidc_audiences" {
  description = "Audiences for federated credential"
  type        = list(string)
  default     = ["api://AzureADTokenExchange"]
}

variable "github_oidc_subjects" {
  description = "OIDC subjects on this lane deploy app. Empty = lane-scoped defaults for github_repository (environment:{env}, master, pull_request). Do not attach all lanes to one app (#445)."
  type        = list(string)
  default     = []
}

variable "github_oidc_subscription_contributor" {
  description = "Legacy: grant subscription Contributor to the deploy SP. Default false — RG Owner only (#445)."
  type        = bool
  default     = false
}

variable "github_oidc_directory_role" {
  description = "Entra directory role for the deploy SP: none | application_developer (default) | application_administrator (break-glass)."
  type        = string
  default     = "application_developer"
  validation {
    condition     = contains(["none", "application_developer", "application_administrator"], var.github_oidc_directory_role)
    error_message = "github_oidc_directory_role must be one of: none, application_developer, application_administrator."
  }
}
variable "load_test_name" {
  description = "Name of the Azure Load Testing resource"
  type        = string
  default     = null
}

# Azure Container Apps (ACA)
variable "aca_environment_name" {
  description = "Optional override. Default: CAF acae-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "aca_app_name" {
  description = "Optional override. Default: CAF aca-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "aca_image_repository" {
  description = "Name of the container repository inside ACR (e.g., nextrung)"
  type        = string
  default     = "nextrung"
}

variable "aca_image_tag" {
  description = "Container image tag. Prefer full git SHA (repo policy is SHA-only; avoid latest)."
  type        = string
  # Existing E0-pushed SHA in ACR; release workflows should override with the deploy commit SHA.
  default = "7b61d9c49adc9584dcbbc20929af723370374a32"
}

variable "aca_target_port" {
  description = "Container port exposed by the app"
  type        = number
  default     = 3001
}

variable "aca_cpu" {
  description = "CPU cores for ACA container"
  type        = number
  default     = 0.5
}

variable "aca_memory" {
  description = "Memory for ACA container (Gi)"
  type        = string
  default     = "1.0Gi"
}

variable "aca_min_replicas" {
  description = "ACA min replicas. Use >=1 for warm-path FD /health p95 (#607). 0 enables scale-to-zero (cold starts)."
  type        = number
  default     = 1

  validation {
    condition     = var.aca_min_replicas >= 0 && var.aca_min_replicas <= 30
    error_message = "aca_min_replicas must be between 0 and 30."
  }
}

variable "aca_max_replicas" {
  description = "ACA max replicas under HTTP scale rules (#607)."
  type        = number
  default     = 10

  validation {
    condition     = var.aca_max_replicas >= 1 && var.aca_max_replicas <= 30
    error_message = "aca_max_replicas must be between 1 and 30."
  }

  validation {
    condition     = var.aca_max_replicas >= var.aca_min_replicas
    error_message = "aca_max_replicas must be >= aca_min_replicas."
  }
}

# Optional list of additional redirect URIs to register on the Azure AD app (e.g., ACA hostnames)
variable "additional_redirect_uris" {
  description = "Additional redirect URIs for the Azure AD application"
  type        = list(string)
  default     = []
}

# SPA redirect URIs for MSAL.js Single-Page Application configuration
variable "spa_redirect_uris" {
  description = "SPA redirect URIs for MSAL.js (localhost dev ports, production URLs)"
  type        = list(string)
  default = [
    "http://localhost:3001/",
    "http://localhost:3004/",
    "http://localhost:5173/"
  ]
}

# Entra group → application role assignments (#604)
variable "create_app_role_assignments" {
  description = "When true (default), Terraform assigns the managed admin Entra group to Assessment.Admin and the user group to Assessment.Reader on the enterprise application."
  type        = bool
  default     = true
}

# -------------------------
# Private Link + Service Connector (#552 / ADR-003)
# -------------------------

variable "enable_private_networking" {
  description = "Create platform VNet, PE subnet, ACA infra subnet, Private DNS, and Private Endpoints (Cosmos, Storage blob/web, optional ACR). Default true per private-origin target. First enable may recreate ACA environment."
  type        = bool
  default     = true
}

variable "enable_service_connector" {
  description = "Create Azure Service Connector (ServiceLinker) from ACA to Cosmos + Storage using user-assigned MI. Auth/env only — PE is owned by enable_private_networking (no double PE)."
  type        = bool
  default     = true
}

variable "vnet_name" {
  description = "Optional override. Default: CAF vnet-{workload}-{env}"
  type        = string
  default     = null
  nullable    = true
}

variable "vnet_address_space" {
  type    = list(string)
  default = ["10.20.0.0/16"]
}

variable "pe_subnet_prefix" {
  description = "Private endpoint subnet CIDR"
  type        = string
  default     = "10.20.1.0/24"
}

variable "aca_subnet_prefix" {
  description = "ACA environment infrastructure subnet CIDR (/23 minimum for Consumption)"
  type        = string
  default     = "10.20.2.0/23"
}

# Note: Azure AI Foundry variables have been moved to iac/TF-ai/ (separate deployment)

# ---------------------------------------------------------------------------
# Production login failure monitoring (#316) — App Insights alerts + synthetic
# ---------------------------------------------------------------------------

variable "enable_login_failure_alerts" {
  description = "Provision App Insights metric alerts and action group for login/auth failures"
  type        = bool
  default     = true
}

variable "alert_email_receivers" {
  description = "Ops email receivers for login/auth action group (do not commit production addresses if sensitive)"
  type        = list(string)
  default     = []
}

variable "availability_test_url" {
  description = "Public Front Door homepage URL for 5-minute synthetic test. Empty skips the web test."
  type        = string
  default     = ""
}

variable "availability_geo_locations" {
  description = "Geo location IDs for Application Insights standard web tests"
  type        = list(string)
  default = [
    "us-va-ash-azr",
    "us-fl-mia-edge",
    "emea-nl-ams-azr",
  ]
}

variable "failed_request_threshold_5m" {
  description = "Failed request count threshold over 5 minutes"
  type        = number
  default     = 10
}

variable "exception_threshold_5m" {
  description = "Exception count threshold over 5 minutes"
  type        = number
  default     = 5
}

variable "http_401_threshold_5m" {
  description = "HTTP 401 count threshold over 5 minutes"
  type        = number
  default     = 20
}

variable "http_403_threshold_5m" {
  description = "HTTP 403 count threshold over 5 minutes"
  type        = number
  default     = 20
}

variable "availability_percentage_threshold" {
  description = "Availability percentage floor for synthetic alert"
  type        = number
  default     = 90
}
