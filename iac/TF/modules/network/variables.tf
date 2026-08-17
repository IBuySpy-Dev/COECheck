variable "name_suffix" {
  description = "Short suffix for PE names (e.g. app-env)"
  type        = string
}

variable "location" {
  type = string
}

variable "resource_group_name" {
  type = string
}

variable "vnet_name" {
  type    = string
  default = "vnet-nextrung-dev"
}

variable "vnet_address_space" {
  type    = list(string)
  default = ["10.20.0.0/16"]
}

variable "pe_subnet_name" {
  type    = string
  default = "snet-pe"
}

variable "pe_subnet_prefix" {
  type    = string
  default = "10.20.1.0/24"
}

variable "aca_subnet_name" {
  type    = string
  default = "snet-aca"
}

variable "aca_subnet_prefix" {
  description = "ACA infra subnet; /23 minimum for Consumption"
  type        = string
  default     = "10.20.2.0/23"
}

variable "app_service_subnet_name" {
  description = "App Service VNet-integration subnet (delegated to Microsoft.Web/serverFarms)"
  type        = string
  default     = "snet-appsvc"
}

variable "app_service_subnet_prefix" {
  description = "App Service VNet-integration subnet; /27 minimum for regional VNet integration"
  type        = string
  default     = "10.20.4.0/26"
}

variable "cosmos_account_id" {
  type = string
}

variable "storage_account_id" {
  type = string
}

variable "acr_id" {
  type = string
}

variable "enable_acr_private_endpoint" {
  description = "ACR PE requires Premium SKU"
  type        = bool
  default     = false
}

variable "tags" {
  type    = map(string)
  default = {}
}

variable "key_vault_id" {
  description = "Resource ID of the Key Vault to attach a private endpoint to. Empty string disables the PE (#767)."
  type        = string
  default     = ""
}

variable "app_configuration_id" {
  description = "Resource ID of the App Configuration store to attach a private endpoint to. Empty string disables the PE (#768)."
  type        = string
  default     = ""
}
