#!/usr/bin/env bash
# Idempotent import of Entra MSAL API exposure resources into platform state (#569).
# Platform owns internal identifiers; edge owns public SPA redirect URIs (do not import SPA here).
set -euo pipefail

TF_DIR="${TF_DIR:-.}"
cd "$TF_DIR"

need() { command -v "$1" >/dev/null 2>&1 || { echo "::error::$1 not on PATH"; exit 1; }; }
need terraform
need python3

echo "Resolving app registration from Terraform state (state pull)..."
# Prefer cwd-relative temp so Windows python.exe can open Git Bash paths.
STATE_JSON="${TF_DIR%/}/.tf-state-pull-entra.json"
PULL_ERR="${TF_DIR%/}/.tf-state-pull-entra.err"
trap 'rm -f "$STATE_JSON" "$PULL_ERR"' EXIT
if ! terraform state pull >"$STATE_JSON" 2>"$PULL_ERR"; then
  echo "::warning::terraform state pull failed; skipping Entra import"
  cat "$PULL_ERR" || true
  exit 0
fi

# Always parse state for client/object/SP; APP_* env overrides only client/object when both set.
mapfile -t _ids < <(python3 - "$STATE_JSON" <<'PY'
import json, sys
path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    state = json.load(f)
client_id = object_id = sp_object_id = ""
for res in state.get("resources") or []:
    if res.get("module") != "module.security":
        continue
    inst = (res.get("instances") or [None])[0]
    if not inst:
        continue
    attrs = inst.get("attributes") or {}
    rtype, rname = res.get("type"), res.get("name")
    if rtype == "azuread_application" and rname == "app_registration":
        client_id = (attrs.get("client_id") or "").strip()
        object_id = (attrs.get("object_id") or "").strip()
    elif rtype == "azuread_service_principal" and rname == "app_sp":
        sp_object_id = (attrs.get("object_id") or "").strip()
print(client_id)
print(object_id)
print(sp_object_id)
PY
)
# Strip CR (Windows/CRLF) so IDs never embed \r into base64.
CLIENT_ID="$(printf '%s' "${_ids[0]:-}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
OBJECT_ID="$(printf '%s' "${_ids[1]:-}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
SP_OBJECT_ID="$(printf '%s' "${_ids[2]:-}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"

if [[ -n "${APP_CLIENT_ID:-}" && -n "${APP_OBJECT_ID:-}" ]]; then
  CLIENT_ID="$(printf '%s' "${APP_CLIENT_ID}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  OBJECT_ID="$(printf '%s' "${APP_OBJECT_ID}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
fi
if [[ -n "${APP_SP_OBJECT_ID:-}" ]]; then
  SP_OBJECT_ID="$(printf '%s' "${APP_SP_OBJECT_ID}" | tr -d '\r' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
fi

if [[ -z "${CLIENT_ID}" || -z "${OBJECT_ID}" ]]; then
  echo "::warning::App registration not found in state (module.security.azuread_application.app_registration); skipping Entra API exposure import"
  exit 0
fi

echo "client_id=${CLIENT_ID}"
echo "object_id=${OBJECT_ID}"
echo "sp_object_id=${SP_OBJECT_ID:-<missing>}"

URI="api://${CLIENT_ID}"
URI_B64="$(printf '%s' "${URI}" | base64 | tr -d '\n\r=')"

import_one() {
  local addr="$1"
  local id="$2"
  echo "Import try: ${addr}"
  echo "  id=${id}"
  if terraform state list 2>/dev/null | grep -qxF "${addr}"; then
    echo "  already in state"
    return 0
  fi
  set +e
  # MSYS/Git Bash rewrites leading /paths to Windows drive paths; keep Graph-style IDs intact.
  out="$(MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL='*' terraform import -input=false "${addr}" "${id}" 2>&1)"
  rc=$?
  set -e
  if [[ $rc -eq 0 ]]; then
    echo "  imported"
    return 0
  fi
  if echo "${out}" | grep -qiE 'already managed|Resource already managed'; then
    echo "  already managed"
    return 0
  fi
  if echo "${out}" | grep -qiE '404|not found|No resource found|does not exist|Cannot import non-existent'; then
    echo "  not in tenant yet (apply will create)"
    return 0
  fi
  echo "::warning::import failed for ${addr} (rc=${rc})"
  echo "${out}" | tail -n 25
  return 0
}

import_one \
  "module.security.azuread_application_identifier_uri.app_api" \
  "/applications/${OBJECT_ID}/identifierUris/${URI_B64}"

import_one \
  "module.security.azuread_application_api_access.msgraph" \
  "/applications/${OBJECT_ID}/apiAccess/00000003-0000-0000-c000-000000000000"

import_one \
  "module.security.azuread_application_api_access.own_api" \
  "/applications/${OBJECT_ID}/apiAccess/${CLIENT_ID}"

# Pre-auth client is the SPA itself (same client id).
import_one \
  "module.security.azuread_application_pre_authorized.spa_self" \
  "/applications/${OBJECT_ID}/preAuthorizedClients/${CLIENT_ID}"

# Tenant-wide access_as_user grant (if already consented outside Terraform).
if [[ -n "${SP_OBJECT_ID}" ]] && command -v az >/dev/null 2>&1; then
  GRANT_ID="$(
    az rest --method GET \
      --url "https://graph.microsoft.com/v1.0/oauth2PermissionGrants?\$filter=clientId eq '${SP_OBJECT_ID}' and resourceId eq '${SP_OBJECT_ID}'" \
      --query "value[?contains(scope, 'access_as_user')].id | [0]" -o tsv 2>/dev/null | tr -d '\r' || true
  )"
  if [[ -n "${GRANT_ID}" && "${GRANT_ID}" != "None" ]]; then
    import_one \
      "module.security.azuread_service_principal_delegated_permission_grant.own_api" \
      "/oauth2PermissionGrants/${GRANT_ID}"
  else
    echo "No existing access_as_user oauth2PermissionGrant found (apply will create)."
  fi
else
  echo "Skipping permission-grant import (SP object id or az CLI unavailable)."
fi

echo "Entra API exposure import pass complete (platform internal only)."
