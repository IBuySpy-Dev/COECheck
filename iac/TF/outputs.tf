output "managed_storage_url" {
  description = "Static website URL (Frontend Model B primary host when CDN off)"
  value       = trimsuffix(azurerm_storage_account.managed_storage.primary_web_endpoint, "/")
}

output "static_site_url" {
  description = "Origin static website URL (may be private). Public FE URL comes from iac/edge output static_site_url / GH secret STATIC_SITE_URL."
  value       = trimsuffix(azurerm_storage_account.managed_storage.primary_web_endpoint, "/")
}

output "deployment_summary" {
  description = "Summary of deployment information"
  value = {
    app_service_name           = module.app_service.app_service_name
    app_service_url            = "https://${module.app_service.app_service_default_hostname}"
    cosmos_db_endpoint         = module.cosmos_db.cosmos_db_endpoint
    cosmos_database_name       = module.cosmos_db.cosmos_database_name
    managed_identity_client_id = module.security.user_assigned_identity_client_id
    use_managed_identity       = true
    local_auth_disabled        = true
  }
}

# API Management outputs
output "apim_name" {
  description = "Name of the API Management service"
  value       = var.deploy_apim ? module.apim[0].apim_name : ""
}

output "apim_gateway_url" {
  description = "Gateway URL of the API Management service"
  value       = var.deploy_apim ? module.apim[0].apim_gateway_url : ""
}

output "apim_management_url" {
  description = "Management URL of the API Management service"
  value       = var.deploy_apim ? module.apim[0].apim_management_url : ""
}

output "apim_portal_url" {
  description = "Developer portal URL of the API Management service"
  value       = var.deploy_apim ? module.apim[0].apim_portal_url : ""
}

output "apim_principal_id" {
  description = "Principal ID of the API Management system-assigned identity"
  value       = var.deploy_apim ? module.apim[0].apim_principal_id : ""
}

output "cdn_endpoint_url" {
  description = "DEPRECATED empty — use iac/edge Front Door outputs (ADR-003)"
  value       = ""
}

output "cdn_profile_name" {
  description = "DEPRECATED empty — classic CDN removed from platform (ADR-003)"
  value       = ""
}

output "cdn_endpoint_name" {
  description = "DEPRECATED empty — classic CDN removed from platform (ADR-003)"
  value       = ""
}


output "app_insights_name" {
  description = "Application Insights component name (shared by App Service + ACA)"
  value       = module.app_insights.name
}

output "app_insights_id" {
  description = "Application Insights resource ID"
  value       = module.app_insights.app_insights_id
}

output "app_insights_connection_string" {
  description = "Application Insights connection string (preferred SDK config for App Service + ACA)"
  value       = module.app_insights.connection_string
  sensitive   = true
}

output "login_alerts_action_group_id" {
  description = "Ops action group for login/auth metric alerts (#316)"
  value       = module.app_insights.ops_action_group_id
}

output "homepage_availability_web_test_id" {
  description = "Standard web test ID when availability_test_url is set"
  value       = module.app_insights.availability_web_test_id
}

output "app_insights_instrumentation_key" {
  description = "Application Insights instrumentation key (SPA env + legacy clients)"
  value       = module.app_insights.instrumentation_key
  sensitive   = true
}

output "app_insights_app_id" {
  description = "The App ID for Application Insights"
  value       = module.app_insights.app_id
}


output "managed_storage_account_name" {
  description = "The name of the managed storage account"
  value       = azurerm_storage_account.managed_storage.name
}

output "managed_storage_account_id" {
  description = "Resource ID of managed storage (edge W4 Private Link origin target)"
  value       = azurerm_storage_account.managed_storage.id
}

output "location" {
  description = "Primary Azure region for platform resources (edge PE origin location)"
  value       = var.location
}

output "resource_group_name" {
  description = "The name of the resource group"
  value       = module.resource_group.resource_group_name
}

output "cosmos_db_endpoint" {
  description = "The endpoint of the Cosmos DB account"
  value       = module.cosmos_db.cosmos_db_endpoint
}


output "user_assigned_identity_id" {
  description = "The ID of the user-assigned managed identity"
  value       = module.security.user_assigned_identity_id
}

output "user_assigned_identity_principal_id" {
  description = "The principal ID of the user-assigned managed identity"
  value       = module.security.user_assigned_identity_principal_id
}

output "user_assigned_identity_client_id" {
  description = "The client ID of the user-assigned managed identity"
  value       = module.security.user_assigned_identity_client_id
}

output "search_service_name" {
  description = "The name of the Azure Cognitive Search service"
  value       = var.deploy_azure_search ? module.azure_search[0].search_service_name : ""
}

output "app_client_id" {
  description = "The client ID of the app registration"
  value       = module.security.app_client_id
}

output "app_object_id" {
  description = "The object ID of the app registration"
  value       = module.security.app_object_id
}

output "app_application_id" {
  description = "Entra application resource id (applications/{id}) for edge SPA redirect management"
  value       = module.security.app_application_id
}

output "service_principal_id" {
  description = "The ID of the service principal"
  value       = module.security.service_principal_id
}

output "app_client_secret" {
  description = "SENSITIVE — Entra MSAL confidential client secret for OBO only (#460). Rotate per docs/operations/CREDENTIAL_ROTATION.md. Prefer cert/FIC follow-up."
  value       = module.security.app_client_secret
  sensitive   = true
}

# Entra ID Groups outputs
output "assessment_admin_group_id" {
  description = "Object ID of the assessment admin group"
  value       = module.security.assessment_admin_group_id
}

output "assessment_user_group_id" {
  description = "Object ID of the assessment user group"
  value       = module.security.assessment_user_group_id
}

# App Role outputs
output "app_role_admin_id" {
  description = "ID of the Admin app role"
  value       = module.security.app_role_admin_id
}

output "app_role_contributor_id" {
  description = "ID of the Contributor app role"
  value       = module.security.app_role_contributor_id
}

output "app_role_reader_id" {
  description = "ID of the Reader app role"
  value       = module.security.app_role_reader_id
}

output "app_role_assignment_admin_id" {
  description = "Admin Entra group → Assessment.Admin assignment id (#604)"
  value       = module.security.app_role_assignment_admin_id
}

output "app_role_assignment_user_reader_id" {
  description = "User Entra group → Assessment.Reader assignment id (#604)"
  value       = module.security.app_role_assignment_user_reader_id
}

output "cosmos_db_name" {
  description = "The name of the Cosmos DB account"
  value       = module.cosmos_db.cosmos_db_name
}

output "cosmos_database_name" {
  description = "The name of the Cosmos DB database"
  value       = module.cosmos_db.cosmos_database_name
}

output "current_user_object_id" {
  description = "The object ID of the current user (for role assignments)"
  value       = data.azurerm_client_config.current.object_id
}

# Standardized App Service outputs using module references
output "app_service_url" {
  description = "The URL of the App Service"
  value       = "https://${module.app_service.app_service_default_hostname}"
}

output "app_service_name" {
  description = "The name of the App Service"
  value       = module.app_service.app_service_name
}

output "app_service_plan_id" {
  description = "The ID of the App Service Plan"
  value       = module.app_service_plan.app_service_plan_id
}

# ACR outputs
output "acr_name" {
  description = "The name of the Azure Container Registry"
  value       = azurerm_container_registry.acr.name
}

output "acr_login_server" {
  description = "The login server (registry URL) of the ACR"
  value       = azurerm_container_registry.acr.login_server
}

output "acr_resource_id" {
  description = "The resource ID of the ACR"
  value       = azurerm_container_registry.acr.id
}

# acr_admin_username / acr_admin_password outputs removed (#446) — admin account disabled.

output "github_oidc_client_id" {
  description = "Client ID of the per-lane GitHub Actions deploy app (set as AZURE_CLIENT_ID on the matching GitHub Environment) (#445)"
  value       = var.enable_github_oidc ? azuread_application.github_actions[0].client_id : null
}

output "github_oidc_principal_id" {
  description = "Object ID of the per-lane GitHub Actions deploy service principal"
  value       = var.enable_github_oidc ? azuread_service_principal.github_actions[0].object_id : null
}

output "github_oidc_application_object_id" {
  description = "Object ID of the per-lane GitHub Actions deploy app registration"
  value       = var.enable_github_oidc ? azuread_application.github_actions[0].object_id : null
}

output "github_oidc_federated_credential_ids" {
  description = "IDs of the created GitHub OIDC federated identity credentials on the deploy app"
  value       = var.enable_github_oidc ? [for c in azuread_application_federated_identity_credential.github : c.id] : []
}

output "github_oidc_rg_owner_assignment_id" {
  description = "ID of the RG-scoped Owner role assignment for the deploy SP (#445)"
  value       = var.enable_github_oidc ? try(azurerm_role_assignment.rg_owner_oidc[0].id, null) : null
}

output "github_oidc_subscription_contributor_assignment_id" {
  description = "ID of optional subscription Contributor (only when github_oidc_subscription_contributor=true)"
  value       = var.enable_github_oidc && var.github_oidc_subscription_contributor ? try(azurerm_role_assignment.subscription_contributor_oidc[0].id, null) : null
}

output "github_oidc_directory_role_assignment_id" {
  description = "ID of optional Entra directory role assignment on the deploy SP"
  value       = var.enable_github_oidc && local.github_oidc_directory_role_id != null ? try(azuread_directory_role_assignment.github_oidc[0].id, null) : null
}

output "load_test_name" {
  description = "Name of the Azure Load Testing resource"
  value       = try(azurerm_load_test.frontend.name, null)
}

output "load_test_resource_id" {
  description = "Resource ID of the Azure Load Testing resource"
  value       = try(azurerm_load_test.frontend.id, null)
}

# ACA outputs
output "aca_environment_name" {
  description = "Name of the Azure Container Apps Environment"
  value       = try(azurerm_container_app_environment.coecheck_acae.name, null)
}

output "aca_app_name" {
  description = "Name of the Azure Container App"
  value       = try(azurerm_container_app.coecheck_aca.name, null)
}

output "aca_app_hostname" {
  description = "Stable ingress FQDN of the Azure Container App (not revision-scoped). Use for AFD origin and SPA redirects."
  value       = try(azurerm_container_app.coecheck_aca.ingress[0].fqdn, null)
}

output "aca_min_replicas" {
  description = "Configured ACA min replicas (warm path when >= 1) — #607"
  value       = var.aca_min_replicas
}

output "aca_max_replicas" {
  description = "Configured ACA max replicas — #607"
  value       = var.aca_max_replicas
}

output "aca_app_url" {
  description = "Full HTTPS URL of the Azure Container App using stable ingress FQDN"
  value       = try(azurerm_container_app.coecheck_aca.ingress[0].fqdn, null) != null ? "https://${azurerm_container_app.coecheck_aca.ingress[0].fqdn}" : null
}

output "aca_app_latest_revision_fqdn" {
  description = "Latest revision FQDN (ephemeral). Do not use for SPA redirects or AFD origins."
  value       = try(azurerm_container_app.coecheck_aca.latest_revision_fqdn, null)
}

# Private networking / PE contract for edge W4 and diagnostics (#552)
output "enable_private_networking" {
  description = "Whether platform PE + ACA VNet integration is enabled"
  value       = var.enable_private_networking
}

output "vnet_id" {
  description = "Platform VNet id (empty when private networking off)"
  value       = try(module.network[0].vnet_id, "")
}

output "private_endpoint_subnet_id" {
  description = "Subnet id hosting Private Endpoints"
  value       = try(module.network[0].private_endpoint_subnet_id, "")
}

output "aca_infrastructure_subnet_id" {
  description = "ACA environment infrastructure subnet id"
  value       = try(module.network[0].aca_infrastructure_subnet_id, "")
}

output "pe_cosmos_id" {
  description = "Cosmos Private Endpoint resource id"
  value       = try(module.network[0].pe_cosmos_id, "")
}

output "pe_storage_blob_id" {
  description = "Storage blob Private Endpoint resource id"
  value       = try(module.network[0].pe_storage_blob_id, "")
}

output "pe_storage_web_id" {
  description = "Storage static website (web) Private Endpoint id — edge Premium private origin target"
  value       = try(module.network[0].pe_storage_web_id, "")
}

output "pe_acr_id" {
  description = "ACR Private Endpoint id (Premium only)"
  value       = try(module.network[0].pe_acr_id, "")
}

output "service_connector_cosmos_id" {
  description = "ServiceLinker id ACA→Cosmos (empty if disabled)"
  value       = try(azapi_resource.sc_aca_cosmos[0].id, "")
}

output "service_connector_storage_id" {
  description = "ServiceLinker id ACA→Storage (empty if disabled)"
  value       = try(azapi_resource.sc_aca_storage[0].id, "")
}

# Principal ID used by ACA (user-assigned MI) for role assignments
output "aca_identity_principal_id" {
  description = "Principal ID of the user-assigned managed identity used by ACA"
  value       = try(module.security.user_assigned_identity_principal_id, null)
}

output "aca_identity_client_id" {
  description = "Client ID of the user-assigned managed identity used by ACA"
  value       = try(module.security.user_assigned_identity_client_id, null)
}

output "log_analytics_workspace_id" {
  description = "ID of the Log Analytics workspace for Container Apps"
  value       = try(azurerm_log_analytics_workspace.aca_logs.id, null)
}

output "log_analytics_workspace_name" {
  description = "Name of the Log Analytics workspace for Container Apps"
  value       = try(azurerm_log_analytics_workspace.aca_logs.name, null)
}

output "container_app_environment_id" {
  description = "ID of the Container App Environment"
  value       = try(azurerm_container_app_environment.coecheck_acae.id, null)
}

output "aca_seed_job_name" {
  description = "ACA Job name that seeds Cosmos via app UAMI inside the VNet (#230/#272)"
  value       = try(azurerm_container_app_job.cosmos_seed.name, null)
}

output "aca_seed_job_id" {
  description = "Resource ID of the Cosmos seed ACA Job"
  value       = try(azurerm_container_app_job.cosmos_seed.id, null)
}

# Note: AI Foundry outputs have been moved to iac/TF-ai/ (separate deployment)

# Informational only — authoritative SPA redirect URIs are managed by iac/edge (ADR-003).
output "spa_redirect_uris" {
  description = "DEPRECATED reference list. Edge (azuread_application_redirect_uris) owns SPA URIs; see edge output entra_spa_redirect_uris / GH var ENTRA_SPA_REDIRECT_URIS."
  value = [
    "http://localhost:3004/",
    "http://localhost:5173/",
  ]
}
