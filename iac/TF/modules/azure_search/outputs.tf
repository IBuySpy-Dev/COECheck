output "search_service_name" {
  description = "The name of the Azure Search service"
  value       = azurerm_search_service.coecheck_search.name
}

output "primary_key" {
  description = "The primary key for the Azure Search service"
  value       = azurerm_search_service.coecheck_search.primary_key
}

output "secondary_key" {
  description = "The secondary key for the Azure Search service"
  value       = azurerm_search_service.coecheck_search.secondary_key
}

output "query_keys" {
  description = "The query keys for the Azure Search service"
  value       = azurerm_search_service.coecheck_search.query_keys
}

output "id" {
  description = "The ID of the Azure Search service"
  value       = azurerm_search_service.coecheck_search.id
}
