output "app_configuration_id" {
  description = "Resource ID of the App Configuration store. Consumed by the network module to attach a private endpoint."
  value       = azurerm_app_configuration.main.id
}

output "app_configuration_name" {
  description = "App Configuration store name."
  value       = azurerm_app_configuration.main.name
}

# Non-secret. This is the bootstrap seed for the whole configuration chain and
# is deliberately a plain URL so nothing needs to be unlocked before config can
# be read. Safe to surface as an app setting.
output "endpoint" {
  description = "App Configuration endpoint URL. Non-secret — set as AZURE_APPCONFIG_ENDPOINT."
  value       = azurerm_app_configuration.main.endpoint
}

output "sentinel_key" {
  description = "Refresh sentinel key. Clients watch this key only, not every individual key."
  value       = azurerm_app_configuration_key.sentinel.key
}
