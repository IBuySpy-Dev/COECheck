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

output "app_role_assignment_admin_id" {
  description = "ID of the admin group → Assessment.Admin app role assignment (null if disabled)"
  value       = try(azuread_app_role_assignment.assign_admin[0].id, null)
}

output "app_role_assignment_user_reader_id" {
  description = "ID of the user group → Assessment.Reader app role assignment (null if disabled)"
  value       = try(azuread_app_role_assignment.assign_user_reader[0].id, null)
}

# API exposure outputs for MSAL.js + OBO flow
output "app_identifier_uri" {
  description = "The Application ID URI for API exposure (managed by azuread_application_identifier_uri.app_api)"
  value       = azuread_application_identifier_uri.app_api.identifier_uri
}

output "oauth2_permission_scope_access_as_user_id" {
  description = "ID of the access_as_user OAuth2 permission scope"
  value       = random_uuid.oauth2_permission_scope_access_as_user.result
}

output "oauth2_permission_scope_access_as_user_value" {
  description = "Value of the access_as_user OAuth2 permission scope"
  value       = "access_as_user"
}

output "api_scope_full" {
  description = "Full API scope for MSAL.js token requests"
  value       = "api://${azuread_application.app_registration.client_id}/access_as_user"
}

