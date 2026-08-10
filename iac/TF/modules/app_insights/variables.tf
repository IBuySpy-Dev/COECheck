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

variable "tags" {
  description = "Tags for Application Insights"
  type        = map(string)
  default     = {}
}

variable "enable_login_failure_alerts" {
  description = "Create action group + metric alerts for login/auth failure signals (#316)"
  type        = bool
  default     = true
}

variable "alert_email_receivers" {
  description = "Email addresses for the ops action group (empty = group only, no email)"
  type        = list(string)
  default     = []
}

variable "availability_test_url" {
  description = "Public homepage URL for synthetic test (Front Door). Empty skips web test."
  type        = string
  default     = ""
}

variable "availability_geo_locations" {
  description = "Application Insights standard web test geo location IDs"
  type        = list(string)
  default = [
    "us-va-ash-azr",
    "us-fl-mia-edge",
    "emea-nl-ams-azr",
  ]
}

variable "failed_request_threshold_5m" {
  description = "Alert when failed request count exceeds this in 5 minutes"
  type        = number
  default     = 10
}

variable "exception_threshold_5m" {
  description = "Alert when exception count exceeds this in 5 minutes"
  type        = number
  default     = 5
}

variable "http_401_threshold_5m" {
  description = "Alert when HTTP 401 count exceeds this in 5 minutes"
  type        = number
  default     = 20
}

variable "http_403_threshold_5m" {
  description = "Alert when HTTP 403 count exceeds this in 5 minutes"
  type        = number
  default     = 20
}

variable "availability_percentage_threshold" {
  description = "Alert when availability percentage average falls below this"
  type        = number
  default     = 90
}
