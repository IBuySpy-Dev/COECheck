variable "search_name" {
  description = "Name of the Azure Search Service"
  type        = string
}

variable "location" {
  description = "Azure region for the Search Service"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
}

variable "sku" {
  description = "SKU for the Azure Search Service"
  type        = string
  default     = "basic"
}

variable "tags" {
  description = "A map of tags to assign to the Azure Search Service"
  type        = map(string)
  default     = {}
}
