# Platform private networking — VNet, PE subnet, ACA infra subnet, Private DNS.
# PE + DNS only; auth/env injection is Service Connector (ServiceLinker) in root.
# ADR-003 / #552. No durable public FW allowlists.

resource "azurerm_virtual_network" "platform" {
  name                = var.vnet_name
  location            = var.location
  resource_group_name = var.resource_group_name
  address_space       = var.vnet_address_space
  tags                = var.tags
}

resource "azurerm_subnet" "private_endpoints" {
  name                 = var.pe_subnet_name
  resource_group_name  = var.resource_group_name
  virtual_network_name = azurerm_virtual_network.platform.name
  address_prefixes     = [var.pe_subnet_prefix]

  private_endpoint_network_policies = "Disabled"
}

# ACA environment infrastructure subnet (Microsoft.App/environments delegation).
# Must be /23 or larger for Consumption workload profile.
resource "azurerm_subnet" "aca" {
  name                 = var.aca_subnet_name
  resource_group_name  = var.resource_group_name
  virtual_network_name = azurerm_virtual_network.platform.name
  address_prefixes     = [var.aca_subnet_prefix]

  delegation {
    name = "aca-env"
    service_delegation {
      name = "Microsoft.App/environments"
      actions = [
        "Microsoft.Network/virtualNetworks/subnets/join/action",
      ]
    }
  }
}

# App Service regional VNet integration subnet (outbound only — reaches the
# Cosmos/Storage private endpoints in snet-pe). Delegated per Microsoft.Web docs.
# #764: App Service was omitted from #552's private-networking rollout, leaving
# it on the public path after the Cosmos DB firewall closed — this subnet fixes that.
resource "azurerm_subnet" "app_service" {
  name                 = var.app_service_subnet_name
  resource_group_name  = var.resource_group_name
  virtual_network_name = azurerm_virtual_network.platform.name
  address_prefixes     = [var.app_service_subnet_prefix]

  delegation {
    name = "app-service-delegation"
    service_delegation {
      name = "Microsoft.Web/serverFarms"
      actions = [
        "Microsoft.Network/virtualNetworks/subnets/action",
      ]
    }
  }
}

locals {
  private_dns_zones = {
    cosmos = "privatelink.documents.azure.com"
    blob   = "privatelink.blob.core.windows.net"
    web    = "privatelink.web.core.windows.net"
    acr    = "privatelink.azurecr.io"
    # #767 / #768 — required for App Service to resolve Key Vault references and
    # App Configuration lookups over the private path. Without these zones the
    # platform-side reference resolution falls back to public DNS and fails once
    # public network access is disabled on those stores.
    vault     = "privatelink.vaultcore.azure.net"
    appconfig = "privatelink.azconfig.io"
  }
}

resource "azurerm_private_dns_zone" "zones" {
  for_each            = local.private_dns_zones
  name                = each.value
  resource_group_name = var.resource_group_name
  tags                = var.tags
}

resource "azurerm_private_dns_zone_virtual_network_link" "links" {
  for_each             = local.private_dns_zones
  name                 = "link-${each.key}"
  private_dns_zone_id  = azurerm_private_dns_zone.zones[each.key].id
  virtual_network_id   = azurerm_virtual_network.platform.id
  registration_enabled = false
  tags                 = var.tags
}

resource "azurerm_private_endpoint" "cosmos" {
  name                = "pe-cosmos-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-cosmos"
    private_connection_resource_id = var.cosmos_account_id
    is_manual_connection           = false
    subresource_names              = ["Sql"]
  }

  private_dns_zone_group {
    name                 = "cosmos"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["cosmos"].id]
  }
}

resource "azurerm_private_endpoint" "storage_blob" {
  name                = "pe-st-blob-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-st-blob"
    private_connection_resource_id = var.storage_account_id
    is_manual_connection           = false
    subresource_names              = ["blob"]
  }

  private_dns_zone_group {
    name                 = "blob"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["blob"].id]
  }
}

# Static website origin ($web) — required for AFD Premium private origin (edge W4).
resource "azurerm_private_endpoint" "storage_web" {
  name                = "pe-st-web-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-st-web"
    private_connection_resource_id = var.storage_account_id
    is_manual_connection           = false
    subresource_names              = ["web"]
  }

  private_dns_zone_group {
    name                 = "web"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["web"].id]
  }
}

# ACR PE requires Premium SKU; gated by var.enable_acr_private_endpoint.
resource "azurerm_private_endpoint" "acr" {
  count               = var.enable_acr_private_endpoint ? 1 : 0
  name                = "pe-acr-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-acr"
    private_connection_resource_id = var.acr_id
    is_manual_connection           = false
    subresource_names              = ["registry"]
  }

  private_dns_zone_group {
    name                 = "acr"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["acr"].id]
  }
}

# Key Vault private endpoint (#767). Gated so the network module stays usable
# before the vault exists — avoids a create-order cycle on first apply.
resource "azurerm_private_endpoint" "key_vault" {
  count               = var.key_vault_id != "" ? 1 : 0
  name                = "pe-kv-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-kv"
    private_connection_resource_id = var.key_vault_id
    is_manual_connection           = false
    subresource_names              = ["vault"]
  }

  private_dns_zone_group {
    name                 = "vault"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["vault"].id]
  }
}

# App Configuration private endpoint (#768).
resource "azurerm_private_endpoint" "app_configuration" {
  count               = var.app_configuration_id != "" ? 1 : 0
  name                = "pe-appcs-${var.name_suffix}"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = azurerm_subnet.private_endpoints.id
  tags                = var.tags

  private_service_connection {
    name                           = "psc-appcs"
    private_connection_resource_id = var.app_configuration_id
    is_manual_connection           = false
    subresource_names              = ["configurationStores"]
  }

  private_dns_zone_group {
    name                 = "appconfig"
    private_dns_zone_ids = [azurerm_private_dns_zone.zones["appconfig"].id]
  }
}
