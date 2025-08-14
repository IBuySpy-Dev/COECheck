output "search_service_name" {
  description = "The name of the Azure Search service"
  value       = azurerm_search_service.coecheck_search.name
}

// Keys intentionally not exposed to enforce Managed Identity + RBAC only

output "id" {
  description = "The ID of the Azure Search service"
  value       = azurerm_search_service.coecheck_search.id
}
