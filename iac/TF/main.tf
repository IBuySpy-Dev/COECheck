# Get current client configuration
data "azurerm_client_config" "current" {}

# Local values for computed/derived names, URLs, and tags.
# Azure resource names: local.names from naming.tf (CAF generation + optional overrides).
locals {
  # Prefer live primary web endpoint (region suffix e.g. z20) over hard-coded z1.
  storage_web_endpoint = trimsuffix(replace(azurerm_storage_account.managed_storage.primary_web_endpoint, "https://", ""), "/")
  # Public FE URL is edge-owned (iac/edge). Platform only knows origin storage host.
  cdn_endpoint_url  = local.names.cdn_endpoint != "" ? "${local.names.cdn_endpoint}.azureedge.net" : ""
  storage_https_url = "https://${local.storage_web_endpoint}"
  # Optional legacy/override URL for App Service CORS until edge STATIC_SITE_URL is wired as input.
  cdn_https_url = local.cdn_endpoint_url != "" ? "https://${local.cdn_endpoint_url}" : local.storage_https_url

  derived_load_test_name = local.names.load_test

  # Global deployment identifier for consistent resource naming
  deployment_id = substr(replace(lower(local.names.resource_group), "/[^a-z0-9]/", ""), 0, 8)

  # Consistent tagging strategy across all resources
  common_tags = merge(var.common_tags, {
    Environment = local.env
    Application = local.workload
  })

  # Resource-specific tag overrides
  storage_tags = merge(local.common_tags, {
    Purpose = "Static-Web-Storage"
  })

  cosmos_tags = merge(local.common_tags, {
    Purpose = "Document-Database"
  })

  app_service_tags = merge(local.common_tags, {
    Purpose = "Web-Application"
  })

  app_service_plan_tags = merge(local.common_tags, {
    Purpose = "App-Service-Plan"
  })

  cdn_tags = merge(local.common_tags, {
    Purpose = "Content-Delivery"
  })
}

module "resource_group" {
  source = "./modules/resource_group"

  resource_group_name = local.names.resource_group
  location            = var.location
  tags                = local.common_tags
}

module "app_insights" {
  source = "./modules/app_insights"

  app_insights_name   = local.names.app_insights
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  tags = merge(local.common_tags, {
    Purpose = "Application-Insights"
  })

  # Login failure monitoring (#316) — receivers + public URL via tfvars / TF_VAR
  enable_login_failure_alerts       = var.enable_login_failure_alerts
  alert_email_receivers             = var.alert_email_receivers
  availability_test_url             = var.availability_test_url
  availability_geo_locations        = var.availability_geo_locations
  failed_request_threshold_5m       = var.failed_request_threshold_5m
  exception_threshold_5m            = var.exception_threshold_5m
  http_401_threshold_5m             = var.http_401_threshold_5m
  http_403_threshold_5m             = var.http_403_threshold_5m
  availability_percentage_threshold = var.availability_percentage_threshold
}

module "azure_search" {
  count  = var.deploy_azure_search ? 1 : 0
  source = "./modules/azure_search"

  search_name         = local.names.search
  location            = coalesce(var.azure_search_location, var.location)
  resource_group_name = module.resource_group.resource_group_name
  sku                 = var.azure_search_sku
  tags = merge(local.common_tags, {
    Purpose = "Search-Service"
  })
}

# Static website ORIGIN (Frontend Model B) — platform layer keeps storage private.
# Public browser entry is Azure Front Door in iac/edge (ADR-003 / #543), not this account.
# RBAC-only data plane (no shared keys). No durable IP allowlists.
resource "azurerm_storage_account" "managed_storage" {
  name                     = local.names.managed_storage_account
  resource_group_name      = module.resource_group.resource_group_name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  account_kind             = "StorageV2"
  min_tls_version          = "TLS1_2"
  # Enforce MI/RBAC only: disallow shared key access
  shared_access_key_enabled       = false
  public_network_access_enabled   = false
  allow_nested_items_to_be_public = false

  network_rules {
    default_action = "Deny"
    ip_rules       = var.storage_allowed_ip_ranges
    bypass         = ["AzureServices"]
  }

  tags = local.storage_tags
}

# Enable static website hosting for the storage account
resource "azurerm_storage_account_static_website" "static_website" {
  storage_account_id = azurerm_storage_account.managed_storage.id
  index_document     = "index.html"
  error_404_document = "index.html"
}

# Storage Blob Data Contributor for the app/OIDC SP: single assignment only
# (see azurerm_role_assignment.storage_blob_contributor_oidc below).
# Do not add a second identical principal/role/scope — Azure returns 409 RoleAssignmentExists (#547).

# Classic azurerm_cdn_* removed from platform (ADR-003 / #543).
# Public ingress: iac/edge (Azure Front Door). If state still has CDN resources,
# run one platform apply after this change to destroy them (deploy_cdn must be false).

module "cosmos_db" {
  source = "./modules/cosmos_db"

  cosmos_db_account_name            = local.names.cosmos_account
  location                          = var.location
  resource_group_name               = module.resource_group.resource_group_name
  database_name                     = local.names.cosmos_database
  containers                        = coalesce(var.cosmos_containers, local.app_cosmos_containers)
  app_managed_identity_principal_id = module.security.user_assigned_identity_principal_id
  current_user_principal_id         = data.azurerm_client_config.current.object_id
  allowed_ip_ranges                 = var.cosmos_allowed_ip_ranges
  # Close public data plane when PE + ACA VNet are on (#552)
  public_network_access_enabled = !var.enable_private_networking
  create_custom_role            = true # <-- create the Cosmos DB SQL role definition
  create_role_assignments       = true
  existing_custom_role_id       = ""
}

# -------------------------
# Private networking (PE + DNS + ACA subnet) — #552 / ADR-003
# PE owns connectivity; Service Connector owns auth/env (service_connector.tf).
# -------------------------
module "network" {
  count  = var.enable_private_networking ? 1 : 0
  source = "./modules/network"

  name_suffix         = local.names.name_suffix
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  vnet_name           = local.names.vnet
  vnet_address_space  = var.vnet_address_space
  pe_subnet_prefix    = var.pe_subnet_prefix
  aca_subnet_prefix   = var.aca_subnet_prefix

  cosmos_account_id  = module.cosmos_db.cosmos_db_id
  storage_account_id = azurerm_storage_account.managed_storage.id
  acr_id             = azurerm_container_registry.acr.id
  # ACR PE requires Premium SKU
  enable_acr_private_endpoint = lower(var.acr_sku) == "premium"

  tags = merge(local.common_tags, { Purpose = "Private-Networking" })

  depends_on = [
    module.cosmos_db,
    azurerm_storage_account.managed_storage,
    azurerm_container_registry.acr,
  ]
}

# Add security module
module "security" {
  source = "./modules/security"

  resource_group_name = module.resource_group.resource_group_name
  location            = var.location
  app_name            = local.names.app_service
  deployment_id       = local.deployment_id
  # MSAL.js redirect URI: app root, NOT App Service Easy Auth callback
  app_service_callback_url = "https://${local.names.app_service}.azurewebsites.net"
  storage_account_id       = azurerm_storage_account.managed_storage.id
  search_service_id        = var.deploy_azure_search ? module.azure_search[0].id : ""
  enable_search_rbac       = var.deploy_azure_search
  tags                     = local.common_tags
  additional_redirect_uris = var.additional_redirect_uris
  # SPA redirect URIs moved to iac/edge (Front Door public URL lifecycle). ADR-003.
  # Keep var for backward-compat docs only; platform no longer attaches SPA block.
  spa_redirect_uris = []
  # #604: admin/user Entra groups → app roles (Assessment.Admin / Assessment.Reader)
  create_app_role_assignments = var.create_app_role_assignments
}

# Azure Container Registry (for containerized deployment pipelines)
# Admin account disabled (#446) — push via OIDC AcrPush, pull via app MI AcrPull.
resource "azurerm_container_registry" "acr" {
  name                = local.names.acr
  resource_group_name = module.resource_group.resource_group_name
  location            = var.location
  sku                 = var.acr_sku
  admin_enabled       = var.acr_admin_enabled # validated false

  tags = merge(local.common_tags, { Purpose = "Container-Registry" })
}

# Allow the user-assigned identity (web app) to pull from ACR, if enabled
resource "azurerm_role_assignment" "acr_pull_mi" {
  count                = var.assign_acr_pull_to_webapp ? 1 : 0
  scope                = azurerm_container_registry.acr.id
  role_definition_name = "AcrPull"
  principal_id         = module.security.user_assigned_identity_principal_id
}

# Assign AcrPush to the dedicated GitHub Actions OIDC deploy SP (#445)
resource "azurerm_role_assignment" "acr_push_app_sp" {
  count                = var.enable_github_oidc ? 1 : 0
  scope                = azurerm_container_registry.acr.id
  role_definition_name = "AcrPush"
  principal_id         = azuread_service_principal.github_actions[0].object_id
}

# Deploy SP: upload to $web and static assets (--auth-mode login, workflow 22).
# One assignment only for this principal+role+scope (duplicate resource removed in #547).
resource "azurerm_role_assignment" "storage_blob_contributor_oidc" {
  count                = var.enable_github_oidc ? 1 : 0
  scope                = azurerm_storage_account.managed_storage.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azuread_service_principal.github_actions[0].object_id
}

# Allow the current user to upload static assets to Storage (for manual deployment)
resource "azurerm_role_assignment" "storage_blob_contributor_user" {
  scope                = azurerm_storage_account.managed_storage.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = data.azurerm_client_config.current.object_id
}

# OIDC deploy identity, FICs, RG Owner, optional sub Contributor + directory role: github_oidc.tf (#445)

# App Service Plan module
module "app_service_plan" {
  source = "./modules/app_service_plan"

  app_service_plan_name = local.names.app_service_plan
  location              = var.location
  resource_group_name   = module.resource_group.resource_group_name
  sku_name              = var.app_service_plan_sku
}

# App Service module
module "app_service" {
  source = "./modules/app_service"

  app_service_name    = local.names.app_service
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  app_service_plan_id = module.app_service_plan.app_service_plan_id

  # Added user-assigned identity parameters - these depend on the security module
  # so there's a dependency between the modules
  user_assigned_identity_id  = module.security.user_assigned_identity_id
  managed_identity_client_id = module.security.user_assigned_identity_client_id

  # #764: without this, App Service falls back to the public path when Cosmos DB
  # public network access is disabled — root cause of the dashboard 500 outage.
  virtual_network_subnet_id = var.enable_private_networking ? module.network[0].app_service_subnet_id : ""

  app_settings = {
    # Node.js Runtime and Build Configuration
    "WEBSITE_NODE_DEFAULT_VERSION"        = "~22"
    "WEBSITE_RUN_FROM_PACKAGE"            = "1"
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "false"
    # Must stay "false" while WEBSITE_RUN_FROM_PACKAGE=1. Oryx cannot build
    # into the read-only run-from-package mount; see PLATFORM_RUNBOOK.md.
    # The deployment zip already ships production node_modules (20-build-zip.yml).
    "SCM_DO_BUILD_DURING_DEPLOYMENT" = "false"

    # Working Directory Configuration
    "PROJECT"                   = "app"
    "WEBSITE_WEBDEPLOY_USE_SCM" = "true"

    # Azure AD Authentication (using names expected by the application)
    "AAD_CLIENT_ID"     = module.security.app_client_id
    "AAD_CLIENT_SECRET" = module.security.app_client_secret
    "AAD_TENANT_ID"     = var.tenant_id

    # Cosmos DB Configuration with Managed Identity
    "USE_MANAGED_IDENTITY" = "true"
    "COSMOS_DB_ENDPOINT"   = module.cosmos_db.cosmos_db_endpoint
    "COSMOS_DB_DATABASE"   = module.cosmos_db.cosmos_database_name
    "NODE_ENV"             = "production"

    # Azure Search Configuration (Managed Identity/RBAC only)
    "AZURE_SEARCH_NAME" = var.deploy_azure_search ? module.azure_search[0].search_service_name : ""

    # Application Insights (prefer connection string; keep ikey for backward compat)
    "APPLICATIONINSIGHTS_CONNECTION_STRING" = module.app_insights.connection_string
    "APPINSIGHTS_INSTRUMENTATIONKEY"        = module.app_insights.instrumentation_key
    "APPINSIGHTS_CLOUD_ROLE_NAME"           = local.names.app_service

    # Enhanced Logging and Performance Configuration
    "LOG_LEVEL"         = "info"
    "WEBSITE_TIME_ZONE" = "UTC"
  }

  cors_allowed_origins = [
    local.storage_https_url,
    local.cdn_https_url
  ]
}

# Grant the GitHub OIDC deploy SP permissions to manage the Web App
# (RG Owner already covers this; keep explicit assignment for clarity / least surprise)
resource "azurerm_role_assignment" "webapp_contributor_app_sp" {
  count                = var.enable_github_oidc ? 1 : 0
  scope                = module.app_service.app_service_id
  role_definition_name = "Contributor"
  principal_id         = azuread_service_principal.github_actions[0].object_id
}

# Azure Load Testing resource for frontend performance tests
resource "azurerm_load_test" "frontend" {
  name                = local.derived_load_test_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name

  tags = merge(local.common_tags, { Purpose = "Load-Testing" })
}

# API Management module (deploy separately after core infra is up)
module "apim" {
  count  = var.deploy_apim ? 1 : 0
  source = "./modules/apim"

  apim_name           = local.names.apim
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  publisher_email     = var.apim_publisher_email
  sku_name            = var.apim_sku_name

  backend_url      = "https://${module.app_service.app_service_default_hostname}"
  apim_gateway_url = "${local.names.apim}.azure-api.net"
  frontend_domain  = local.storage_web_endpoint
  cdn_domain       = "" # public FE host is iac/edge; do not invent classic CDN FQDN here

  tags = merge(local.common_tags, {
    Purpose = "API-Management"
  })
}

# -------------------------
# Azure Container Apps (ACA)
# -------------------------

# Create Log Analytics workspace for Container App Environment monitoring
resource "azurerm_log_analytics_workspace" "aca_logs" {
  name                = local.names.log_analytics
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  sku                 = "PerGB2018"
  retention_in_days   = 30

  tags = merge(local.common_tags, { Purpose = "Container-Apps-Logs" })
}

resource "azurerm_container_app_environment" "coecheck_acae" {
  name                = local.names.aca_environment
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name

  # azurerm 5.x: workspace id is only valid when destination is log-analytics
  logs_destination           = "log-analytics"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.aca_logs.id

  # VNet-integrate ACA so PE-backed Cosmos/Storage resolve via Private DNS (#552).
  # Enabling this on an existing env typically forces replacement — plan carefully.
  infrastructure_subnet_id = try(module.network[0].aca_infrastructure_subnet_id, null)

  tags = merge(local.common_tags, { Purpose = "Container-Apps-Env" })

  depends_on = [module.network]
}

resource "azurerm_container_app" "coecheck_aca" {
  name                         = local.names.aca_app
  container_app_environment_id = azurerm_container_app_environment.coecheck_acae.id
  resource_group_name          = module.resource_group.resource_group_name
  revision_mode                = "Single"

  # Use user-assigned managed identity for all access (ACR pulls, data-plane auth)
  identity {
    type         = "UserAssigned"
    identity_ids = [module.security.user_assigned_identity_id]
  }

  registry {
    server = azurerm_container_registry.acr.login_server
    # Instruct ACA to use the user-assigned identity for ACR authentication (no admin keys)
    # Provide the resource ID of the user-assigned identity
    identity = module.security.user_assigned_identity_id
  }

  template {
    # Warm-path latency (#607): default min_replicas=1 avoids scale-to-zero cold starts
    # on FD → ACA. Release pipelines still own image tags; see lifecycle ignore_changes.
    min_replicas = var.aca_min_replicas
    max_replicas = var.aca_max_replicas

    container {
      name   = "app"
      image  = "${azurerm_container_registry.acr.login_server}/${var.aca_image_repository}:${var.aca_image_tag}"
      cpu    = var.aca_cpu
      memory = var.aca_memory
      # Surface MI client ID for SDKs that accept explicit client ID (optional but helpful)
      env {
        name  = "AZURE_CLIENT_ID"
        value = module.security.user_assigned_identity_client_id
      }
      # Application configuration required by the Node app
      env {
        name  = "COSMOS_DB_ENDPOINT"
        value = module.cosmos_db.cosmos_db_endpoint
      }
      env {
        name  = "COSMOS_DB_DATABASE"
        value = module.cosmos_db.cosmos_database_name
      }
      env {
        name  = "USE_MANAGED_IDENTITY"
        value = "true"
      }
      env {
        name  = "AAD_CLIENT_ID"
        value = module.security.app_client_id
      }
      env {
        name  = "AAD_TENANT_ID"
        value = var.tenant_id
      }
      # Application Insights — same component as App Service (module.app_insights).
      # Prefer connection string; IK kept for SPA /api/v1/environment surface.
      env {
        name  = "APPLICATIONINSIGHTS_CONNECTION_STRING"
        value = module.app_insights.connection_string
      }
      env {
        name  = "APPINSIGHTS_INSTRUMENTATIONKEY"
        value = module.app_insights.instrumentation_key
      }
      env {
        name  = "APPINSIGHTS_CLOUD_ROLE_NAME"
        value = local.names.aca_app
      }
      env {
        name  = "AZURE_SEARCH_NAME"
        value = var.deploy_azure_search ? module.azure_search[0].search_service_name : ""
      }
      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "PORT"
        value = tostring(var.aca_target_port)
      }
    }
  }

  ingress {
    external_enabled = true
    target_port      = var.aca_target_port
    transport        = "auto"
    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }

  tags = merge(local.common_tags, { Purpose = "Container-App" })

  depends_on = [azurerm_container_registry.acr]

  # Platform TF owns identity/registry wiring and the ACA shell only.
  # Image tags + revision deploys are release/container pipeline work (layer Stuff),
  # not platform apply — ignore template drift so PE/SC applies never push a Docker revision.
  # Service Connector injects app-level secrets + secretRef env outside TF; ignoring
  # `secret` prevents PUT wipe → ContainerAppSecretRefNotFound on later applies.
  lifecycle {
    ignore_changes = [
      template,
      # Ingress traffic/revision weights are managed by release workflows
      ingress,
      secret,
    ]
  }
}

# -------------------------
# ACA scale (warm path) — #607
# -------------------------
# azurerm_container_app.template is ignored after create so platform applies never
# push Docker revisions. Scale (min/max replicas) is still platform-owned for the
# FD /health p95 budget. Patch scale only via azapi so image/env stay release-owned.
resource "azapi_update_resource" "aca_scale" {
  type        = "Microsoft.App/containerApps@2024-03-01"
  resource_id = azurerm_container_app.coecheck_aca.id

  body = {
    properties = {
      template = {
        scale = {
          minReplicas = var.aca_min_replicas
          maxReplicas = var.aca_max_replicas
        }
      }
    }
  }

  depends_on = [azurerm_container_app.coecheck_aca]
}

# -------------------------
# Cosmos seed job (ACA Job)
# -------------------------
# Runs `node scripts/seed-database.js` inside the ACA environment using the same
# user-assigned MI that holds Cosmos data-plane RBAC. Private Cosmos (public
# network disabled) is reachable via PE/Private DNS — not from public GitHub
# runners or operator laptops. Trigger only via workflow OIDC (#230/#272).
resource "azurerm_container_app_job" "cosmos_seed" {
  name                         = local.names.aca_seed_job
  location                     = var.location
  resource_group_name          = module.resource_group.resource_group_name
  container_app_environment_id = azurerm_container_app_environment.coecheck_acae.id

  replica_timeout_in_seconds = 900
  replica_retry_limit        = 1

  manual_trigger_config {
    parallelism              = 1
    replica_completion_count = 1
  }

  identity {
    type         = "UserAssigned"
    identity_ids = [module.security.user_assigned_identity_id]
  }

  registry {
    server   = azurerm_container_registry.acr.login_server
    identity = module.security.user_assigned_identity_id
  }

  template {
    container {
      name    = "seed"
      image   = "${azurerm_container_registry.acr.login_server}/${var.aca_image_repository}:${var.aca_image_tag}"
      cpu     = 0.5
      memory  = "1Gi"
      command = ["node", "scripts/seed-database.js"]

      env {
        name  = "AZURE_CLIENT_ID"
        value = module.security.user_assigned_identity_client_id
      }
      env {
        name  = "COSMOS_DB_ENDPOINT"
        value = module.cosmos_db.cosmos_db_endpoint
      }
      env {
        name  = "COSMOS_DB_DATABASE"
        value = module.cosmos_db.cosmos_database_name
      }
      env {
        name  = "USE_MANAGED_IDENTITY"
        value = "true"
      }
      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "LOG_LEVEL"
        value = "info"
      }
    }
  }

  tags = merge(local.common_tags, { Purpose = "Cosmos-Seed-Job" })

  depends_on = [
    azurerm_container_registry.acr,
    module.cosmos_db,
  ]

  # Image tags updated by seed/release workflow (same pattern as ACA app).
  lifecycle {
    ignore_changes = [
      template,
    ]
  }
}

# Note: Azure AI Foundry is deployed separately via iac/TF-ai/ (see TF-ai/README.md)
# This avoids chicken-egg dependencies and allows AI models to target a different region.

# Note: AcrPull for the user-assigned identity is handled by azurerm_role_assignment.acr_pull_mi (conditional)
# Note: SPA redirect URIs include both localhost and App Service URLs at deployment time
# Container App revision URLs are updated manually after deployment due to their dynamic nature

