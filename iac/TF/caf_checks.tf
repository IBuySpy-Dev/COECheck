# CAF effective-name validation (#459 / AUDIT-017)
# Fails terraform validate/plan when local.names drift from CAF patterns.
# Brownfield overrides must still match the same prefixes/shapes.

check "caf_resource_group" {
  assert {
    condition     = can(regex("^rg-[a-z0-9]+-[a-z0-9]+$", local.names.resource_group))
    error_message = "CAF: resource_group must match rg-{workload}-{env} (got ${local.names.resource_group}). See docs/guardrails/caf-naming.md"
  }
}

check "caf_app_insights" {
  assert {
    condition     = can(regex("^appi-[a-z0-9]+-[a-z0-9]+$", local.names.app_insights))
    error_message = "CAF: app_insights must match appi-{workload}-{env}"
  }
}

check "caf_app_service" {
  assert {
    condition     = can(regex("^app-[a-z0-9]+-[a-z0-9]+$", local.names.app_service))
    error_message = "CAF: app_service must match app-{workload}-{env}"
  }
}

check "caf_app_service_plan" {
  assert {
    condition     = can(regex("^asp-[a-z0-9]+-[a-z0-9]+$", local.names.app_service_plan))
    error_message = "CAF: app_service_plan must match asp-{workload}-{env}"
  }
}

check "caf_cosmos_account" {
  assert {
    condition     = can(regex("^cosmos-[a-z0-9]+-[a-z0-9]+$", local.names.cosmos_account))
    error_message = "CAF: cosmos_account must match cosmos-{workload}-{env}"
  }
}

check "caf_aca_environment" {
  assert {
    condition     = can(regex("^acae-[a-z0-9]+-[a-z0-9]+$", local.names.aca_environment))
    error_message = "CAF: aca_environment must match acae-{workload}-{env}"
  }
}

check "caf_aca_app" {
  assert {
    condition     = can(regex("^aca-[a-z0-9]+-[a-z0-9]+$", local.names.aca_app)) && length(local.names.aca_app) <= 32
    error_message = "CAF: aca_app must match aca-{workload}-{env} and be ≤32 chars"
  }
}

check "caf_log_analytics" {
  assert {
    condition     = can(regex("^log-[a-z0-9]+-[a-z0-9]+$", local.names.log_analytics))
    error_message = "CAF: log_analytics must match log-{workload}-{env}"
  }
}

check "caf_vnet" {
  assert {
    condition     = can(regex("^vnet-[a-z0-9]+-[a-z0-9]+$", local.names.vnet))
    error_message = "CAF: vnet must match vnet-{workload}-{env}"
  }
}

check "caf_storage_static" {
  assert {
    condition     = can(regex("^st[a-z0-9]{1,22}$", local.names.managed_storage_account)) && length(local.names.managed_storage_account) <= 24
    error_message = "CAF: storage must be st{workload}{env}{instance} alphanumeric ≤24"
  }
}

check "caf_acr" {
  assert {
    condition     = can(regex("^acr[a-z0-9]+$", local.names.acr)) && length(local.names.acr) <= 50
    error_message = "CAF: acr must be acr{workload}{env}{instance} alphanumeric ≤50"
  }
}

check "caf_load_test" {
  assert {
    condition     = can(regex("^alt-[a-z0-9]+-[a-z0-9]+$", local.names.load_test))
    error_message = "CAF: load_test must match alt-{workload}-{env}"
  }
}
