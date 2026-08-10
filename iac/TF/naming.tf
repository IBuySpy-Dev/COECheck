# CAF resource naming — generate from minimal inputs (workload, environment, location).
# Optional per-resource overrides (null default) lock brownfield names when CI passes
# TF_VAR_* from terraform outputs / GitHub secrets. Do not hardcode env-specific names.
# See docs/guardrails/caf-naming.md

locals {
  # Normalized CAF tokens
  workload = lower(trimspace(var.application_name))
  env      = lower(trimspace(var.environment))
  # eastus2 → eastus2; "Sweden Central" → swedencentral
  location_short = lower(replace(replace(trimspace(var.location), " ", ""), "-", ""))

  # Stable uniqueness for globally unique names (storage, ACR). Same inputs → same token.
  # Override via var.name_instance only when a legacy suffix must be preserved.
  # nonsensitive: md5 hash of sub id is not a secret; keeps generated names usable in outputs.
  name_instance = coalesce(
    var.name_instance,
    substr(md5("${nonsensitive(var.subscription_id)}|${local.workload}|${local.env}"), 0, 4)
  )

  # Alphanumeric-only slug (storage/ACR character rules)
  workload_alnum = replace(local.workload, "/[^a-z0-9]/", "")
  env_alnum      = replace(local.env, "/[^a-z0-9]/", "")
  instance_alnum = replace(local.name_instance, "/[^a-z0-9]/", "")

  # Generated CAF names (Microsoft abbreviations + repo conventions: aca/acae/appi/cosmos)
  generated = {
    resource_group   = "rg-${local.workload}-${local.env}"
    app_insights     = "appi-${local.workload}-${local.env}"
    search           = "srch-${local.workload}-${local.env}"
    app_service_plan = "asp-${local.workload}-${local.env}"
    app_service      = "app-${local.workload}-${local.env}"
    cosmos_account   = "cosmos-${local.workload}-${local.env}"
    cosmos_database  = local.workload
    apim             = "apim-${local.workload}-${local.env}"
    aca_environment  = "acae-${local.workload}-${local.env}"
    aca_app          = "aca-${local.workload}-${local.env}"
    # Manual-trigger job: seed Cosmos sample/config data via app UAMI inside ACA VNet (#230/#272)
    aca_seed_job  = "job-${local.workload}-seed-${local.env}"
    vnet          = "vnet-${local.workload}-${local.env}"
    log_analytics = "log-${local.workload}-${local.env}"
    load_test     = "alt-${local.workload}-${local.env}"
    cdn_profile   = "cdnp-${local.workload}-${local.env}"
    cdn_endpoint  = "cdne-${local.workload}-${local.env}"
    name_suffix   = "${local.workload}-${local.env}"
    # Globally unique: no hyphens; max lengths enforced below
    storage_static = substr("st${local.workload_alnum}${local.env_alnum}${local.instance_alnum}", 0, 24)
    acr            = substr("acr${local.workload_alnum}${local.env_alnum}${local.instance_alnum}", 0, 50)
  }

  # Effective names: explicit override (CI/tfvars) wins, else generated
  names = {
    resource_group          = coalesce(var.resource_group_name, local.generated.resource_group)
    app_insights            = coalesce(var.app_insights_name, local.generated.app_insights)
    search                  = coalesce(var.search_name, local.generated.search)
    app_service_plan        = coalesce(var.app_service_plan_name, local.generated.app_service_plan)
    app_service             = coalesce(var.app_service_name, local.generated.app_service)
    cosmos_account          = coalesce(var.cosmos_db_account_name, local.generated.cosmos_account)
    cosmos_database         = coalesce(var.cosmos_db_database_name, local.generated.cosmos_database)
    apim                    = coalesce(var.apim_name, local.generated.apim)
    aca_environment         = coalesce(var.aca_environment_name, local.generated.aca_environment)
    aca_app                 = coalesce(var.aca_app_name, local.generated.aca_app)
    aca_seed_job            = local.generated.aca_seed_job
    vnet                    = coalesce(var.vnet_name, local.generated.vnet)
    log_analytics           = coalesce(var.log_analytics_workspace_name, local.generated.log_analytics)
    load_test               = coalesce(var.load_test_name, local.generated.load_test)
    cdn_profile             = coalesce(var.cdn_profile_name, local.generated.cdn_profile)
    cdn_endpoint            = coalesce(var.cdn_endpoint_name, local.generated.cdn_endpoint)
    managed_storage_account = coalesce(var.managed_storage_account_name, local.generated.storage_static)
    acr                     = coalesce(var.acr_name, local.generated.acr)
    # PE / network resource suffix
    name_suffix = coalesce(var.network_name_suffix, local.generated.name_suffix)
  }

  # App data-plane Cosmos container IDs (NOT Azure CAF resource names).
  # count/for_each keys — never reorder existing keys in state without moved blocks.
  # Keep in sync with app colls / cosmosManager collection names.
  app_cosmos_containers = [
    "Assessments",
    "Groups",
    "Schema",
    "AssessmentTypes",
    "AssessmentGroups",
    "Users",
    "Activity",
    "Teams",
    "SystemConfig",
    # Seeded by ACA job (scripts/seed-database.js → cosmosManager.upsertDocument)
    "UIDefinitions",
  ]
}
