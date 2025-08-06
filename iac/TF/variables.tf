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
