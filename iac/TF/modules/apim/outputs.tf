output "apim_name" {
  description = "Name of the API Management service"
  value       = azurerm_api_management.apim.name
}

output "apim_id" {
  description = "ID of the API Management service"
  value       = azurerm_api_management.apim.id
}

output "apim_gateway_url" {
  description = "Gateway URL of the API Management service"
  value       = azurerm_api_management.apim.gateway_url
}

output "apim_management_url" {
  description = "Management URL of the API Management service"
  value       = azurerm_api_management.apim.management_api_url
}

output "apim_portal_url" {
  description = "Developer portal URL of the API Management service"
  value       = azurerm_api_management.apim.portal_url
}

output "apim_scm_url" {
  description = "SCM URL of the API Management service"
  value       = azurerm_api_management.apim.scm_url
}

output "apim_principal_id" {
  description = "Principal ID of the API Management system-assigned identity"
  value       = azurerm_api_management.apim.identity[0].principal_id
}

output "api_id" {
  description = "ID of the COECheck API"
  value       = azurerm_api_management_api.coecheck_api.id
}

output "backend_id" {
  description = "ID of the COECheck backend"
  value       = azurerm_api_management_backend.coecheck_backend.id
}

output "product_id" {
  description = "ID of the COECheck product"
  value       = azurerm_api_management_product.coecheck_product.id
}
