# Permissions module to grant necessary Azure permissions for deployment
# This module ensures the service principal has sufficient permissions to create resources

# Get current client configuration
data "azurerm_client_config" "current" {}

# Get the subscription data
data "azurerm_subscription" "current" {}

# Variables for permission assignment
variable "resource_group_name" {
  description = "The resource group name to scope permissions to"
  type        = string
}

variable "subscription_id" {
  description = "The subscription ID"
  type        = string
}

variable "principal_id" {
  description = "The object ID of the principal (user or service principal) that needs permissions"
  type        = string
  default     = null
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}

# Use current client if principal_id not provided
locals {
  target_principal_id = var.principal_id != null ? var.principal_id : data.azurerm_client_config.current.object_id
}

# Grant Contributor role at subscription level for resource creation
resource "azurerm_role_assignment" "contributor_subscription" {
  scope                = "/subscriptions/${var.subscription_id}"
  role_definition_name = "Contributor"
  principal_id         = local.target_principal_id
  
  lifecycle {
    ignore_changes = [
      # Ignore changes to prevent conflicts if role already exists
      condition,
      condition_version,
      delegated_managed_identity_resource_id,
      description
    ]
  }
}

# Grant User Access Administrator role for managing RBAC assignments
resource "azurerm_role_assignment" "user_access_admin_subscription" {
  scope                = "/subscriptions/${var.subscription_id}"
  role_definition_name = "User Access Administrator"
  principal_id         = local.target_principal_id
  
  lifecycle {
    ignore_changes = [
      # Ignore changes to prevent conflicts if role already exists
      condition,
      condition_version,
      delegated_managed_identity_resource_id,
      description
    ]
  }
}

# Output the principal ID that was granted permissions
output "principal_id" {
  description = "The principal ID that was granted permissions"
  value       = local.target_principal_id
}

output "subscription_scope" {
  description = "The subscription scope where permissions were granted"
  value       = "/subscriptions/${var.subscription_id}"
}
