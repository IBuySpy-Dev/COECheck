variable "subscription_id" {
  description = "Azure Subscription ID"
  type        = string
}

variable "tenant_id" {
  description = "Azure Tenant ID"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
  default     = "rg-REDACTED"
}

variable "location" {
  description = "Azure region for the resources"
  type        = string
  default     = "Sweden Central"
}

variable "app_insights_name" {
  description = "Name of the Azure Application Insights"
  type        = string
  default     = "appi-REDACTED"
}

variable "search_name" {
  description = "Name of the Azure Search Service"
  type        = string
  default     = "srch-coecheck-44729"
}

variable "storage_account_name" {
  description = "Name of the Azure Storage Account"
  type        = string
  default     = "st-REDACTED"
}

variable "cdn_profile_name" {
  description = "Name of the Azure CDN Profile"
  type        = string
  default     = "cdnp-coecheck-86950"
}

variable "cdn_endpoint_name" {
  description = "Name of the Azure CDN Endpoint"
  type        = string
  default     = "cdne-coecheck-86950"
}

variable "app_service_plan_name" {
  description = "Name of the Azure App Service Plan"
  type        = string
  default     = "asp-coecheck-86950"
}

variable "app_service_name" {
  description = "Name of the Azure App Service"
  type        = string
  default     = "app-REDACTED"
}

variable "cosmos_db_account_name" {
  description = "Name of the Azure Cosmos DB Account"
  type        = string
  default     = "cosmos-REDACTED"
}

variable "cosmos_db_database_name" {
  description = "Name of the Azure Cosmos DB Database"
  type        = string
  default     = "coecheck"
}

variable "apim_name" {
  description = "Name of the Azure API Management service"
  type        = string
  default     = "apim-REDACTED"
}

variable "apim_publisher_email" {
  description = "Publisher email for the API Management service"
  type        = string
  default     = "admin@coecheck.com"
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
    "0.0.0.0",       # Allow all (for development)
    "REDACTED-IP-1", # Azure Portal access
    "REDACTED-IP-2",  # Azure Portal access  
    "REDACTED-IP-3",   # Azure Portal access
    "REDACTED-IP-4",  # Azure Portal access
    "REDACTED-IP-5"  # Azure Portal access
  ]
}

variable "storage_allowed_ip_ranges" {
  description = "List of IP address ranges allowed to access Storage account (firewall)"
  type        = list(string)
  default = [
    "0.0.0.0",       # Allow all (for development)
    "REDACTED-IP-1", # Azure Portal access
    "REDACTED-IP-2",  # Azure Portal access
    "REDACTED-IP-3",   # Azure Portal access
    "REDACTED-IP-4",  # Azure Portal access
    "REDACTED-IP-5"  # Azure Portal access
  ]
}

variable "managed_storage_account_name" {
  description = "Name of the managed storage account"
  type        = string
  default     = "st-REDACTEDmi"
}

variable "cdn_location" {
  description = "Location for CDN resources"
  type        = string
  default     = "westeurope"
}

variable "cosmos_containers" {
  description = "List of Cosmos DB containers to create"
  type        = list(string)
  default     = ["Assessments", "Groups", "Schema"]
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

# Global tagging variables
variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
  default = {
    Environment = "Production"
    Application = "COECheck"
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
  default     = "COECheck"
}

# Azure Container Registry (ACR)
variable "acr_name" {
  description = "Name of the Azure Container Registry"
  type        = string
  default     = "acr-REDACTED"
}

variable "acr_sku" {
  description = "SKU for the Azure Container Registry"
  type        = string
  default     = "Standard"
}

variable "acr_admin_enabled" {
  description = "Enable admin user for Azure Container Registry (needed for some deployment tools)"
  type        = bool
  default     = true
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
  description = "OIDC issuer for GitHub Actions"
  type        = string
  default     = "https://token.actions.githubusercontent.com"
}

variable "github_oidc_audiences" {
  description = "Audiences for federated credential"
  type        = list(string)
  default     = ["api://AzureADTokenExchange"]
}

variable "github_oidc_subjects" {
  description = "List of GitHub OIDC subjects to trust (e.g., repo:ORG/REPO:ref:refs/heads/main)"
  type        = list(string)
  default     = []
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
  default     = "acae-coecheck-86950"
}

variable "aca_app_name" {
  description = "Name of the Azure Container App"
  type        = string
  default     = "aca-REDACTED"
}

variable "aca_image_repository" {
  description = "Name of the container repository inside ACR (e.g., coecheck)"
  type        = string
  default     = "coecheck"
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
  description = "Single-Page Application redirect URIs for MSAL.js cross-origin token redemption"
  type        = list(string)
  default     = []
}
