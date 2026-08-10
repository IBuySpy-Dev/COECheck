# CAF generated-name validation (#459 / AUDIT-017)
# Asserts local.generated stays on CAF patterns (generator contract).
# Brownfield overrides in local.names may intentionally differ — do not fail those here.
# Static CI: scripts/validate-caf-naming.sh

check "caf_generated_resource_group" {
  assert {
    condition     = can(regex("^rg-[a-z0-9]+-[a-z0-9]+$", local.generated.resource_group))
    error_message = "CAF generator: resource_group must match rg-{workload}-{env}"
  }
}

check "caf_generated_app_insights" {
  assert {
    condition     = can(regex("^appi-[a-z0-9]+-[a-z0-9]+$", local.generated.app_insights))
    error_message = "CAF generator: app_insights must match appi-{workload}-{env}"
  }
}

check "caf_generated_app_service" {
  assert {
    condition     = can(regex("^app-[a-z0-9]+-[a-z0-9]+$", local.generated.app_service))
    error_message = "CAF generator: app_service must match app-{workload}-{env}"
  }
}

check "caf_generated_app_service_plan" {
  assert {
    condition     = can(regex("^asp-[a-z0-9]+-[a-z0-9]+$", local.generated.app_service_plan))
    error_message = "CAF generator: app_service_plan must match asp-{workload}-{env}"
  }
}

check "caf_generated_cosmos_account" {
  assert {
    condition     = can(regex("^cosmos-[a-z0-9]+-[a-z0-9]+$", local.generated.cosmos_account))
    error_message = "CAF generator: cosmos_account must match cosmos-{workload}-{env}"
  }
}

check "caf_generated_aca_environment" {
  assert {
    condition     = can(regex("^acae-[a-z0-9]+-[a-z0-9]+$", local.generated.aca_environment))
    error_message = "CAF generator: aca_environment must match acae-{workload}-{env}"
  }
}

check "caf_generated_aca_app" {
  assert {
    condition     = can(regex("^aca-[a-z0-9]+-[a-z0-9]+$", local.generated.aca_app)) && length(local.generated.aca_app) <= 32
    error_message = "CAF generator: aca_app must match aca-{workload}-{env} and be ≤32 chars"
  }
}

check "caf_generated_log_analytics" {
  assert {
    condition     = can(regex("^log-[a-z0-9]+-[a-z0-9]+$", local.generated.log_analytics))
    error_message = "CAF generator: log_analytics must match log-{workload}-{env}"
  }
}

check "caf_generated_vnet" {
  assert {
    condition     = can(regex("^vnet-[a-z0-9]+-[a-z0-9]+$", local.generated.vnet))
    error_message = "CAF generator: vnet must match vnet-{workload}-{env}"
  }
}

check "caf_generated_storage_static" {
  assert {
    condition     = can(regex("^st[a-z0-9]{1,22}$", local.generated.storage_static)) && length(local.generated.storage_static) <= 24
    error_message = "CAF generator: storage must be st{workload}{env}{instance} alphanumeric ≤24"
  }
}

check "caf_generated_acr" {
  assert {
    condition     = can(regex("^acr[a-z0-9]+$", local.generated.acr)) && length(local.generated.acr) <= 50
    error_message = "CAF generator: acr must be acr{workload}{env}{instance} alphanumeric ≤50"
  }
}

check "caf_generated_load_test" {
  assert {
    condition     = can(regex("^alt-[a-z0-9]+-[a-z0-9]+$", local.generated.load_test))
    error_message = "CAF generator: load_test must match alt-{workload}-{env}"
  }
}
