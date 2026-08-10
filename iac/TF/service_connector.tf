# Azure Service Connector (Microsoft.ServiceLinker) for ACA → data plane.
# Auth + env injection only. Private Endpoints live in modules/network (#552).
# Do not set vNetSolution=privateLink here — that would double-create PEs.
# BaseCoat: user-assigned MI, no connection-string secrets.

locals {
  service_connector_enabled = var.enable_service_connector
}

# ACA → Cosmos DB (SQL API) via user-assigned managed identity
resource "azapi_resource" "sc_aca_cosmos" {
  count     = local.service_connector_enabled ? 1 : 0
  type      = "Microsoft.ServiceLinker/linkers@2022-11-01-preview"
  # ServiceLinker names: letters, digits, '.', '_' only (no hyphens) — Azure InvalidResourceName
  name      = "cosmos_uami"
  parent_id = azurerm_container_app.coecheck_aca.id

  body = {
    properties = {
      clientType = "nodejs"
      targetService = {
        type = "AzureResource"
        id   = module.cosmos_db.cosmos_db_id
      }
      authInfo = {
        authType       = "userAssignedIdentity"
        clientId       = module.security.user_assigned_identity_client_id
        subscriptionId = var.subscription_id
      }
      # PE already provisioned by module.network — do not let SC open public paths.
      publicNetworkSolution = {
        action = "optOut"
      }
    }
  }

  depends_on = [
    azurerm_container_app.coecheck_aca,
    module.cosmos_db,
    module.network,
  ]
}

# ACA → Storage (blob / static origin account) via user-assigned managed identity
resource "azapi_resource" "sc_aca_storage" {
  count     = local.service_connector_enabled ? 1 : 0
  type      = "Microsoft.ServiceLinker/linkers@2022-11-01-preview"
  # ServiceLinker names: letters, digits, '.', '_' only (no hyphens) — Azure InvalidResourceName
  name      = "storage_blob_uami"
  parent_id = azurerm_container_app.coecheck_aca.id

  body = {
    properties = {
      clientType = "nodejs"
      targetService = {
        type = "AzureResource"
        id   = azurerm_storage_account.managed_storage.id
      }
      authInfo = {
        authType       = "userAssignedIdentity"
        clientId       = module.security.user_assigned_identity_client_id
        subscriptionId = var.subscription_id
      }
      publicNetworkSolution = {
        action = "optOut"
      }
    }
  }

  depends_on = [
    azurerm_container_app.coecheck_aca,
    azurerm_storage_account.managed_storage,
    module.network,
  ]
}
