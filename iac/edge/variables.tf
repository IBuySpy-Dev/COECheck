variable "subscription_id" {
  description = "Azure subscription ID for edge resources"
  type        = string
}

variable "tenant_id" {
  description = "Entra tenant ID (azuread provider / OIDC). Defaults unused when ARM_* set."
  type        = string
  default     = ""
}

variable "location" {
  description = "Fallback Azure region if platform remote state omits location (PE origin)"
  type        = string
  default     = "eastus2"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "application_name" {
  description = "Application name for tagging"
  type        = string
  default     = "nextrung"
}

variable "enable_front_door" {
  description = "When true, create Azure Front Door + origin/route resources (W1+)"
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
  description = "Optional custom domain (e.g. app.example.com). Empty skips custom domain (W3)."
  type        = string
  default     = ""
}

variable "private_origin" {
  description = "W4: Premium Private Link to platform storage. Requires Premium SKU + managed_storage_account_id."
  type        = bool
  default     = false
}

variable "enable_waf" {
  description = "Attach managed WAF policy to AFD endpoint (and custom domain when set)"
  type        = bool
  default     = true
}

variable "waf_mode" {
  description = "WAF mode: Detection or Prevention"
  type        = string
  default     = "Prevention"

  validation {
    condition     = contains(["Detection", "Prevention"], var.waf_mode)
    error_message = "waf_mode must be Detection or Prevention."
  }
}

variable "enable_api_route" {
  description = "W5: route /api/* (or api_patterns_to_match) to platform ACA hostname. Default true — required when spa_origin_backend=aca (default SPA origin uses the same ACA origin group)."
  type        = bool
  default     = true
}

variable "spa_origin_backend" {
  description = <<-EOT
    Where AFD default /* sends browser SPA traffic:
    - aca: single-origin fallback via stable ACA FQDN (required while storage $web is private/empty)
    - storage: Model B static website origin (requires populated $web + reachable origin)
    Default aca prevents edge apply from re-pointing /* at empty private storage (outage #562/#564).
  EOT
  type        = string
  default     = "aca"

  validation {
    condition     = contains(["aca", "storage"], var.spa_origin_backend)
    error_message = "spa_origin_backend must be aca or storage."
  }
}

variable "api_patterns_to_match" {
  description = "AFD path patterns for API origin group"
  type        = list(string)
  default     = ["/api/*"]
}

variable "api_health_path" {
  description = "Health probe path on ACA origin"
  type        = string
  default     = "/health"
}

variable "manage_entra_spa_redirects" {
  description = "When true (with FD), edge owns Entra SPA redirect URIs for public FE + localhost defaults"
  type        = bool
  default     = true
}

variable "spa_redirect_uris" {
  description = "Baseline SPA redirect URIs (localhost). Public FE URL is appended from AFD/custom domain."
  type        = list(string)
  default = [
    "http://localhost:3001/",
    "http://localhost:5173/",
  ]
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
