#!/usr/bin/env bash
# Generate a non-committed *.auto.tfvars for CI from remote state outputs + env fallbacks.
# Never prints secret/ID values — only key names.
set -euo pipefail

OUT_FILE="${1:-ci.auto.tfvars}"
REPO_SLUG="${GITHUB_REPOSITORY:-IBuySpy-Dev/COECheck}"

need_cmd() { command -v "$1" >/dev/null 2>&1 || { echo "::error::missing command: $1"; exit 1; }; }
need_cmd terraform
need_cmd python3

OUT_JSON="$(terraform output -json 2>/dev/null || echo '{}')"

py_get() {
  local key="$1"
  OUT_JSON="$OUT_JSON" KEY="$key" python3 - <<'PY'
import json, os
data = json.loads(os.environ.get("OUT_JSON") or "{}")
key = os.environ["KEY"]
node = data.get(key) or {}
val = node.get("value")
if val is None:
    print("", end="")
elif isinstance(val, (dict, list)):
    print("", end="")
else:
    print(str(val), end="")
PY
}

RG="$(py_get resource_group_name)"
APP_SVC="$(py_get app_service_name)"
ACR="$(py_get acr_name)"
ACA_ENV="$(py_get aca_environment_name)"
ACA_APP="$(py_get aca_app_name)"
COSMOS="$(py_get cosmos_db_name)"
APIM="$(py_get apim_name)"
CDN_P="$(py_get cdn_profile_name)"
CDN_E="$(py_get cdn_endpoint_name)"
MI_ST="$(py_get managed_storage_account_name)"
SEARCH="$(py_get search_service_name)"
APP_INS=""
ASP=""
ST=""

RG="${RG:-${TF_VAR_resource_group_name:-${AZURE_RESOURCE_GROUP:-}}}"
APP_SVC="${APP_SVC:-${APP_SERVICE_NAME:-}}"
ACR="${ACR:-${ACR_NAME:-}}"
ACA_ENV="${ACA_ENV:-${ACA_ENVIRONMENT_NAME:-}}"
ACA_APP="${ACA_APP:-${ACA_APP_NAME:-}}"
MI_ST="${MI_ST:-${MANAGED_STORAGE_ACCOUNT_NAME:-}}"
SUB="${ARM_SUBSCRIPTION_ID:-${AZURE_SUBSCRIPTION_ID:-}}"
TENANT="${ARM_TENANT_ID:-${AZURE_TENANT_ID:-}}"
LOCATION="${TF_VAR_location:-eastus2}"
ISSUER="${GITHUB_OIDC_ISSUER:-https://token.actions.githubusercontent.com/ibuyspy}"

# Derive cosmos account name from endpoint secret if output missing
if [[ -z "$COSMOS" && -n "${COSMOS_DB_ENDPOINT:-}" ]]; then
  # https://cosmos-NAME.documents.azure.com:443/
  COSMOS="$(printf '%s' "$COSMOS_DB_ENDPOINT" | sed -n 's~https://\([^.]*\)\.documents\.azure\.com.*~\1~p')"
fi

if command -v az >/dev/null 2>&1 && [[ -n "$RG" ]]; then
  APP_INS="$(az monitor app-insights component list -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)"
  ASP="$(az appservice plan list -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)"
  ST="$(az storage account list -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)"
  if [[ -z "$COSMOS" ]]; then
    COSMOS="$(az cosmosdb list -g "$RG" --query "[0].name" -o tsv 2>/dev/null || true)"
  fi
fi

ASP="${ASP:-asp-placeholder}"
APP_INS="${APP_INS:-appi-placeholder}"
SEARCH="${SEARCH:-}"
CDN_P="${CDN_P:-}"
CDN_E="${CDN_E:-}"
ST="${ST:-$MI_ST}"
APIM="${APIM:-apim-placeholder}"

missing=()
for pair in \
  "resource_group_name:$RG" \
  "subscription_id:$SUB" \
  "tenant_id:$TENANT" \
  "app_service_name:$APP_SVC" \
  "acr_name:$ACR" \
  "aca_environment_name:$ACA_ENV" \
  "aca_app_name:$ACA_APP" \
  "cosmos_db_account_name:$COSMOS" \
  "managed_storage_account_name:$MI_ST"
do
  k="${pair%%:*}"
  v="${pair#*:}"
  if [[ -z "$v" ]]; then missing+=("$k"); fi
done
if ((${#missing[@]})); then
  echo "::error::generate-ci-tfvars missing required values: ${missing[*]}"
  exit 1
fi

q() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }

cat > "$OUT_FILE" <<EOF
# AUTO-GENERATED for CI — do not commit
resource_group_name          = "$(q "$RG")"
location                     = "$(q "$LOCATION")"
subscription_id              = "$(q "$SUB")"
tenant_id                    = "$(q "$TENANT")"
app_insights_name            = "$(q "$APP_INS")"
search_name                  = "$(q "$SEARCH")"
storage_account_name         = "$(q "$ST")"
cdn_profile_name             = "$(q "$CDN_P")"
cdn_endpoint_name            = "$(q "$CDN_E")"
app_service_plan_name        = "$(q "$ASP")"
app_service_name             = "$(q "$APP_SVC")"
acr_name                     = "$(q "$ACR")"
aca_environment_name         = "$(q "$ACA_ENV")"
aca_app_name                 = "$(q "$ACA_APP")"
cosmos_db_account_name       = "$(q "$COSMOS")"
apim_name                    = "$(q "$APIM")"
managed_storage_account_name = "$(q "$MI_ST")"
deploy_azure_search          = false
github_oidc_issuer           = "$(q "$ISSUER")"
github_oidc_subjects = [
  "repo:${REPO_SLUG}:environment:prod",
  "repo:${REPO_SLUG}:environment:dev",
  "repo:${REPO_SLUG}:ref:refs/heads/master",
  "repo:${REPO_SLUG}:pull_request"
]
EOF

echo "Wrote $OUT_FILE"
awk -F= '/^[^#].*=/ {gsub(/ /,"",$1); print "tfvar_key="$1}' "$OUT_FILE"
