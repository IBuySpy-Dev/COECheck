# Production login / auth failure monitoring (#316)
# Metric alerts on classic App Insights metrics (no Log Analytics workspace required).

locals {
  alerts_enabled = var.enable_login_failure_alerts
}

resource "azurerm_monitor_action_group" "ops" {
  count = local.alerts_enabled ? 1 : 0

  name                = "${var.app_insights_name}-ops"
  resource_group_name = var.resource_group_name
  short_name          = substr(replace(var.app_insights_name, "/[^a-zA-Z0-9]/", ""), 0, 12)
  tags                = var.tags

  dynamic "email_receiver" {
    for_each = var.alert_email_receivers
    content {
      name                    = "email-${replace(email_receiver.value, "/[^a-zA-Z0-9]/", "-")}"
      email_address           = email_receiver.value
      use_common_alert_schema = true
    }
  }
}

# Failed HTTP requests (5xx / failed dependency) — proxy for API outages affecting login
resource "azurerm_monitor_metric_alert" "failed_requests" {
  count = local.alerts_enabled ? 1 : 0

  name                = "${var.app_insights_name}-failed-requests"
  resource_group_name = var.resource_group_name
  scopes              = [azurerm_application_insights.coecheck_ai.id]
  description         = "App Insights failed request count exceeds threshold (login/API path)."
  severity            = 2
  frequency           = "PT1M"
  window_size         = "PT5M"
  auto_mitigate       = true
  tags                = var.tags

  criteria {
    metric_namespace = "microsoft.insights/components"
    metric_name      = "requests/failed"
    aggregation      = "Count"
    operator         = "GreaterThan"
    threshold        = var.failed_request_threshold_5m
  }

  action {
    action_group_id = azurerm_monitor_action_group.ops[0].id
  }
}

# Server exceptions spike (includes auth middleware failures when instrumented)
resource "azurerm_monitor_metric_alert" "exceptions" {
  count = local.alerts_enabled ? 1 : 0

  name                = "${var.app_insights_name}-exceptions"
  resource_group_name = var.resource_group_name
  scopes              = [azurerm_application_insights.coecheck_ai.id]
  description         = "App Insights exception count exceeds threshold."
  severity            = 2
  frequency           = "PT1M"
  window_size         = "PT5M"
  auto_mitigate       = true
  tags                = var.tags

  criteria {
    metric_namespace = "microsoft.insights/components"
    metric_name      = "exceptions/count"
    aggregation      = "Count"
    operator         = "GreaterThan"
    threshold        = var.exception_threshold_5m
  }

  action {
    action_group_id = azurerm_monitor_action_group.ops[0].id
  }
}

# 401 responses — auth rejection / misconfigured Entra or missing token
resource "azurerm_monitor_metric_alert" "http_401" {
  count = local.alerts_enabled ? 1 : 0

  name                = "${var.app_insights_name}-http-401"
  resource_group_name = var.resource_group_name
  scopes              = [azurerm_application_insights.coecheck_ai.id]
  description         = "HTTP 401 rate spike — likely auth/login failure path."
  severity            = 1
  frequency           = "PT1M"
  window_size         = "PT5M"
  auto_mitigate       = true
  tags                = var.tags

  criteria {
    metric_namespace = "microsoft.insights/components"
    metric_name      = "requests/count"
    aggregation      = "Count"
    operator         = "GreaterThan"
    threshold        = var.http_401_threshold_5m

    dimension {
      name     = "request/resultCode"
      operator = "Include"
      values   = ["401"]
    }
  }

  action {
    action_group_id = azurerm_monitor_action_group.ops[0].id
  }
}

# 403 responses — RBAC / forbidden after login
resource "azurerm_monitor_metric_alert" "http_403" {
  count = local.alerts_enabled ? 1 : 0

  name                = "${var.app_insights_name}-http-403"
  resource_group_name = var.resource_group_name
  scopes              = [azurerm_application_insights.coecheck_ai.id]
  description         = "HTTP 403 rate spike — authorization failures after authenticate."
  severity            = 2
  frequency           = "PT1M"
  window_size         = "PT5M"
  auto_mitigate       = true
  tags                = var.tags

  criteria {
    metric_namespace = "microsoft.insights/components"
    metric_name      = "requests/count"
    aggregation      = "Count"
    operator         = "GreaterThan"
    threshold        = var.http_403_threshold_5m

    dimension {
      name     = "request/resultCode"
      operator = "Include"
      values   = ["403"]
    }
  }

  action {
    action_group_id = azurerm_monitor_action_group.ops[0].id
  }
}

# Availability test failures (when standard web test is enabled)
resource "azurerm_monitor_metric_alert" "availability" {
  count = local.alerts_enabled && var.availability_test_url != "" ? 1 : 0

  name                = "${var.app_insights_name}-availability"
  resource_group_name = var.resource_group_name
  scopes              = [azurerm_application_insights.coecheck_ai.id]
  description         = "Synthetic availability below threshold for public homepage (Front Door)."
  severity            = 1
  frequency           = "PT1M"
  window_size         = "PT5M"
  auto_mitigate       = true
  tags                = var.tags

  criteria {
    metric_namespace = "microsoft.insights/components"
    metric_name      = "availabilityResults/availabilityPercentage"
    aggregation      = "Average"
    operator         = "LessThan"
    threshold        = var.availability_percentage_threshold
  }

  action {
    action_group_id = azurerm_monitor_action_group.ops[0].id
  }
}
