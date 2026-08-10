output "resource_group_name" {
  description = "Name of the resource group"
  value       = azurerm_resource_group.coecheck_rg.name
}

output "resource_group_id" {
  description = "Resource ID of the resource group (RBAC scope)"
  value       = azurerm_resource_group.coecheck_rg.id
}

output "resource_group_location" {
  description = "Location of the resource group"
  value       = azurerm_resource_group.coecheck_rg.location
}
