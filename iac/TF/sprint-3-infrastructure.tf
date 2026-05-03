# Sprint 3 Infrastructure Additions
# Purpose: Azure Load Testing + Playwright CI/CD setup
# Status: PLAN ONLY (no apply until issues #277 reviewed)

terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

# ============================================================================
# 1. Azure Load Testing Service (for performance baseline testing)
# ============================================================================

resource "azurerm_resource_group" "load_testing" {
  name            = "rg-nextrung-load-testing-${var.environment}"
  location        = var.location
  tags            = local.common_tags

  lifecycle {
    ignore_changes = [tags["deployed-by"], tags["deployment-date"]]
  }
}

# Azure Load Testing instance
resource "azurerm_load_test" "nextrung" {
  name                = "lt-nextrung-${var.environment}"
  location            = azurerm_resource_group.load_testing.location
  resource_group_name = azurerm_resource_group.load_testing.name

  tags = merge(local.common_tags, {
    component = "performance-testing"
  })
}

# ============================================================================
# 2. Azure Load Testing Test Plans (JMeter configuration)
# ============================================================================

# Health Check Load Test
resource "azurerm_resource_group_template_deployment" "load_test_health" {
  name                = "deploy-lt-health-${var.environment}"
  resource_group_name = azurerm_resource_group.load_testing.name
  deployment_mode     = "Incremental"

  template_spec_version_id = "/subscriptions/${data.azurerm_client_config.current.subscription_id}/resourceGroups/${azurerm_resource_group.load_testing.name}/providers/Microsoft.Resources/templateSpecs/load-test-health:1"

  # Note: Template spec must exist separately or use inline template
  # For now, this is a placeholder for manual creation via Azure portal
}

# Reader Workflow Load Test
resource "azurerm_resource_group_template_deployment" "load_test_reader" {
  name                = "deploy-lt-reader-${var.environment}"
  resource_group_name = azurerm_resource_group.load_testing.name
  deployment_mode     = "Incremental"

  # Placeholder for reader workflow load test configuration
  # Config via Azure portal: 50 concurrent users, 10-minute duration
  # Endpoints: /health, /api/assessments, /api/assessments/{id}, /api/assessments/export
}

# Admin Workflow Load Test
resource "azurerm_resource_group_template_deployment" "load_test_admin" {
  name                = "deploy-lt-admin-${var.environment}"
  resource_group_name = azurerm_resource_group.load_testing.name
  deployment_mode     = "Incremental"

  # Placeholder for admin workflow load test configuration
  # Config via Azure portal: 20 concurrent users, 10-minute duration
  # Endpoints: POST /api/assessments, PUT /api/assessments/{id}, etc.
}

# ============================================================================
# 3. Application Insights Configuration (for Load Test telemetry)
# ============================================================================

# Ensure App Insights is linked for load test metrics collection
# (Assume existing App Service already has App Insights configured)
# Load tests will automatically send metrics to the linked App Insights instance

resource "azurerm_monitor_diagnostic_setting" "load_test_monitoring" {
  name                       = "diag-load-test-${var.environment}"
  target_resource_id         = azurerm_load_test.nextrung.id
  log_analytics_workspace_id = data.azurerm_log_analytics_workspace.nextrung.id

  enabled_log {
    category = "LoadTestOperational"
  }

  metric {
    category = "AllMetrics"
    enabled  = true
  }
}

# ============================================================================
# 4. GitHub Secrets for CI/CD Integration
# ============================================================================

# Store Azure Load Testing credentials in GitHub for CI/CD pipeline
# These will be used in .github/workflows/*.yml for automated test runs

# Note: GitHub Secrets must be manually set via GitHub portal or GH CLI
# Required secrets (for future automation):
#   - AZURE_LOAD_TEST_RESOURCE_ID
#   - AZURE_LOAD_TEST_ENDPOINT
#   - These will be output from Terraform and should be registered as secrets

output "load_test_resource_id" {
  description = "Azure Load Testing resource ID (add to GitHub secrets: AZURE_LOAD_TEST_RESOURCE_ID)"
  value       = azurerm_load_test.nextrung.id
  sensitive   = false
}

output "load_test_endpoint" {
  description = "Azure Load Testing endpoint (add to GitHub secrets: AZURE_LOAD_TEST_ENDPOINT)"
  value       = azurerm_load_test.nextrung.data_plane_uri
  sensitive   = false
}

# ============================================================================
# 5. Environment Variables for Playwright E2E Testing
# ============================================================================

# GitHub Actions will use these environment variables for Playwright tests
# Generated from Terraform outputs, stored in GitHub Secrets or .env.example

resource "null_resource" "playwright_env_example" {
  provisioners "local-exec" {
    command = <<-EOT
      cat >> ${path.module}/../../.env.example << 'EOF'

# Playwright E2E Testing (Sprint 3)
PLAYWRIGHT_TEST_BASE_URL=http://localhost:3001
PLAYWRIGHT_TEST_HEADLESS=true
PLAYWRIGHT_TEST_TIMEOUT=30000
PLAYWRIGHT_TEST_BROWSERS=chromium,firefox,webkit

# Azure Load Testing (Sprint 3)
AZURE_LOAD_TEST_RESOURCE_ID=${azurerm_load_test.nextrung.id}
AZURE_LOAD_TEST_ENDPOINT=${azurerm_load_test.nextrung.data_plane_uri}
EOF
    EOT
  }
}

# ============================================================================
# 6. Data Sources
# ============================================================================

data "azurerm_client_config" "current" {}

data "azurerm_log_analytics_workspace" "nextrung" {
  name                = "log-nextrung-${var.environment}"
  resource_group_name = "rg-nextrung-${var.environment}"
}

# ============================================================================
# 7. Local Variables
# ============================================================================

locals {
  common_tags = {
    environment  = var.environment
    project      = "nextrung"
    component    = "load-testing"
    managed-by   = "terraform"
    sprint       = "sprint-3"
    deployed-by  = "copilot-cli"
    deployment-date = formatdate("YYYY-MM-DD", timestamp())
  }
}

# ============================================================================
# Notes & Manual Steps
# ============================================================================

# AFTER terraform apply:
# 1. Manually create JMeter test plans in Azure Portal (or upload .jmx files)
#    - Health check: 10 concurrent users, 5-minute duration
#    - Reader workflow: 50 concurrent users, 10-minute duration
#    - Admin workflow: 20 concurrent users, 10-minute duration
#
# 2. Configure test run parameters:
#    - Target URL: https://app-nextrung-staging.azurewebsites.net
#    - Success criteria: p95 < 500/1000/1500ms per scenario
#    - Error threshold: <1%
#
# 3. Link Application Insights for telemetry collection
#
# 4. Add GitHub Secrets:
#    - AZURE_LOAD_TEST_RESOURCE_ID (from terraform output)
#    - AZURE_LOAD_TEST_ENDPOINT (from terraform output)
#
# 5. Create GitHub Actions workflow:
#    - tests/workflows/performance-testing.yml
#    - Trigger: on push to sprint/3-ai-integration
#    - Runs: Azure Load Testing + Playwright E2E
#    - Reports: metrics, pass/fail status, bottlenecks

