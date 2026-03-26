output "ai_services_endpoint" {
  description = "Endpoint of the Azure AI Services resource"
  value       = module.ai_foundry.ai_services_endpoint
}

output "gpt_deployment_name" {
  description = "Name of the GPT model deployment"
  value       = module.ai_foundry.gpt_deployment_name
}

output "ai_foundry_workspace_name" {
  description = "Name of the Azure AI Foundry workspace"
  value       = module.ai_foundry.ai_foundry_name
}

output "ai_foundry_project_name" {
  description = "Name of the Azure AI Foundry project"
  value       = module.ai_foundry.ai_foundry_project_name
}
