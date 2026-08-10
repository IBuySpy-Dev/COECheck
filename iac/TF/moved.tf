# State address moves — keep Azure resources when refactoring addresses.
# Cosmos containers: count[index] → for_each[name] (#579 / CAF naming)

moved {
  from = module.cosmos_db.azurerm_cosmosdb_sql_container.containers[0]
  to   = module.cosmos_db.azurerm_cosmosdb_sql_container.containers["Assessments"]
}

moved {
  from = module.cosmos_db.azurerm_cosmosdb_sql_container.containers[1]
  to   = module.cosmos_db.azurerm_cosmosdb_sql_container.containers["Groups"]
}

moved {
  from = module.cosmos_db.azurerm_cosmosdb_sql_container.containers[2]
  to   = module.cosmos_db.azurerm_cosmosdb_sql_container.containers["Schema"]
}
