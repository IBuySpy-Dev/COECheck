variable "resource_group_name" {
  description = "The resource group name to scope permissions to"
  type        = string
}

variable "subscription_id" {
  description = "The subscription ID"
  type        = string
}

variable "principal_id" {
  description = "The object ID of the principal (user or service principal) that needs permissions"
  type        = string
  default     = null
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}
