# Get current client configuration
data "azurerm_client_config" "current" {}

# Get current user information
data "azuread_user" "current_user" {
  object_id = data.azurerm_client_config.current.object_id
}

# Local values for computed/derived names, URLs, and tags
locals {
  storage_web_endpoint = "${var.storage_account_name}.z1.web.core.windows.net"
  cdn_endpoint_url     = "${var.cdn_endpoint_name}.azureedge.net"
  storage_https_url    = "https://${local.storage_web_endpoint}"
  cdn_https_url        = "https://${local.cdn_endpoint_url}"
  
  # Consistent tagging strategy across all resources
  common_tags = merge(var.common_tags, {
    Environment = var.environment
    Application = var.application_name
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

  resource_group_name = var.resource_group_name
  location            = var.location
  tags                = local.common_tags
}

module "app_insights" {
  source = "./modules/app_insights"

  app_insights_name   = var.app_insights_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  tags                = merge(local.common_tags, {
    Purpose = "Application-Insights"
  })
}

module "azure_search" {
  source = "./modules/azure_search"

  search_name         = var.search_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  sku                 = var.azure_search_sku
  tags                = merge(local.common_tags, {
    Purpose = "Search-Service"
  })
}

# Create a new storage account for use with managed identity
resource "azurerm_storage_account" "managed_storage" {
  name                     = var.managed_storage_account_name
  resource_group_name      = module.resource_group.resource_group_name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  account_kind             = "StorageV2"
  min_tls_version          = "TLS1_2"
  shared_access_key_enabled = true
  allow_nested_items_to_be_public = true
  
  tags = local.storage_tags
}

resource "azurerm_cdn_profile" "cdn_profile" {
  name                = var.cdn_profile_name
  location            = var.cdn_location
  resource_group_name = module.resource_group.resource_group_name
  sku                 = "Standard_Microsoft"
  
  tags = local.cdn_tags
}

resource "azurerm_cdn_endpoint" "cdn_endpoint" {
  name                = var.cdn_endpoint_name
  profile_name        = azurerm_cdn_profile.cdn_profile.name
  location            = var.cdn_location
  resource_group_name = module.resource_group.resource_group_name
  origin_host_header  = local.storage_web_endpoint

  origin {
    name      = "storageorigin"
    host_name = local.storage_web_endpoint
  }
}

module "cosmos_db" {
  source = "./modules/cosmos_db"

  cosmos_db_account_name            = var.cosmos_db_account_name
  location                         = var.location
  resource_group_name              = module.resource_group.resource_group_name
  database_name                    = var.cosmos_db_database_name
  containers                       = var.cosmos_containers
  app_managed_identity_principal_id = module.security.user_assigned_identity_principal_id
  current_user_principal_id        = data.azurerm_client_config.current.object_id
  allowed_ip_ranges                = var.cosmos_allowed_ip_ranges
}

# Add security module
module "security" {
  source = "./modules/security"
  
  resource_group_name  = module.resource_group.resource_group_name
  location             = var.location
  app_name             = var.app_service_name
  storage_account_id   = azurerm_storage_account.managed_storage.id
  search_service_id    = module.azure_search.id
}

# App Service Plan module
module "app_service_plan" {
  source = "./modules/app_service_plan"

  app_service_plan_name = var.app_service_plan_name
  location              = var.location
  resource_group_name   = module.resource_group.resource_group_name
  sku_name              = var.app_service_plan_sku
}

# App Service module
module "app_service" {
  source = "./modules/app_service"

  app_service_name     = var.app_service_name
  location             = var.location
  resource_group_name  = module.resource_group.resource_group_name
  app_service_plan_id  = module.app_service_plan.app_service_plan_id
  
  # Added user-assigned identity parameters - these depend on the security module
  # so there's a dependency between the modules
  user_assigned_identity_id = module.security.user_assigned_identity_id
  managed_identity_client_id = module.security.user_assigned_identity_client_id
  
  app_settings = {
    "WEBSITE_NODE_DEFAULT_VERSION" = "~18"
    "WEBSITE_RUN_FROM_PACKAGE" = "1"
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "true"
    "SCM_DO_BUILD_DURING_DEPLOYMENT" = "true"
    
    # Azure AD Authentication (using names expected by the application)
    "AAD_CLIENT_ID" = module.security.app_client_id
    "AAD_CLIENT_SECRET" = module.security.app_client_secret
    "AAD_TENANT_ID" = var.tenant_id
    
    # Cosmos DB Configuration with Managed Identity
    "USE_MANAGED_IDENTITY" = "true"
    "COSMOS_DB_ENDPOINT" = module.cosmos_db.cosmos_db_endpoint
    "COSMOS_DB_DATABASE" = module.cosmos_db.cosmos_database_name
    "NODE_ENV" = "production"
    
    # Azure Search Configuration
    "AZURE_SEARCH_NAME" = module.azure_search.search_service_name
    "AZURE_SEARCH_KEY" = module.azure_search.primary_key
    
    # Application Insights
    "APPINSIGHTS_INSTRUMENTATIONKEY" = module.app_insights.instrumentation_key
  }
  
  cors_allowed_origins = [
    local.storage_https_url,
    local.cdn_https_url
  ]
}

# API Management module
module "apim" {
  source = "./modules/apim"

  apim_name           = var.apim_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
  publisher_email     = var.apim_publisher_email
  sku_name            = var.apim_sku_name
  
  backend_url         = "https://${module.app_service.app_service_default_hostname}"
  apim_gateway_url    = "${var.apim_name}.azure-api.net"
  frontend_domain     = local.storage_web_endpoint
  cdn_domain          = local.cdn_endpoint_url
  
  tags                = merge(local.common_tags, {
    Purpose = "API-Management"
  })
}
