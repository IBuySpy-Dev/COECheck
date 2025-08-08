resource "azurerm_application_insights" "coecheck_ai" {
  name                = var.app_insights_name
  location            = var.location
  resource_group_name = var.resource_group_name
  application_type    = "web"
  
  tags = var.tags
}
