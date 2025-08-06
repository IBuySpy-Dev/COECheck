resource "azurerm_service_plan" "coecheck_asp" {
  name                = var.app_service_plan_name
  location            = var.location
  resource_group_name = var.resource_group_name
  os_type             = "Windows"  # Changed to Windows for Node.js compatibility
  sku_name            = "B1"       # Changed to Basic tier for running a Node.js web app
}
