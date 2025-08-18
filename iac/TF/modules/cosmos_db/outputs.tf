output "cosmos_db_endpoint" {
  description = "The endpoint of the Cosmos DB account"
  value       = azurerm_cosmosdb_account.cosmos_db.endpoint
}

// Primary key intentionally not exposed to enforce Managed Identity usage only

output "cosmos_db_id" {
  description = "The ID of the Cosmos DB account"
  value       = azurerm_cosmosdb_account.cosmos_db.id
}

output "cosmos_db_name" {
  description = "The name of the Cosmos DB account"
  value       = azurerm_cosmosdb_account.cosmos_db.name
}

output "cosmos_database_name" {
  description = "The name of the Cosmos DB database"
  value       = azurerm_cosmosdb_sql_database.database.name
}

output "role_definition_id" {
  description = "The ID of the custom Cosmos DB role definition"
  value       = try(azurerm_cosmosdb_sql_role_definition.cosmos_data_contributor[0].id, "")
}
