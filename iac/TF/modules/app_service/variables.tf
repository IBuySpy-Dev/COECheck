variable "app_service_name" {
  description = "Name of the Azure App Service"
  type        = string
}

variable "location" {
  description = "Azure region for the App Service"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
}

variable "app_service_plan_id" {
  description = "ID of the Azure App Service Plan"
  type        = string
}

variable "app_settings" {
  description = "Application settings for the App Service"
  type        = map(string)
  default     = {}
}

variable "cors_allowed_origins" {
  description = "List of origins to allow CORS for"
  type        = list(string)
  default     = ["*"]
}

variable "user_assigned_identity_id" {
  description = "ID of the user-assigned managed identity"
  type        = string
}

variable "managed_identity_client_id" {
  description = "Client ID of the user-assigned managed identity"
  type        = string
}

variable "virtual_network_subnet_id" {
  description = "Subnet ID for regional VNet integration (outbound to private endpoints). Empty string disables VNet integration."
  type        = string
  default     = ""
}
