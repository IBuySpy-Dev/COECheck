resource "azurerm_search_service" "coecheck_search" {
  name                = var.search_name
  location            = var.location
  resource_group_name = var.resource_group_name
  sku                 = var.sku
  
  tags = var.tags
}
