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
# Group object IDs
output "assessment_admin_group_id" {
  description = "Object ID of the assessment admin group"
  value       = azuread_group.assessment_admin.id
}

output "assessment_user_group_id" {
  description = "Object ID of the assessment user group"
  value       = azuread_group.assessment_user.id
}

# App role IDs
output "app_role_admin_id" {
  description = "ID of the Admin app role in the application"
  value       = local.app_role_admin_id
}

output "app_role_contributor_id" {
  description = "ID of the Contributor app role in the application"
  value       = local.app_role_contributor_id
}

output "app_role_reader_id" {
  description = "ID of the Reader app role in the application"
  value       = local.app_role_reader_id
}

