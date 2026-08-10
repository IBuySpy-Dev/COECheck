resource "azurerm_application_insights" "coecheck_ai" {
  name                = var.app_insights_name
  location            = var.location
  resource_group_name = var.resource_group_name
  application_type    = "web"
  retention_in_days   = var.retention_in_days
  sampling_percentage = var.sampling_percentage
  disable_ip_masking  = var.disable_ip_masking

  # workspace_id intentionally omitted: live components may already use an
  # Azure-managed workspace. Linking a different workspace forces replacement.
  # Hosts consume connection_string / instrumentation_key outputs only.

  tags = var.tags

  lifecycle {
    # Preserve Azure-managed workspace linkage if already present
    ignore_changes = [workspace_id]
  }
}
