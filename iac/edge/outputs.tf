output "layer" {
  description = "Shearing layer identifier"
  value       = "edge"
}

output "front_door_enabled" {
  description = "Whether Front Door resources were requested"
  value       = var.enable_front_door
}

output "front_door_endpoint_host" {
  description = "Default AFD endpoint hostname (empty when FD disabled)"
  value       = var.enable_front_door ? azurerm_cdn_frontdoor_endpoint.edge[0].host_name : ""
}

output "static_site_url" {
  description = "Preferred public FE URL — custom domain when set, else AFD host, else empty"
  value = (
    var.custom_domain_host != "" ? "https://${var.custom_domain_host}" :
    var.enable_front_door ? "https://${azurerm_cdn_frontdoor_endpoint.edge[0].host_name}" :
    ""
  )
}

output "platform_storage_web_host" {
  description = "Origin host from platform remote state (may be private)"
  value       = local.storage_web
}

output "dns_validation_records" {
  description = "Placeholder map for external DNS operators (filled when custom domain resources exist)"
  value       = {}
}
