variable "cosmos_db_account_name" {
  description = "Name of the Cosmos DB account"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the resource group"
  type        = string
}

variable "location" {
  description = "Azure region for Cosmos DB"
  type        = string
}

variable "database_name" {
  description = "Name of the Cosmos DB database"
  type        = string
  default     = "coecheck"
}

variable "containers" {
  description = "List of container names to create"
  type        = list(string)
  default     = ["Assessments", "Groups", "Schema"]
}

variable "app_managed_identity_principal_id" {
  description = "Principal ID of the app's managed identity"
  type        = string
}

variable "current_user_principal_id" {
  description = "Principal ID of the current user"
  type        = string
}
