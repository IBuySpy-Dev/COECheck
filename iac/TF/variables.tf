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
}

variable "location" {
  description = "Azure region for the resources"
  type        = string
  default     = "Sweden Central"
}

variable "app_insights_name" {
  description = "Name of the Azure Application Insights"
  type        = string
}

variable "search_name" {
  description = "Name of the Azure Search Service"
  type        = string
}

variable "storage_account_name" {
  description = "Name of the Azure Storage Account"
  type        = string
}

variable "cdn_profile_name" {
  description = "Name of the Azure CDN Profile"
  type        = string
}

variable "cdn_endpoint_name" {
  description = "Name of the Azure CDN Endpoint"
  type        = string
}

variable "app_service_plan_name" {
  description = "Name of the Azure App Service Plan"
  type        = string
}

variable "app_service_name" {
  description = "Name of the Azure App Service"
  type        = string
}

variable "cosmos_db_account_name" {
  description = "Name of the Azure Cosmos DB Account"
  type        = string
}

variable "cosmos_db_database_name" {
  description = "Name of the Azure Cosmos DB Database"
  type        = string
  default     = "nextrung"
}

variable "apim_name" {
  description = "Name of the Azure API Management service"
  type        = string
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
}

variable "cdn_location" {
  description = "Location for CDN resources"
  type        = string
  default     = "westeurope"
}

variable "deploy_cdn" {
  description = "Whether to deploy Azure CDN resources (deprecated after Oct 2025)"
  type        = bool
  default     = false
}

variable "deploy_apim" {
  description = "Whether to deploy API Management (deploy after core infra is up)"
  type        = bool
  default     = false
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

variable "azure_search_location" {
  description = "Optional override region for Azure AI Search when primary region has capacity constraints"
  type        = string
  default     = null
}

variable "deploy_azure_search" {
  description = "Whether to deploy Azure AI Search (disable when region capacity blocks create)"
  type        = bool
  default     = true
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
  description = "Name of the Azure Container Registry"
  type        = string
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
  description = "OIDC issuer for GitHub Actions. GitHub Enterprise Cloud orgs often use https://token.actions.githubusercontent.com/<enterprise-slug> — match the issuer in workflow OIDC token claims."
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
}

variable "aca_app_name" {
  description = "Name of the Azure Container App"
  type        = string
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
  default     = "7b61d9c49adc9584dcbbc20929af723370374a32"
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

# Note: Azure AI Foundry variables have been moved to iac/TF-ai/ (separate deployment)
