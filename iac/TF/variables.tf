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

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
  default     = "rg-nextrung-dev"
}

variable "location" {
  description = "Azure region for the resources"
  type        = string
  default     = "eastus2"
}

variable "app_insights_name" {
  description = "Name of the Azure Application Insights"
  type        = string
  default     = "appi-nextrung-dev"
}

variable "search_name" {
  description = "Name of the Azure Search Service (unused when deploy_azure_search=false)"
  type        = string
  default     = "srch-nextrung-dev"
}

variable "storage_account_name" {
  description = "Name of the Azure Storage Account"
  type        = string
  default     = "stnextrungdev"
}

variable "cdn_profile_name" {
  description = "Name of the Azure CDN Profile (unused when deploy_cdn=false)"
  type        = string
  default     = "cdnp-nextrung-dev"
}

variable "cdn_endpoint_name" {
  description = "Name of the Azure CDN Endpoint (unused when deploy_cdn=false)"
  type        = string
  default     = "cdne-nextrung-dev"
}

variable "app_service_plan_name" {
  description = "Name of the Azure App Service Plan"
  type        = string
  default     = "asp-nextrung-dev"
}

variable "app_service_name" {
  description = "Name of the Azure App Service"
  type        = string
  default     = "app-nextrung-dev"
}

variable "cosmos_db_account_name" {
  description = "Name of the Azure Cosmos DB Account"
  type        = string
  default     = "cosmos-nextrung-dev"
}

variable "cosmos_db_database_name" {
  description = "Name of the Azure Cosmos DB Database"
  type        = string
  default     = "nextrung"
}

variable "apim_name" {
  description = "Name of the Azure API Management service (unused when deploy_apim=false)"
  type        = string
  default     = "apim-nextrung-dev"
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
  description = "Name of the managed storage account"
  type        = string
  default     = "stnextrungdevmi"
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
  description = "List of Cosmos DB containers to create (must match app colls/* / cosmosManager names)"
  type        = list(string)
  # count-indexed resources: NEVER reorder existing names — only append.
  # Live indices 0-2 are Assessments, Groups, Schema (#579 apply blocked on replace).
  # Keep in sync with app data plane (Users, Activity, Teams, AssessmentTypes, etc.).
  default = [
    "Assessments",
    "Groups",
    "Schema",
    "AssessmentTypes",
    "AssessmentGroups",
    "Users",
    "Activity",
    "Teams",
    "SystemConfig",
  ]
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
  description = "Environment name (e.g., dev, test, prod)"
  type        = string
  default     = "Production"
}

variable "application_name" {
  description = "Name of the application"
  type        = string
  default     = "NextRung"
}

# Azure Container Registry (ACR)
variable "acr_name" {
  description = "Name of the Azure Container Registry (globally unique; override in tfvars/GH secrets after first apply)"
  type        = string
  default     = "acrnextrungdev8897"
}

variable "acr_sku" {
  description = "SKU for the Azure Container Registry"
  type        = string
  default     = "Standard"
}

variable "acr_admin_enabled" {
  description = "Enable ACR admin user. Must stay false — AcrPush (OIDC SP) and AcrPull (app MI) only (BaseCoat RBAC-only)."
  type        = bool
  default     = false
}

variable "assign_acr_pull_to_webapp" {
  description = "Assign AcrPull role to the App's managed identity (for future container usage)"
  type        = bool
  default     = true
}

# GitHub OIDC Federated Identity for CI/CD
variable "enable_github_oidc" {
  description = "Enable GitHub OIDC federated credentials on the Azure AD application"
  type        = bool
  default     = true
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
  description = "List of GitHub OIDC subjects to trust (e.g., repo:ORG/REPO:ref:refs/heads/main)"
  type        = list(string)
  default = [
    "repo:IBuySpy-Dev/COECheck:environment:prod",
    "repo:IBuySpy-Dev/COECheck:environment:dev",
    "repo:IBuySpy-Dev/COECheck:ref:refs/heads/master",
    "repo:IBuySpy-Dev/COECheck:pull_request"
  ]
}

# Azure Load Testing
variable "load_test_name" {
  description = "Name of the Azure Load Testing resource"
  type        = string
  default     = null
}

# Azure Container Apps (ACA)
variable "aca_environment_name" {
  description = "Name of the Azure Container Apps Environment"
  type        = string
  default     = "acae-nextrung-dev"
}

variable "aca_app_name" {
  description = "Name of the Azure Container App"
  type        = string
  default     = "aca-nextrung-dev"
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
  description = "Platform VNet name when enable_private_networking=true"
  type        = string
  default     = "vnet-nextrung-dev"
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
