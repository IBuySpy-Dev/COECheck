variable "app_configuration_name" {
  description = "Globally unique App Configuration store name (CAF: appcs-<workload>-<env>)."
  type        = string

  validation {
    condition     = can(regex("^[a-zA-Z0-9][a-zA-Z0-9-]{3,48}[a-zA-Z0-9]$", var.app_configuration_name))
    error_message = "App Configuration name must be 5-50 chars, alphanumeric and hyphens."
  }
}

variable "location" {
  description = "Azure region."
  type        = string
}

variable "resource_group_name" {
  description = "Resource group name."
  type        = string
}

variable "environment" {
  description = "Environment name used as the App Configuration label. Environment is a label, never a separate store."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Environment must be one of: dev, staging, prod."
  }
}

variable "tags" {
  description = "Tags applied to all resources."
  type        = map(string)
  default     = {}
}

variable "enable_private_networking" {
  description = "When true, disable public network access. The private endpoint itself is created by the network module."
  type        = bool
  default     = true
}

variable "soft_delete_retention_days" {
  description = "Soft-delete retention window in days."
  type        = number
  default     = 7

  validation {
    condition     = var.soft_delete_retention_days >= 1 && var.soft_delete_retention_days <= 7
    error_message = "App Configuration soft-delete retention must be between 1 and 7 days."
  }
}

variable "user_assigned_identity_id" {
  description = "Resource ID of the user-assigned managed identity attached to the store."
  type        = string
}

variable "app_principal_id" {
  description = "Principal ID of the application identity. Granted App Configuration Data Reader."
  type        = string
}

variable "deployer_principal_id" {
  description = "Principal ID of the deployment identity. Granted App Configuration Data Owner. Empty string skips the assignment."
  type        = string
  default     = ""
}

variable "feature_flags" {
  description = "Initial feature flag values, keyed by flag name. Seeded once; runtime flips are made against the store and ignored by Terraform."
  type        = map(bool)
  default     = {}
}

variable "config_values" {
  description = "Non-secret runtime configuration, keyed by setting name. Never place secret material here."
  type        = map(string)
  default     = {}
}

variable "key_vault_secret_references" {
  description = "Key Vault secret URIs keyed by logical name. Values are references, not secrets. Requires the reader identity to also hold Key Vault Secrets User."
  type        = map(string)
  default     = {}
}
