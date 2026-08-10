#!/usr/bin/env bash
# Idempotent import of Entra MSAL API exposure resources into platform state (#569).
# Platform owns internal identifiers; edge owns public SPA redirect URIs (do not import SPA here).
#
# Safe to re-run: terraform import failures for "already managed" are ignored.
set -euo pipefail

TF_DIR="${TF_DIR:-.}"
cd "$TF_DIR"

if ! command -v terraform >/dev/null 2>&1; then
  echo "::error::terraform not on PATH"
  exit 1
fi
if ! command -v az >/dev/null 2>&1; then
  echo "::error::az not on PATH"
  exit 1
fi
if ! command -v python3 >/dev/null 2>&1; then
  echo "::error::python3 not on PATH"
  exit 1
fi

echo "Resolving app registration from Terraform state..."
# Prefer state (authoritative for this root); fall back to display name lookup.
CLIENT_ID="$(terraform state show -json module.security.azuread_application.app_registration 2>/dev/null \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("values",{}).get("client_id",""))' 2>/dev/null || true)"
OBJECT_ID="$(terraform state show -json module.security.azuread_application.app_registration 2>/dev/null \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("values",{}).get("object_id",""))' 2>/dev/null || true)"

if [[ -z "${CLIENT_ID}" || -z "${OBJECT_ID}" ]]; then
  echo "::warning::App registration not in state yet; skipping Entra API exposure import"
  exit 0
fi

echo "client_id=${CLIENT_ID}"
echo "object_id=${OBJECT_ID}"

# azuread import IDs use standard base64 of the URI string, padding stripped
URI="api://${CLIENT_ID}"
URI_B64="$(printf '%s' "${URI}" | base64 | tr -d '\n=')"

import_one() {
  local addr="$1"
  local id="$2"
  echo "Import try: ${addr} <= ${id}"
  if terraform state list 2>/dev/null | grep -qxF "${addr}"; then
    echo "  already in state"
    return 0
  fi
  # Capture errors; already-exists / already-managed are OK
  if out="$(terraform import -input=false "${addr}" "${id}" 2>&1)"; then
    echo "  imported"
    return 0
  fi
  if echo "${out}" | grep -qiE 'already managed|Resource already managed|Cannot import non-existent'; then
    echo "  skip: ${out}" | head -c 400
    echo
    return 0
  fi
  # Resource may not exist in tenant yet — apply will create
  if echo "${out}" | grep -qiE '404|not found|No resource found|does not exist'; then
    echo "  not in tenant yet (apply will create)"
    return 0
  fi
  echo "::warning::import failed for ${addr}: ${out}" | head -c 800
  echo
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

echo "Entra API exposure import pass complete (platform internal only)."
