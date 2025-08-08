variable "app_insights_name" {
  description = "Name of the Azure Application Insights"
  type        = string
}

variable "location" {
  description = "Azure region for the Application Insights"
  type        = string
}

variable "resource_group_name" {
  description = "Name of the Azure Resource Group"
  type        = string
}

variable "tags" {
  description = "A map of tags to assign to the Application Insights resource"
  type        = map(string)
  default     = {}
}
