resource "azurerm_spring_cloud_service" "coecheck_foundry" {
  name                = var.foundry_name
  location            = var.location
  resource_group_name = var.resource_group_name
  sku_name            = "B0"
}
