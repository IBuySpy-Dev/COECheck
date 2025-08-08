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

variable "client_secret_display_name" {
  description = "Display name for the client secret"
  type        = string
  default     = "coecheck-app-secret"
}

variable "client_secret_end_date" {
  description = "End date for the client secret"
  type        = string
  default     = "2099-01-01T00:00:00Z"
}

variable "tags" {
  description = "A map of tags to assign to security resources"
  type        = map(string)
  default     = {}
}

# Note: cosmos_db_id variable removed as role assignments are now handled in cosmos_db module
