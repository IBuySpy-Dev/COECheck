resource "azurerm_linux_web_app" "coecheck_app" {
  name                = var.app_service_name
  location            = var.location
  resource_group_name = var.resource_group_name
  service_plan_id     = var.app_service_plan_id

  app_settings = merge({
    # Node.js Runtime Configuration for Linux
    # Zip model A (see #539 / PLATFORM_RUNBOOK): Run-From-Package mounts the zip
    # read-only. Oryx cannot npm-install into that mount — CI bakes prod node_modules.
    "WEBSITE_NODE_DEFAULT_VERSION"        = "22-lts"
    "WEBSITE_RUN_FROM_PACKAGE"            = "1"
    "SCM_DO_BUILD_DURING_DEPLOYMENT"      = "false"
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "false"

    # Working Directory and Startup Configuration
    "PROJECT"                   = "app"
    "WEBSITE_WEBDEPLOY_USE_SCM" = "true"

    # Managed Identity Configuration
    "AZURE_CLIENT_ID" = var.managed_identity_client_id

    # Performance and Debugging
    "WEBSITE_TIME_ZONE"          = "UTC"
    "WEBSITE_LOAD_CERTIFICATES"  = "*"
    "WEBSITE_LOCAL_CACHE_OPTION" = "Never"
  }, var.app_settings)

  # Use UserAssigned identity from the security module
  identity {
    type         = "UserAssigned"
    identity_ids = [var.user_assigned_identity_id]
  }

  # Regional VNet integration — required to reach Cosmos/Storage private
  # endpoints once public network access is disabled (#764). Empty string
  # (default) means no integration, matching pre-existing behavior when
  # private networking is not enabled.
  virtual_network_subnet_id = var.virtual_network_subnet_id != "" ? var.virtual_network_subnet_id : null

  # Enable detailed logging
  logs {
    detailed_error_messages = true
    failed_request_tracing  = true

    http_logs {
      file_system {
        retention_in_days = 7
        retention_in_mb   = 35
      }
    }

    application_logs {
      file_system_level = "Information"
    }
  }

  site_config {
    always_on          = true
    http2_enabled      = true
    ftps_state         = "Disabled"
    websockets_enabled = true
    # Route all outbound traffic (incl. Cosmos/Storage private-endpoint DNS
    # resolution) through the VNet integration once it is configured (#764).
    vnet_route_all_enabled = var.virtual_network_subnet_id != ""

    # Linux-specific application stack configuration
    application_stack {
      node_version = "22-lts"
    }

    cors {
      allowed_origins     = var.cors_allowed_origins
      support_credentials = true
    }
  }
}

# #670 — isolated staging slot for zip deploys; production swap only after slot health
resource "azurerm_linux_web_app_slot" "staging" {
  name           = "staging"
  app_service_id = azurerm_linux_web_app.coecheck_app.id

  # Inherit app settings from production so env/config parity holds for candidates
  app_settings = azurerm_linux_web_app.coecheck_app.app_settings

  identity {
    type         = "UserAssigned"
    identity_ids = [var.user_assigned_identity_id]
  }

  virtual_network_subnet_id = var.virtual_network_subnet_id != "" ? var.virtual_network_subnet_id : null

  site_config {
    always_on              = true
    http2_enabled          = true
    ftps_state             = "Disabled"
    websockets_enabled     = true
    vnet_route_all_enabled = var.virtual_network_subnet_id != ""

    application_stack {
      node_version = "22-lts"
    }

    cors {
      allowed_origins     = var.cors_allowed_origins
      support_credentials = true
    }
  }
}
