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

variable "tags" {
  description = "A map of tags to assign to all resources in the AI Foundry module"
  type        = map(string)
  default = {
    Environment = "Production"
    Application = "COECheck"
  }
}
