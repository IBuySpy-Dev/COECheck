# Azure AD permissions for application and service principal management
# This file handles Azure AD specific permissions

# Get current user info
data "azuread_client_config" "current" {}

# Grant Application Administrator role for Azure AD operations
# This allows creating applications, service principals, and managing app registrations
resource "azuread_directory_role" "application_administrator" {
  display_name = "Application Administrator"
}

# Assign Application Administrator role to the current principal
resource "azuread_directory_role_assignment" "app_admin_assignment" {
  role_id             = azuread_directory_role.application_administrator.template_id
  principal_object_id = var.principal_id != null ? var.principal_id : data.azuread_client_config.current.object_id

  lifecycle {
    ignore_changes = [
      # Ignore changes to prevent conflicts if role already exists
      directory_scope_id,
      directory_scope_type
    ]
  }
}

# Grant Cloud Application Administrator role as an alternative (less privileged)
resource "azuread_directory_role" "cloud_application_administrator" {
  display_name = "Cloud Application Administrator"
}

# Alternative assignment for Cloud Application Administrator
resource "azuread_directory_role_assignment" "cloud_app_admin_assignment" {
  role_id             = azuread_directory_role.cloud_application_administrator.template_id
  principal_object_id = var.principal_id != null ? var.principal_id : data.azuread_client_config.current.object_id

  lifecycle {
    ignore_changes = [
      # Ignore changes to prevent conflicts if role already exists
      directory_scope_id,
      directory_scope_type
    ]
  }
}

# Output the roles assigned
output "application_administrator_role_id" {
  description = "The Application Administrator role ID"
  value       = azuread_directory_role.application_administrator.template_id
}

output "cloud_application_administrator_role_id" {
  description = "The Cloud Application Administrator role ID"
  value       = azuread_directory_role.cloud_application_administrator.template_id
}
