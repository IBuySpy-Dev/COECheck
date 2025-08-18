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

output "app_application_id" {
  description = "The application resource ID in the form applications/{id}"
  value       = azuread_application.app_registration.id
}

output "app_client_secret" {
  description = "The client secret of the app registration"
  value       = azuread_application_password.app_password.value
  sensitive   = true
}

output "service_principal_id" {
  description = "The object ID of the service principal"
  value       = azuread_service_principal.app_sp.object_id
}

# Entra ID Groups outputs

