output "app_service_name" {
  description = "The name of the App Service"
  value       = azurerm_linux_web_app.coecheck_app.name
}

output "app_service_default_hostname" {
  description = "The default hostname of the App Service"
  value       = azurerm_linux_web_app.coecheck_app.default_hostname
}

output "app_service_id" {
  description = "The ID of the App Service"
  value       = azurerm_linux_web_app.coecheck_app.id
}

output "app_service_principal_id" {
  description = "The principal ID of the App Service"
  value       = azurerm_linux_web_app.coecheck_app.identity[0].principal_id
}

output "app_service_staging_slot_name" {
  description = "Staging deployment slot name for zip candidates (#670)"
  value       = azurerm_linux_web_app_slot.staging.name
}

output "app_service_staging_default_hostname" {
  description = "Default hostname of the staging slot (#670)"
  value       = azurerm_linux_web_app_slot.staging.default_hostname
}
