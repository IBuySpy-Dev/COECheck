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

# Optional: Create app role assignments for more granular permissions
# Note: These require app registration with proper app roles defined
# resource "azuread_app_role_assignment" "admin_role" {
#   count               = var.create_app_role_assignments ? 1 : 0
#   app_role_id         = "app-role-id-for-admin"  # Define in app registration
#   principal_object_id = azuread_group.assessment_admin.object_id
#   resource_object_id  = var.service_principal_object_id
# }

# resource "azuread_app_role_assignment" "user_role" {
#   count               = var.create_app_role_assignments ? 1 : 0
#   app_role_id         = "app-role-id-for-user"   # Define in app registration
#   principal_object_id = azuread_group.assessment_user.object_id
#   resource_object_id  = var.service_principal_object_id
# }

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
