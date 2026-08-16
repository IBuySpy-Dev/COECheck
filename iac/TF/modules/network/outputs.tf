output "vnet_id" {
  value = azurerm_virtual_network.platform.id
}

output "vnet_name" {
  value = azurerm_virtual_network.platform.name
}

output "private_endpoint_subnet_id" {
  value = azurerm_subnet.private_endpoints.id
}

output "aca_infrastructure_subnet_id" {
  value = azurerm_subnet.aca.id
}

output "app_service_subnet_id" {
  value = azurerm_subnet.app_service.id
}

output "private_dns_zone_ids" {
  value = { for k, z in azurerm_private_dns_zone.zones : k => z.id }
}

output "pe_cosmos_id" {
  value = azurerm_private_endpoint.cosmos.id
}

output "pe_storage_blob_id" {
  value = azurerm_private_endpoint.storage_blob.id
}

output "pe_storage_web_id" {
  value = azurerm_private_endpoint.storage_web.id
}

output "pe_acr_id" {
  value = try(azurerm_private_endpoint.acr[0].id, "")
}
