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
  default     = "nextrung"
}

variable "containers" {
  description = "List of container names to create"
  type        = list(string)
  default = [
    "Assessments",
    "Groups",
    "Schema",
    "ui_definitions",
    "AssessmentTypes",
    "AssessmentVersions",
    "AssessmentInstances",
    "AssessmentAnalytics"
  ]
}

variable "app_managed_identity_principal_id" {
  description = "Principal ID of the app's managed identity"
  type        = string
}

variable "current_user_principal_id" {
  description = "Principal ID of the current user"
  type        = string
}

variable "allowed_ip_ranges" {
  description = "List of IP address ranges allowed to access Cosmos DB"
  type        = list(string)
  default = [
    # Add allowed IP ranges in terraform.tfvars
    # Azure Portal IPs are documented at https://learn.microsoft.com/en-us/azure/cosmos-db/how-to-configure-firewall
  ]
}

variable "public_network_access_enabled" {
  description = "Allow public data-plane access. Set false when Private Endpoints + ACA VNet are enabled (#552)."
  type        = bool
  default     = true
}

variable "create_custom_role" {
  description = "Whether to create the custom Cosmos DB role definition"
  type        = bool
  default     = false
}

variable "create_role_assignments" {
  description = "Whether to create role assignments inside this module"
  type        = bool
  default     = false
}

variable "existing_custom_role_id" {
  description = "Optional existing custom role definition ID to use for assignments"
  type        = string
  default     = ""
}
