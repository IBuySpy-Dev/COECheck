# Entra ID Groups for Assessment Security Management
# This module creates custom Entra ID groups for managing assessment access

# Use the global deployment ID for consistent naming across all resources
locals {
  # Use the deployment_id passed from the main configuration
  deployment_id = var.deployment_id
}

# Admin Group - Full assessment management permissions
resource "azuread_group" "assessment_admin" {
  display_name     = "acheck_${local.deployment_id}_admin"
  description      = "Assessment administrators with full management permissions for NextRung deployment ${local.deployment_id}"
  security_enabled = true

  # Group owners (optional - can be set to deployment user)
  owners = try(length(var.admin_group_owners), 0) > 0 ? var.admin_group_owners : null

  # Enable dynamic membership if needed (optional)
  types = var.enable_dynamic_membership ? ["DynamicMembership"] : []

  # Dynamic membership rule for admins (optional)
  dynamic_membership {
    enabled = var.enable_dynamic_membership
    rule    = var.admin_dynamic_rule != null ? var.admin_dynamic_rule : "user.department -eq \"IT\" -and user.jobTitle -contains \"Admin\""
  }

  lifecycle {
    # Prevent accidental deletion of security groups
    prevent_destroy = true
  }
}

# User Group - Standard assessment user permissions
resource "azuread_group" "assessment_user" {
  display_name     = "acheck_${local.deployment_id}_user"
  description      = "Assessment users with standard permissions for NextRung deployment ${local.deployment_id}"
  security_enabled = true

  # Group owners (optional)
  owners = try(length(var.user_group_owners), 0) > 0 ? var.user_group_owners : null

  # Enable dynamic membership if needed
  types = var.enable_dynamic_membership ? ["DynamicMembership"] : []

  # Dynamic membership rule for users (optional)
  dynamic_membership {
    enabled = var.enable_dynamic_membership
    rule    = var.user_dynamic_rule != null ? var.user_dynamic_rule : "user.department -eq \"Business\" -or user.department -eq \"IT\""
  }

  lifecycle {
    prevent_destroy = true
  }
}

# App role assignments live in main.tf (azuread_app_role_assignment.assign_*),
# using group + service principal + app_role IDs from this module only (#604).

# Output the group information for use in other modules
output "admin_group" {
  description = "Assessment admin group details"
  value = {
    id           = azuread_group.assessment_admin.id
    object_id    = azuread_group.assessment_admin.object_id
    display_name = azuread_group.assessment_admin.display_name
  }
}

output "user_group" {
  description = "Assessment user group details"
  value = {
    id           = azuread_group.assessment_user.id
    object_id    = azuread_group.assessment_user.object_id
    display_name = azuread_group.assessment_user.display_name
  }
}

output "deployment_id" {
  description = "Unique deployment identifier used for group naming"
  value       = local.deployment_id
}
