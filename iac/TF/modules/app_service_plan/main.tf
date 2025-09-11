resource "azurerm_service_plan" "coecheck_asp" {
  name                = var.app_service_plan_name
  location            = var.location
  resource_group_name = var.resource_group_name
  os_type             = "Linux" # Linux for better Node.js performance and container support
  sku_name            = var.sku_name
}
