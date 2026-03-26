# AI Services outputs
output "ai_services_id" {
  description = "ID of the Azure AI Services resource"
  value       = azurerm_ai_services.ai_foundry.id
}

output "ai_services_name" {
  description = "Name of the Azure AI Services resource"
  value       = azurerm_ai_services.ai_foundry.name
}

output "ai_services_endpoint" {
  description = "Endpoint of the Azure AI Services resource"
  value       = azurerm_ai_services.ai_foundry.endpoint
}

output "ai_services_primary_access_key" {
  description = "Primary access key of the Azure AI Services resource"
  value       = azurerm_ai_services.ai_foundry.primary_access_key
  sensitive   = true
}

output "ai_services_principal_id" {
  description = "Principal ID of the AI Services system-assigned identity"
  value       = azurerm_ai_services.ai_foundry.identity[0].principal_id
}

# GPT model deployment outputs
output "gpt_deployment_name" {
  description = "Name of the GPT model deployment"
  value       = azurerm_cognitive_deployment.gpt_model.name
}

output "gpt_deployment_model_name" {
  description = "Name of the deployed GPT model"
  value       = azurerm_cognitive_deployment.gpt_model.model[0].name
}

# AI Foundry workspace outputs
output "ai_foundry_id" {
  description = "ID of the Azure AI Foundry workspace"
  value       = azurerm_ai_foundry.ai_foundry_workspace.id
}

output "ai_foundry_name" {
  description = "Name of the Azure AI Foundry workspace"
  value       = azurerm_ai_foundry.ai_foundry_workspace.name
}

output "ai_foundry_principal_id" {
  description = "Principal ID of the Azure AI Foundry workspace system-assigned identity"
  value       = azurerm_ai_foundry.ai_foundry_workspace.identity[0].principal_id
}

# AI Foundry project outputs
output "ai_foundry_project_id" {
  description = "ID of the Azure AI Foundry project"
  value       = azurerm_ai_foundry_project.ai_foundry_project.id
}

output "ai_foundry_project_name" {
  description = "Name of the Azure AI Foundry project"
  value       = azurerm_ai_foundry_project.ai_foundry_project.name
}

output "ai_foundry_project_principal_id" {
  description = "Principal ID of the Azure AI Foundry project system-assigned identity"
  value       = azurerm_ai_foundry_project.ai_foundry_project.identity[0].principal_id
}

# Key Vault outputs
output "key_vault_id" {
  description = "Resource ID of the Key Vault created for AI Foundry"
  value       = azurerm_key_vault.ai_foundry_kv.id
}

output "key_vault_name" {
  description = "Name of the Key Vault created for AI Foundry"
  value       = azurerm_key_vault.ai_foundry_kv.name
}

output "key_vault_uri" {
  description = "URI of the Key Vault created for AI Foundry"
  value       = azurerm_key_vault.ai_foundry_kv.vault_uri
}
