variable "subscription_id" {
  description = "Azure subscription ID for edge resources"
  type        = string
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
}

variable "application_name" {
  description = "Application name for tagging"
  type        = string
  default     = "nextrung"
}

variable "enable_front_door" {
  description = "When true, create Azure Front Door resources. Scaffold defaults false until W1."
  type        = bool
  default     = false
}

variable "front_door_sku_name" {
  description = "AFD SKU: Standard_AzureFrontDoor or Premium_AzureFrontDoor (Premium required for private origin)"
  type        = string
  default     = "Standard_AzureFrontDoor"

  validation {
    condition     = contains(["Standard_AzureFrontDoor", "Premium_AzureFrontDoor"], var.front_door_sku_name)
    error_message = "front_door_sku_name must be Standard_AzureFrontDoor or Premium_AzureFrontDoor."
  }
}

variable "front_door_name" {
  description = "Front Door profile name (CAF-aligned)"
  type        = string
  default     = "afd-nextrung-dev"
}

variable "front_door_endpoint_name" {
  description = "Front Door endpoint name"
  type        = string
  default     = "afd-nextrung-dev-ep"
}

variable "custom_domain_host" {
  description = "Optional custom domain (e.g. app.example.com). Empty skips custom domain resources."
  type        = string
  default     = ""
}

variable "private_origin" {
  description = "When true, require Premium SKU and Private Link to platform storage (W4). Not implemented in scaffold."
  type        = bool
  default     = false
}

variable "platform_state_resource_group_name" {
  description = "RG of platform Terraform state storage"
  type        = string
}

variable "platform_state_storage_account_name" {
  description = "Storage account holding platform tfstate"
  type        = string
}

variable "platform_state_container_name" {
  description = "Blob container for tfstate"
  type        = string
  default     = "tfstate"
}

variable "platform_state_key" {
  description = "State blob key for platform root (iac/TF)"
  type        = string
}

variable "common_tags" {
  description = "Base tags merged into edge resources"
  type        = map(string)
  default     = {}
}
