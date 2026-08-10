variable "foundry_name" {
  description = "Name of the Azure AI Studio (AI Foundry) workspace"
  type        = string
}

variable "location" {
  description = "Azure region for the AI Foundry"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
}

variable "application_insights_id" {
  description = "ID of the Application Insights resource"
  type        = string
}

variable "storage_account_id" {
  description = "ID of the Storage Account resource"
  type        = string
}

variable "public_network_access_enabled" {
  description = "Whether public network access is enabled for the AI Studio workspace"
  type        = bool
  default     = true
}

variable "model_name" {
  description = "Name of the OpenAI model to deploy (e.g., gpt-4o, gpt-4o-mini)"
  type        = string
  default     = "gpt-4o"
}

variable "model_version" {
  description = "Version of the OpenAI model to deploy (use a non-deprecated version available in the target region)"
  type        = string
  default     = "2024-11-20"
}

variable "model_sku" {
  description = "SKU name for the model deployment (e.g., GlobalStandard, Standard)"
  type        = string
  default     = "GlobalStandard"
}

variable "model_capacity" {
  description = "Token-per-minute capacity in thousands for the model deployment"
  type        = number
  default     = 10
}

variable "app_managed_identity_principal_id" {
  description = "Principal ID of the app's managed identity for RBAC (empty string to skip)"
  type        = string
  default     = ""
}

variable "tags" {
  description = "A map of tags to assign to all resources in the AI Foundry module"
  type        = map(string)
  default = {
    Environment = "Production"
    Application = "NextRung"
  }
}
