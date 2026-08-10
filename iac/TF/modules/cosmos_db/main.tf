resource "azurerm_cosmosdb_account" "cosmos_db" {
  name                = var.cosmos_db_account_name
  location            = var.location
  resource_group_name = var.resource_group_name
  offer_type          = "Standard"
  kind                = "GlobalDocumentDB"

  # Enable AAD authentication only - RBAC is the ONLY allowed auth method
  # Keys are disabled per security policy: Managed Identity with RBAC only
  # azurerm 5.x renamed local_authentication_disabled -> local_authentication_enabled
  local_authentication_enabled = false

  # When Private Endpoints are live (#552), disable public network access.
  # Data plane then reaches Cosmos only via PE + Private DNS (ACA VNet).
  public_network_access_enabled = var.public_network_access_enabled

  # IP firewall configuration - allow specific IPs and Azure Portal access
  # Ignored for data plane when public_network_access_enabled = false.
  ip_range_filter = var.allowed_ip_ranges

  # VNet service endpoints not used — PE path only (BaseCoat RBAC + Private Link).
  is_virtual_network_filter_enabled = false

  consistency_policy {
    consistency_level = "Session"
  }

  geo_location {
    location          = var.location
    failover_priority = 0
  }

  capabilities {
    name = "EnableServerless"
  }
}

resource "azurerm_cosmosdb_sql_database" "database" {
  name                = var.database_name
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.cosmos_db.name
}

resource "azurerm_cosmosdb_sql_container" "containers" {
  # for_each by container name — stable keys; append-only in local.app_cosmos_containers
  for_each            = toset(var.containers)
  name                = each.value
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.cosmos_db.name
  database_name       = azurerm_cosmosdb_sql_database.database.name
  partition_key_paths = ["/id"]
}

# Create custom Cosmos DB Data Contributor role definition
resource "azurerm_cosmosdb_sql_role_definition" "cosmos_data_contributor" {
  count               = var.create_custom_role ? 1 : 0
  name                = "CosmosDataContributor"
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.cosmos_db.name
  assignable_scopes   = [azurerm_cosmosdb_account.cosmos_db.id]

  permissions {
    data_actions = [
      "Microsoft.DocumentDB/databaseAccounts/readMetadata",
      "Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers/items/*",
      "Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers/*"
    ]
  }

  lifecycle {
    prevent_destroy = true
  }
}

# Assign Cosmos DB Data Contributor role to the app's managed identity
resource "azurerm_cosmosdb_sql_role_assignment" "app_data_contributor" {
  count               = var.create_role_assignments ? 1 : 0
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.cosmos_db.name
  role_definition_id  = coalesce(try(azurerm_cosmosdb_sql_role_definition.cosmos_data_contributor[0].id, null), var.existing_custom_role_id)
  principal_id        = var.app_managed_identity_principal_id
  scope               = azurerm_cosmosdb_account.cosmos_db.id

  lifecycle {
    prevent_destroy = true
  }
}

# Assign Cosmos DB Data Contributor role to the current user (for development).
# No prevent_destroy: principal rotates between local operator and CI OIDC identity (#547).
resource "azurerm_cosmosdb_sql_role_assignment" "user_data_contributor" {
  count               = var.create_role_assignments ? 1 : 0
  resource_group_name = var.resource_group_name
  account_name        = azurerm_cosmosdb_account.cosmos_db.name
  role_definition_id  = coalesce(try(azurerm_cosmosdb_sql_role_definition.cosmos_data_contributor[0].id, null), var.existing_custom_role_id)
  principal_id        = var.current_user_principal_id
  scope               = azurerm_cosmosdb_account.cosmos_db.id
}

# Also assign the built-in Cosmos DB Account Reader Role for account-level operations
resource "azurerm_role_assignment" "app_account_reader" {
  count                = var.create_role_assignments ? 1 : 0
  scope                = azurerm_cosmosdb_account.cosmos_db.id
  role_definition_name = "Cosmos DB Account Reader Role"
  principal_id         = var.app_managed_identity_principal_id

  lifecycle {
    prevent_destroy = true
  }
}

# User principal rotates (local vs CI). Keep prevent_destroy only on durable data plane resources.
resource "azurerm_role_assignment" "user_account_reader" {
  count                = var.create_role_assignments ? 1 : 0
  scope                = azurerm_cosmosdb_account.cosmos_db.id
  role_definition_name = "Cosmos DB Account Reader Role"
  principal_id         = var.current_user_principal_id
}