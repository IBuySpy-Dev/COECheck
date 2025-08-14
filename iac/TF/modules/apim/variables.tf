variable "apim_name" {
  description = "Name of the API Management service"
  type        = string
}

variable "location" {
  description = "Azure region for the API Management service"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the resource group"
  type        = string
}

variable "publisher_name" {
  description = "Publisher name for the API Management service"
  type        = string
  default     = "COECheck Admin"
}

variable "publisher_email" {
  description = "Publisher email for the API Management service"
  type        = string
}

variable "sku_name" {
  description = "SKU name for the API Management service"
  type        = string
  default     = "Developer_1"

  validation {
    condition     = can(regex("^(Developer_1|Basic_1|Basic_2|Standard_1|Standard_2|Premium_1|Premium_2|Premium_4|Premium_8|Premium_12|Consumption_0)$", var.sku_name))
    error_message = "SKU name must be a valid API Management SKU."
  }
}

variable "backend_url" {
  description = "Backend URL for the COECheck App Service"
  type        = string
}

variable "apim_gateway_url" {
  description = "API Management gateway URL"
  type        = string
}

variable "frontend_domain" {
  description = "Frontend domain for CORS policy"
  type        = string
}

variable "cdn_domain" {
  description = "CDN domain for CORS policy"
  type        = string
}

variable "api_name" {
  description = "Name of the API"
  type        = string
  default     = "coecheck-api"
}

variable "api_display_name" {
  description = "Display name of the API"
  type        = string
  default     = "COECheck API"
}

variable "api_description" {
  description = "Description of the API"
  type        = string
  default     = "COECheck Assessment API"
}

variable "api_title" {
  description = "Title of the API in OpenAPI spec"
  type        = string
  default     = "COECheck API"
}

variable "backend_name" {
  description = "Name of the backend"
  type        = string
  default     = "coecheck-backend"
}

variable "product_id" {
  description = "Product ID"
  type        = string
  default     = "coecheck-product"
}

variable "product_display_name" {
  description = "Product display name"
  type        = string
  default     = "COECheck Product"
}

variable "product_description" {
  description = "Product description"
  type        = string
  default     = "Product for COECheck application access"
}

variable "application_tag" {
  description = "Application tag for resources"
  type        = string
  default     = "COECheck"
}

variable "tags" {
  description = "A map of tags to assign to APIM resources"
  type        = map(string)
  default     = {}
}
