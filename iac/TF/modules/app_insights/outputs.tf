output "instrumentation_key" {
  description = "The instrumentation key for the Application Insights instance"
  value       = azurerm_application_insights.coecheck_ai.instrumentation_key
}

output "app_id" {
  description = "The App ID for the Application Insights instance"
  value       = azurerm_application_insights.coecheck_ai.app_id
}

output "connection_string" {
  description = "The connection string for the Application Insights instance"
  value       = azurerm_application_insights.coecheck_ai.connection_string
}

output "app_insights_id" {
  description = "The resource ID of the Application Insights instance"
  value       = azurerm_application_insights.coecheck_ai.id
}
