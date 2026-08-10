output "name" {
  description = "Application Insights component name"
  value       = azurerm_application_insights.coecheck_ai.name
}

output "instrumentation_key" {
  description = "Instrumentation key (legacy clients / SPA env surface)"
  value       = azurerm_application_insights.coecheck_ai.instrumentation_key
  sensitive   = true
}

output "app_id" {
  description = "Application Insights App ID"
  value       = azurerm_application_insights.coecheck_ai.app_id
}

output "connection_string" {
  description = "Application Insights connection string (preferred SDK config)"
  value       = azurerm_application_insights.coecheck_ai.connection_string
  sensitive   = true
}

output "app_insights_id" {
  description = "Application Insights resource ID"
  value       = azurerm_application_insights.coecheck_ai.id
}

output "workspace_id" {
  description = "Linked Log Analytics workspace ID when present"
  value       = try(azurerm_application_insights.coecheck_ai.workspace_id, null)
}
