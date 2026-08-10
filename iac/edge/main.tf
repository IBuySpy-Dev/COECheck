# Edge root — Front Door / DNS only. No app data plane resources.
# Enable creation with enable_front_door=true after platform state exists (wave W1).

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
  storage_web = try(
    trimsuffix(replace(data.terraform_remote_state.platform.outputs.managed_storage_url, "https://", ""), "/"),
    ""
  )
  storage_account_name = try(data.terraform_remote_state.platform.outputs.managed_storage_account_name, "")
}

check "platform_contract_when_fd_enabled" {
  assert {
    condition = !var.enable_front_door || (
      length(local.platform_rg) > 0 &&
      length(local.storage_web) > 0 &&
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

# W1 placeholder: profile + endpoint only. Origin group / route / WAF / custom domain = follow-up.

resource "azurerm_cdn_frontdoor_profile" "edge" {
  count = var.enable_front_door ? 1 : 0

  name                = var.front_door_name
  resource_group_name = local.platform_rg
  sku_name            = var.front_door_sku_name
  tags                = local.tags
}

resource "azurerm_cdn_frontdoor_endpoint" "edge" {
  count = var.enable_front_door ? 1 : 0

  name                     = var.front_door_endpoint_name
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.edge[0].id
  tags                     = local.tags
}
