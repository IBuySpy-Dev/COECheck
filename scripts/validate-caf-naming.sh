#!/usr/bin/env bash
# Validate CAF patterns in iac/TF/naming.tf generated map (#459)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAMING="$ROOT/iac/TF/naming.tf"
CHECKS="$ROOT/iac/TF/caf_checks.tf"

if [[ ! -f "$NAMING" ]]; then
  echo "::error::naming.tf missing"
  exit 1
fi
if [[ ! -f "$CHECKS" ]]; then
  echo "::error::caf_checks.tf missing — CAF assert blocks required (#459)"
  exit 1
fi

fail=0
require_line() {
  local label="$1" pattern="$2"
  if ! grep -qE "$pattern" "$NAMING"; then
    echo "::error::expected $label matching /$pattern/ in naming.tf"
    fail=1
  else
    echo "ok $label"
  fi
}

require_line resource_group 'resource_group\s*=\s*"rg-'
require_line app_insights 'app_insights\s*=\s*"appi-'
require_line app_service 'app_service\s*=\s*"app-'
require_line app_service_plan 'app_service_plan\s*=\s*"asp-'
require_line cosmos_account 'cosmos_account\s*=\s*"cosmos-'
require_line aca_environment 'aca_environment\s*=\s*"acae-'
require_line aca_app 'aca_app\s*=\s*"aca-'
require_line log_analytics 'log_analytics\s*=\s*"log-'
require_line vnet 'vnet\s*=\s*"vnet-'
require_line load_test 'load_test\s*=\s*"alt-'
require_line storage_static 'storage_static\s*=\s*substr\("st'
require_line acr 'acr\s*=\s*substr\("acr'

for c in caf_generated_resource_group caf_generated_aca_app caf_generated_storage_static caf_generated_acr caf_generated_cosmos_account; do
  if ! grep -q "check \"$c\"" "$CHECKS"; then
    echo "::error::missing check block $c"
    fail=1
  else
    echo "ok check $c"
  fi
done

if [[ "$fail" -ne 0 ]]; then
  exit 1
fi
echo "CAF naming static validation passed"
