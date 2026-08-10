# Azure Service Connector (Microsoft.ServiceLinker) for ACA → data plane.
# Auth + env injection only. Does NOT deploy a Docker image or ACA revision.
# Private Endpoints live in modules/network (#552).
# Do not set vNetSolution=privateLink here — that would double-create PEs.
# BaseCoat: user-assigned MI, no connection-string secrets.
#
# properties.scope = name of an *existing* ACA template slot for env injection
# (live shell uses "app"). ServiceLinker defaults to "default" and fails with:
#   SourceResourceNotFound: Target container does not exist: 'default'.
# That is a linker property, not a request to build/push/run a container.
# Image deploys stay in the container release pipeline (not platform apply).

locals {
  service_connector_enabled = var.enable_service_connector
  # Existing ACA template slot name (env injection target only)
  aca_template_slot_name = "app"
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
      # Env-injection slot on existing ACA (not a Docker deploy)
      scope = local.aca_template_slot_name
      targetService = {
        type = "AzureResource"
        # Prefer SQL database resource id (account-only is weaker for SC)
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
      scope      = local.aca_template_slot_name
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
