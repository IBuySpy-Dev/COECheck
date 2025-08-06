# Get current client configuration
data "azurerm_client_config" "current" {}

# Get current user information
data "azuread_user" "current_user" {
  object_id = data.azurerm_client_config.current.object_id
}

module "resource_group" {
  source = "./modules/resource_group"

  resource_group_name = var.resource_group_name
  location            = var.location
}

module "app_insights" {
  source = "./modules/app_insights"

  app_insights_name   = var.app_insights_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
}

module "azure_search" {
  source = "./modules/azure_search"

  search_name         = var.search_name
  location            = var.location
  resource_group_name = module.resource_group.resource_group_name
}

# Create a new storage account for use with managed identity
resource "azurerm_storage_account" "managed_storage" {
  name                     = "st-REDACTEDmi"
  resource_group_name      = module.resource_group.resource_group_name
  location                 = var.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  account_kind             = "StorageV2"
  min_tls_version          = "TLS1_2"
  shared_access_key_enabled = true
  allow_nested_items_to_be_public = true
}

resource "azurerm_cdn_profile" "cdn_profile" {
  name                = var.cdn_profile_name
  location            = "westeurope"
  resource_group_name = module.resource_group.resource_group_name
  sku                 = "Standard_Microsoft"
}

resource "azurerm_cdn_endpoint" "cdn_endpoint" {
  name                = var.cdn_endpoint_name
  profile_name        = azurerm_cdn_profile.cdn_profile.name
  location            = "westeurope"
  resource_group_name = module.resource_group.resource_group_name
  origin_host_header  = "${var.storage_account_name}.z1.web.core.windows.net"

  origin {
    name      = "storageorigin"
    host_name = "${var.storage_account_name}.z1.web.core.windows.net"
  }
}

module "cosmos_db" {
  source = "./modules/cosmos_db"

  cosmos_db_account_name            = var.cosmos_db_account_name
  location                         = var.location
  resource_group_name              = module.resource_group.resource_group_name
  database_name                    = var.cosmos_db_database_name
  containers                       = ["Assessments", "Groups", "Schema"]
  app_managed_identity_principal_id = module.security.user_assigned_identity_principal_id
  current_user_principal_id        = data.azurerm_client_config.current.object_id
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
