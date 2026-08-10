variable "app_insights_name" {
  description = "Name of the Azure Application Insights component"
  type        = string
}

variable "location" {
  description = "Azure region for Application Insights"
  type        = string
}

variable "resource_group_name" {
  description = "Resource group for Application Insights"
  type        = string
}

variable "retention_in_days" {
  description = "Data retention in days for Application Insights"
  type        = number
  default     = 90
}

variable "sampling_percentage" {
  description = "Sampling percentage for Application Insights (100 = all telemetry)"
  type        = number
  default     = 100
}

variable "disable_ip_masking" {
  description = "When true, client IP is not masked in telemetry"
  type        = bool
  default     = false
}

variable "tags" {
  description = "Tags for Application Insights"
  type        = map(string)
  default     = {}
}
