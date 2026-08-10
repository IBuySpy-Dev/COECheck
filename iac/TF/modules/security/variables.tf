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

variable "deployment_id" {
  description = "Global deployment identifier for consistent resource naming"
  type        = string
}

variable "app_service_callback_url" {
  description = "App Service callback URL for Azure AD authentication"
  type        = string
}

variable "storage_account_id" {
  description = "ID of the storage account"
  type        = string
}

variable "search_service_id" {
  description = "ID of the Azure Search service (empty string skips Search RBAC assignment)"
  type        = string
  default     = ""
}

variable "enable_search_rbac" {
  description = "Whether to create Search Service Contributor RBAC (must be known at plan time)"
  type        = bool
  default     = false
}

variable "client_secret_display_name" {
  description = "Display name for the client secret"
  type        = string
  default     = "nextrung-app-secret"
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

# Optional additional redirect URIs to register on the Azure AD application
# Use this to include non-AppService hostnames (for example ACA hostnames)
variable "additional_redirect_uris" {
  description = "Additional redirect URIs to register on the Azure AD application"
  type        = list(string)
  default     = []
}

# SPA redirect URIs for MSAL.js Single-Page Application configuration
variable "spa_redirect_uris" {
  description = "Single-Page Application redirect URIs for MSAL.js cross-origin token redemption"
  type        = list(string)
  default     = []
}


# Entra ID Groups variables
variable "admin_group_owners" {
  description = "List of object IDs for admin group owners"
  type        = list(string)
  default     = null
}

variable "user_group_owners" {
  description = "List of object IDs for user group owners"
  type        = list(string)
  default     = null
}

variable "enable_dynamic_membership" {
  description = "Enable dynamic membership for groups based on user attributes"
  type        = bool
  default     = false
}

variable "admin_dynamic_rule" {
  description = "Dynamic membership rule for admin group"
  type        = string
  default     = null
}

variable "user_dynamic_rule" {
  description = "Dynamic membership rule for user group"
  type        = string
  default     = null
}

variable "create_app_role_assignments" {
  description = "Declaratively assign Terraform Entra groups to app roles (#604): admin group → Assessment.Admin, user group → Assessment.Reader. Default true so RBAC is managed in IaC."
  type        = bool
  default     = true
}

# Note: cosmos_db_id variable removed as role assignments are now handled in cosmos_db module
