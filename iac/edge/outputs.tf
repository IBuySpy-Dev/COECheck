output "layer" {
  description = "Shearing layer identifier"
  value       = "edge"
}

output "front_door_enabled" {
  description = "Whether Front Door resources were requested"
  value       = var.enable_front_door
}

output "front_door_profile_id" {
  description = "AFD profile resource id"
  value       = var.enable_front_door ? azurerm_cdn_frontdoor_profile.edge[0].id : ""
}

output "front_door_endpoint_host" {
  description = "Default AFD endpoint hostname (empty when FD disabled)"
  value       = var.enable_front_door ? azurerm_cdn_frontdoor_endpoint.edge[0].host_name : ""
}

output "static_site_url" {
  description = "Preferred public FE URL — custom domain when set, else AFD host, else empty"
  value       = local.public_fe_url
}

output "platform_storage_web_host" {
  description = "Origin host from platform remote state (may be private)"
  value       = local.storage_web_host
}

output "private_origin_enabled" {
  description = "Whether Premium PE origin was requested"
  value       = var.private_origin
}

output "api_route_enabled" {
  description = "Whether /api route to ACA is enabled"
  value       = var.enable_api_route
}

output "api_origin_host" {
  description = "ACA hostname used for API origin (empty if disabled)"
  value       = var.enable_api_route ? local.aca_hostname_clean : ""
}

output "spa_origin_backend" {
  description = "AFD default /* backend: aca (single-origin fallback) or storage (Model B)"
  value       = var.spa_origin_backend
}

output "dns_validation_records" {
  description = "TXT validation for custom domain (external DNS operators)"
  value = var.enable_front_door && var.custom_domain_host != "" ? {
    (var.custom_domain_host) = {
      name  = join(".", ["_dnsauth", var.custom_domain_host])
      type  = "TXT"
      value = try(azurerm_cdn_frontdoor_custom_domain.edge[0].validation_token, "")
    }
  } : {}
}

output "custom_domain_host" {
  description = "Configured custom domain or empty"
  value       = var.custom_domain_host
}

output "spa_redirect_uris" {
  description = "Entra SPA redirect URIs managed by edge (non-secret)"
  value       = var.manage_entra_spa_redirects ? local.spa_redirect_uris_effective : []
}

output "app_client_id" {
  description = "Entra app (client) id from platform remote state — re-published for GH secret sync"
  value       = local.app_client_id
}

output "waf_enabled" {
  description = "Whether WAF security policy is attached"
  value       = var.enable_front_door && var.enable_waf
}
