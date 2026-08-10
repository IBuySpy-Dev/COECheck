# Azure Service Connector (Microsoft.ServiceLinker) for ACA → data plane.
# Auth + env injection only. Private Endpoints live in modules/network (#552).
# Do not set vNetSolution=privateLink here — that would double-create PEs.
# BaseCoat: user-assigned MI, no connection-string secrets.
#
# scope MUST match the ACA template container name (main.tf → "app").
# ServiceLinker defaults scope to "default", which fails with:
#   SourceResourceNotFound: Target container does not exist: 'default'.
# Do not provision app/blob containers here — app data layout is later.

locals {
  service_connector_enabled = var.enable_service_connector
  # ACA template container name (azurerm_container_app.coecheck_aca)
  aca_container_name = "app"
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
      # Source-side ACA container (not Cosmos container / not blob container)
      scope = local.aca_container_name
      targetService = {
        type = "AzureResource"
        # Database resource — account-level target made SC assume container "default"
        id   = "${module.cosmos_db.cosmos_db_id}/sqlDatabases/${module.cosmos_db.cosmos_database_name}"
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

# ACA → Storage account (static origin / blob plane) via user-assigned managed identity.
# No blob container is created here — account-level target + ACA scope only.
resource "azapi_resource" "sc_aca_storage" {
  count     = local.service_connector_enabled ? 1 : 0
  type      = "Microsoft.ServiceLinker/linkers@2022-11-01-preview"
  # ServiceLinker names: letters, digits, '.', '_' only (no hyphens) — Azure InvalidResourceName
  name      = "storage_blob_uami"
  parent_id = azurerm_container_app.coecheck_aca.id

  body = {
    properties = {
      clientType = "nodejs"
      scope      = local.aca_container_name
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
