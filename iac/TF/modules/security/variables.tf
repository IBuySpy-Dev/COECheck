variable "resource_group_name" {
  description = "Name of the resource group"
  type        = string
}

variable "location" {
  description = "Azure region for resources"
  type        = string
}

variable "app_name" {
  description = "Name of the application"
  type        = string
}

variable "storage_account_id" {
  description = "ID of the storage account"
  type        = string
}

variable "search_service_id" {
  description = "ID of the Azure Search service"
  type        = string
}

# Note: cosmos_db_id variable removed as role assignments are now handled in cosmos_db module
