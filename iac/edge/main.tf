# Edge root — Front Door / WAF / DNS / Entra SPA public redirects.
# Platform (iac/TF) owns private origin storage + ACA. Edge is the only public door.
# Waves: W1 origin/route | W3 custom domain | W4 private origin | W5 /api → ACA | Entra SPA in entra.tf

data "terraform_remote_state" "platform" {
  backend = "azurerm"

  config = {
    resource_group_name  = var.platform_state_resource_group_name
    storage_account_name = var.platform_state_storage_account_name
    container_name       = var.platform_state_container_name
    key                  = var.platform_state_key
    use_azuread_auth     = true
  }
}

locals {
  tags = merge(var.common_tags, {
    Environment = var.environment
    Application = var.application_name
    Layer       = "edge"
    Purpose     = "Front-Door-Ingress"
  })

  platform_rg = try(data.terraform_remote_state.platform.outputs.resource_group_name, "")
  platform_location = try(
    data.terraform_remote_state.platform.outputs.location,
    var.location
  )

  storage_web_host = try(
    trimsuffix(replace(data.terraform_remote_state.platform.outputs.managed_storage_url, "https://", ""), "/"),
    ""
  )
  storage_account_name = try(data.terraform_remote_state.platform.outputs.managed_storage_account_name, "")
  storage_account_id = try(
    data.terraform_remote_state.platform.outputs.managed_storage_account_id,
    ""
  )

  aca_hostname = try(
    coalesce(
      try(data.terraform_remote_state.platform.outputs.aca_app_hostname, ""),
      replace(try(data.terraform_remote_state.platform.outputs.aca_app_url, ""), "https://", "")
    ),
    ""
  )
  # Prefer stable ingress FQDN. If platform still exports a revision host
  # (name--rev.env.azurecontainerapps.io), strip the --revision segment.
  aca_hostname_raw = trimsuffix(replace(local.aca_hostname, "https://", ""), "/")
  aca_hostname_clean = (
    length(local.aca_hostname_raw) == 0 ? "" :
    can(regex("--", local.aca_hostname_raw)) ? replace(local.aca_hostname_raw, "/--[^.]+/", "") :
    local.aca_hostname_raw
  )

  app_service_url_raw = try(data.terraform_remote_state.platform.outputs.app_service_url, "")
  app_service_origin = (
    length(local.app_service_url_raw) == 0 ? "" :
    startswith(local.app_service_url_raw, "https://") ? trimsuffix(local.app_service_url_raw, "/") :
    "https://${trimsuffix(local.app_service_url_raw, "/")}"
  )

  app_application_id = try(data.terraform_remote_state.platform.outputs.app_application_id, "")
  app_client_id      = try(data.terraform_remote_state.platform.outputs.app_client_id, "")

  fd_enabled = var.enable_front_door

  public_fe_url = (
    var.custom_domain_host != "" ? "https://${var.custom_domain_host}" :
    local.fd_enabled ? "https://${azurerm_cdn_frontdoor_endpoint.edge[0].host_name}" :
    ""
  )

  # Public browser origins that host the SPA/API UI (not only AFD).
  # localhost stays in var.spa_redirect_uris for local dev/test.
  spa_redirect_uris_effective = distinct(compact(concat(
    var.spa_redirect_uris,
    local.public_fe_url != "" ? ["${trimsuffix(local.public_fe_url, "/")}/"] : [],
    local.fd_enabled ? ["https://${azurerm_cdn_frontdoor_endpoint.edge[0].host_name}/"] : [],
    length(local.aca_hostname_clean) > 0 ? ["https://${local.aca_hostname_clean}/"] : [],
    length(local.app_service_origin) > 0 ? ["${local.app_service_origin}/"] : []
  )))
}

check "platform_contract_when_fd_enabled" {
  assert {
    condition = !var.enable_front_door || (
      length(local.platform_rg) > 0 &&
      length(local.storage_web_host) > 0 &&
      length(local.storage_account_name) > 0
    )
    error_message = "enable_front_door=true requires platform remote state outputs: resource_group_name, managed_storage_url, managed_storage_account_name."
  }
}

check "private_origin_requires_premium" {
  assert {
    condition     = !var.private_origin || var.front_door_sku_name == "Premium_AzureFrontDoor"
    error_message = "private_origin=true requires front_door_sku_name=Premium_AzureFrontDoor (W4)."
  }
}

check "private_origin_needs_storage_id" {
  assert {
    condition     = !var.private_origin || length(local.storage_account_id) > 0
    error_message = "private_origin=true requires platform output managed_storage_account_id."
  }
}

check "api_route_needs_aca_host" {
  assert {
    condition     = !var.enable_api_route || length(local.aca_hostname_clean) > 0
    error_message = "enable_api_route=true requires platform aca_app_hostname or aca_app_url."
  }
}

check "spa_aca_needs_api_origin" {
  assert {
    condition = !var.enable_front_door || var.spa_origin_backend != "aca" || (
      var.enable_api_route && length(local.aca_hostname_clean) > 0
    )
    error_message = "spa_origin_backend=aca requires enable_api_route=true and a stable platform ACA hostname (not a revision FQDN)."
  }
}

# Entra SPA: when manage_entra_spa_redirects=true but app_application_id is empty
# (platform state pre-contract), azuread_application_redirect_uris count stays 0.
# Apply platform first after edge contract outputs land, then re-apply edge.

resource "azurerm_cdn_frontdoor_profile" "edge" {
  count               = local.fd_enabled ? 1 : 0
  name                = var.front_door_name
  resource_group_name = local.platform_rg
  sku_name            = var.front_door_sku_name
  tags                = local.tags
}

resource "azurerm_cdn_frontdoor_endpoint" "edge" {
  count                    = local.fd_enabled ? 1 : 0
  name                     = var.front_door_endpoint_name
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id
  enabled                  = true
  tags                     = local.tags
}

resource "azurerm_cdn_frontdoor_origin_group" "static" {
  count                    = local.fd_enabled ? 1 : 0
  name                     = "og-static-web"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id
  session_affinity_enabled = false

  load_balancing {
    additional_latency_in_milliseconds = 50
    sample_size                        = 4
    successful_samples_required        = 3
  }

  health_probe {
    interval_in_seconds = 100
    path                = "/"
    protocol            = "Https"
    request_type        = "HEAD"
  }
}

resource "azurerm_cdn_frontdoor_origin" "static" {
  count                          = local.fd_enabled ? 1 : 0
  name                           = "origin-static-web"
  cdn_frontdoor_origin_group_id  = azurerm_cdn_frontdoor_origin_group.static[0].id
  # Keep storage origin defined for Model B cutover; disable while SPA is served from ACA.
  enabled                        = var.spa_origin_backend == "storage"
  certificate_name_check_enabled = true
  host_name                      = local.storage_web_host
  http_port                      = 80
  https_port                     = 443
  origin_host_header             = local.storage_web_host
  priority                       = 1
  weight                         = 1000

  dynamic "private_link" {
    for_each = var.private_origin && var.spa_origin_backend == "storage" ? [1] : []
    content {
      request_message        = "Allow Azure Front Door private origin to static storage"
      target_type            = "blob"
      location               = local.platform_location
      private_link_target_id = local.storage_account_id
    }
  }
}

# Default /* — ACA single-origin fallback (outage recovery) or Model B storage.
# Uses stable platform ACA hostname via og-api-aca when spa_origin_backend=aca.
resource "azurerm_cdn_frontdoor_route" "static_default" {
  count                         = local.fd_enabled ? 1 : 0
  name                          = "route-static-default"
  cdn_frontdoor_endpoint_id     = azurerm_cdn_frontdoor_endpoint.edge[0].id
  cdn_frontdoor_origin_group_id = (
    var.spa_origin_backend == "aca"
    ? azurerm_cdn_frontdoor_origin_group.api[0].id
    : azurerm_cdn_frontdoor_origin_group.static[0].id
  )
  cdn_frontdoor_origin_ids = (
    var.spa_origin_backend == "aca"
    ? [azurerm_cdn_frontdoor_origin.api[0].id]
    : [azurerm_cdn_frontdoor_origin.static[0].id]
  )
  enabled                = true
  forwarding_protocol    = "HttpsOnly"
  https_redirect_enabled = true
  patterns_to_match      = ["/*"]
  supported_protocols    = ["Http", "Https"]
  link_to_default_domain = true

  cdn_frontdoor_custom_domain_ids = var.custom_domain_host != "" ? [
    azurerm_cdn_frontdoor_custom_domain.edge[0].id
  ] : []
}

resource "azurerm_cdn_frontdoor_custom_domain" "edge" {
  count                    = local.fd_enabled && var.custom_domain_host != "" ? 1 : 0
  name                     = replace(var.custom_domain_host, ".", "-")
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id
  host_name                = var.custom_domain_host

  tls {
    certificate_type = "ManagedCertificate"
  }
}


resource "azurerm_cdn_frontdoor_firewall_policy" "edge" {
  count                             = local.fd_enabled && var.enable_waf ? 1 : 0
  name                              = replace("waf${var.application_name}${var.environment}", "-", "")
  resource_group_name               = local.platform_rg
  sku_name                          = var.front_door_sku_name
  enabled                           = true
  mode                              = var.waf_mode
  custom_block_response_status_code = 403
  tags                              = local.tags

  # Managed rule sets require Premium_AzureFrontDoor (provider validates).
  # Standard SKU still gets a WAF policy shell (custom rules / mode); MRS only on Premium.
  dynamic "managed_rule" {
    for_each = var.front_door_sku_name == "Premium_AzureFrontDoor" ? [
      { type = "Microsoft_DefaultRuleSet", version = "2.1", action = "Block" },
      { type = "Microsoft_BotManagerRuleSet", version = "1.0", action = "Block" },
    ] : []
    content {
      type    = managed_rule.value.type
      version = managed_rule.value.version
      action  = managed_rule.value.action
    }
  }
}

resource "azurerm_cdn_frontdoor_security_policy" "edge" {
  count                    = local.fd_enabled && var.enable_waf ? 1 : 0
  name                     = "secpol-${var.application_name}-${var.environment}"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id

  security_policies {
    firewall {
      cdn_frontdoor_firewall_policy_id = azurerm_cdn_frontdoor_firewall_policy.edge[0].id

      association {
        domain {
          cdn_frontdoor_domain_id = azurerm_cdn_frontdoor_endpoint.edge[0].id
        }

        dynamic "domain" {
          for_each = var.custom_domain_host != "" ? [1] : []
          content {
            cdn_frontdoor_domain_id = azurerm_cdn_frontdoor_custom_domain.edge[0].id
          }
        }

        patterns_to_match = ["/*"]
      }
    }
  }
}

resource "azurerm_cdn_frontdoor_origin_group" "api" {
  count                    = local.fd_enabled && var.enable_api_route ? 1 : 0
  name                     = "og-api-aca"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id
  session_affinity_enabled = false

  load_balancing {
    additional_latency_in_milliseconds = 50
    sample_size                        = 4
    successful_samples_required        = 3
  }

  health_probe {
    interval_in_seconds = 100
    path                = var.api_health_path
    protocol            = "Https"
    request_type        = "GET"
  }
}

resource "azurerm_cdn_frontdoor_origin" "api" {
  count                          = local.fd_enabled && var.enable_api_route ? 1 : 0
  name                           = "origin-api-aca"
  cdn_frontdoor_origin_group_id  = azurerm_cdn_frontdoor_origin_group.api[0].id
  enabled                        = true
  certificate_name_check_enabled = true
  host_name                      = local.aca_hostname_clean
  http_port                      = 80
  https_port                     = 443
  origin_host_header             = local.aca_hostname_clean
  priority                       = 1
  weight                         = 1000
}

resource "azurerm_cdn_frontdoor_route" "api" {
  count                         = local.fd_enabled && var.enable_api_route ? 1 : 0
  name                          = "route-api-aca"
  cdn_frontdoor_endpoint_id     = azurerm_cdn_frontdoor_endpoint.edge[0].id
  cdn_frontdoor_origin_group_id = azurerm_cdn_frontdoor_origin_group.api[0].id
  cdn_frontdoor_origin_ids      = [azurerm_cdn_frontdoor_origin.api[0].id]
  enabled                       = true
  forwarding_protocol           = "HttpsOnly"
  https_redirect_enabled        = true
  patterns_to_match             = var.api_patterns_to_match
  supported_protocols           = ["Http", "Https"]
  link_to_default_domain        = true

  cdn_frontdoor_custom_domain_ids = var.custom_domain_host != "" ? [
    azurerm_cdn_frontdoor_custom_domain.edge[0].id
  ] : []
}

