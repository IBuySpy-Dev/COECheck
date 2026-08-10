# Synthetic availability test against public edge URL (#316).
# Skipped when availability_test_url is empty (set after Front Door hostname is known).

resource "azurerm_application_insights_standard_web_test" "homepage" {
  count = var.enable_login_failure_alerts && var.availability_test_url != "" ? 1 : 0

  name                    = "${var.app_insights_name}-homepage"
  resource_group_name     = var.resource_group_name
  location                = var.location
  application_insights_id = azurerm_application_insights.coecheck_ai.id
  geo_locations           = var.availability_geo_locations
  frequency               = 300
  timeout                 = 30
  enabled                 = true
  retry_enabled           = true
  description             = "Homepage availability via public URL (login page reachable)."
  tags                    = var.tags

  request {
    url                              = var.availability_test_url
    parse_dependent_requests_enabled = false
    http_verb                        = "GET"
  }

  validation_rules {
    expected_status_code = 200
    ssl_check_enabled    = true
  }
}
