output "managed_storage_url" {
  description = "The URL of the managed storage website"
  value       = "https://${azurerm_storage_account.managed_storage.name}.z1.web.core.windows.net/"
}

output "cdn_endpoint_url" {
  description = "The URL of the CDN endpoint"
  value       = "https://${azurerm_cdn_endpoint.cdn_endpoint.fqdn}"
}

output "app_insights_instrumentation_key" {
  description = "The instrumentation key for Application Insights"
  value       = module.app_insights.instrumentation_key
  sensitive   = true
}

output "app_insights_connection_string" {
  description = "The connection string for Application Insights"
  value       = module.app_insights.connection_string
  sensitive   = true
}

output "app_insights_app_id" {
  description = "The App ID for Application Insights"
  value       = module.app_insights.app_id
}

output "azure_search_primary_key" {
  description = "The primary key for Azure Search"
  value       = module.azure_search.primary_key
  sensitive   = true
}

output "azure_search_query_keys" {
  description = "The query keys for Azure Search"
  value       = module.azure_search.query_keys
}

output "managed_storage_account_name" {
  description = "The name of the managed storage account"
  value       = azurerm_storage_account.managed_storage.name
}

output "resource_group_name" {
  description = "The name of the resource group"
  value       = module.resource_group.resource_group_name
}

output "cosmos_db_endpoint" {
  description = "The endpoint of the Cosmos DB account"
  value       = module.cosmos_db.cosmos_db_endpoint
}

output "cosmos_db_primary_key" {
  description = "The primary key of the Cosmos DB account"
  value       = module.cosmos_db.cosmos_db_primary_key
  sensitive   = true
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

output "app_client_id" {
  description = "The client ID of the app registration"
  value       = module.security.app_client_id
}

output "app_object_id" {
  description = "The object ID of the app registration"
  value       = module.security.app_object_id
}

output "service_principal_id" {
  description = "The ID of the service principal"
  value       = module.security.service_principal_id
}

output "app_client_secret" {
  description = "The client secret for the application"
  value       = module.security.app_client_secret
  sensitive   = true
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

output "app_service_url" {
  description = "The URL of the deployed App Service"
  value       = "https://${var.app_service_name}.azurewebsites.net"
}

# Configuration summary for deployment
output "deployment_summary" {
  description = "Summary of key deployment information"
  value = {
    app_service_name           = var.app_service_name
    cosmos_db_endpoint        = module.cosmos_db.cosmos_db_endpoint
    cosmos_database_name      = module.cosmos_db.cosmos_database_name
    managed_identity_client_id = module.security.user_assigned_identity_client_id
    use_managed_identity      = true
    local_auth_disabled       = true
  }
}
