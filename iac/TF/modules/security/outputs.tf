output "user_assigned_identity_id" {
  description = "The ID of the user-assigned managed identity"
  value       = azurerm_user_assigned_identity.app_identity.id
}

output "user_assigned_identity_principal_id" {
  description = "The principal ID of the user-assigned managed identity"
  value       = azurerm_user_assigned_identity.app_identity.principal_id
}

output "user_assigned_identity_client_id" {
  description = "The client ID of the user-assigned managed identity"
  value       = azurerm_user_assigned_identity.app_identity.client_id
}

output "app_client_id" {
  description = "The client ID of the app registration"
  value       = azuread_application.app_registration.client_id
}

output "app_object_id" {
  description = "The object ID of the app registration"
  value       = azuread_application.app_registration.object_id
}

output "app_client_secret" {
  description = "The client secret of the app registration"
  value       = azuread_application_password.app_password.value
  sensitive   = true
}

output "service_principal_id" {
  description = "The ID of the service principal"
  value       = azuread_service_principal.app_sp.id
}

# Entra ID Groups outputs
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
  value       = substr(replace(lower(var.resource_group_name), "/[^a-z0-9]/", ""), 0, 8)
}
