variable "subscription_id" {
  description = "Azure Subscription ID"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the EXISTING Azure Resource Group (created by the main iac/TF deployment)"
  type        = string
}

variable "location" {
  description = "Azure region for AI Foundry resources (choose a region with GPT model availability)"
  type        = string
  default     = "eastus2"
}

variable "ai_foundry_name" {
  description = "Name of the Azure AI Foundry resource"
  type        = string
}

variable "ai_model_name" {
  description = "Name of the OpenAI model to deploy (e.g., gpt-4o, gpt-4o-mini)"
  type        = string
  default     = "gpt-4o"
}

variable "ai_model_version" {
  description = "Version of the OpenAI model to deploy (non-deprecated; eastus2 gpt-4o default 2024-11-20)"
  type        = string
  default     = "2024-11-20"
}

variable "ai_model_sku" {
  description = "SKU name for the model deployment (e.g., GlobalStandard, Standard)"
  type        = string
  default     = "GlobalStandard"
}

variable "ai_model_capacity" {
  description = "Token-per-minute capacity in thousands for the model deployment"
  type        = number
  default     = 10
}

variable "app_managed_identity_principal_id" {
  description = "Principal ID of the app's managed identity from the main deployment (empty string to skip RBAC)"
  type        = string
  default     = ""
}

variable "tags" {
  description = "A map of tags to assign to all resources"
  type        = map(string)
  default = {
    Environment = "Production"
    Application = "NextRung"
    ManagedBy   = "Terraform"
  }
}
