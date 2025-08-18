resource "azurerm_windows_web_app" "coecheck_app" {
  name                = var.app_service_name
  location            = var.location
  resource_group_name = var.resource_group_name
  service_plan_id     = var.app_service_plan_id

  app_settings = merge({
    "WEBSITE_NODE_DEFAULT_VERSION" = "~20"
    "WEBSITE_RUN_FROM_PACKAGE"     = "1"
    "AZURE_CLIENT_ID"              = var.managed_identity_client_id
  }, var.app_settings)

  # Use UserAssigned identity from the security module
  identity {
    type         = "UserAssigned"
    identity_ids = [var.user_assigned_identity_id]
  }

  site_config {
    always_on          = true
    http2_enabled      = true
    ftps_state         = "Disabled"
    websockets_enabled = true

    application_stack {
      node_version = "~20"
    }

    cors {
      allowed_origins     = var.cors_allowed_origins
      support_credentials = true
    }
  }
}
