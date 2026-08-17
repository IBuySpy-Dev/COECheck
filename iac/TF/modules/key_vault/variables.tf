variable "key_vault_name" {
  description = "Globally unique Key Vault name (CAF: kv-<workload>-<env>)."
  type        = string

  validation {
    condition     = can(regex("^[a-zA-Z][a-zA-Z0-9-]{2,22}[a-zA-Z0-9]$", var.key_vault_name))
    error_message = "Key Vault name must be 3-24 chars, alphanumeric and hyphens, starting with a letter."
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

variable "tags" {
  description = "Tags applied to all resources."
  type        = map(string)
  default     = {}
}

variable "enable_private_networking" {
  description = "When true, disable public network access and deny by default in network ACLs."
  type        = bool
  default     = true
}

variable "allowed_ip_rules" {
  description = "Optional CIDR allowlist. Should stay empty in normal operation — durable public allowlists are against ADR-003."
  type        = list(string)
  default     = []
}

variable "soft_delete_retention_days" {
  description = "Soft-delete retention window in days."
  type        = number
  default     = 90

  validation {
    condition     = var.soft_delete_retention_days >= 7 && var.soft_delete_retention_days <= 90
    error_message = "Soft-delete retention must be between 7 and 90 days."
  }
}

variable "app_principal_id" {
  description = "Principal ID of the application user-assigned managed identity. Granted Key Vault Secrets User."
  type        = string
}

variable "deployer_principal_id" {
  description = "Principal ID of the deployment identity. Granted Key Vault Secrets Officer so it can seed and rotate values. Empty string skips the assignment."
  type        = string
  default     = ""
}

variable "aad_client_secret" {
  description = "AAD application client secret to store. Empty string skips creating the secret (#769 target: remove this input entirely)."
  type        = string
  default     = ""
  sensitive   = true
}
