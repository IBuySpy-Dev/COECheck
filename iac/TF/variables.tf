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
  default     = [
    "0.0.0.0",        # Allow all (for development)
    "REDACTED-IP-1",  # Azure Portal access
    "REDACTED-IP-2",   # Azure Portal access  
    "REDACTED-IP-3",    # Azure Portal access
    "REDACTED-IP-4",   # Azure Portal access
    "REDACTED-IP-5"   # Azure Portal access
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
  default     = "B1"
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
