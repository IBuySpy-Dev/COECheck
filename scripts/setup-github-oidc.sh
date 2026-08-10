#!/usr/bin/env bash
# setup-github-oidc.sh — Create/update Azure AD federated credentials for GitHub Actions OIDC
#
# Usage:
#   ./scripts/setup-github-oidc.sh \
#     --subscription-id <SUB_ID> \
#     --tenant-id <TENANT_ID> \
#     --app-name <APP_DISPLAY_NAME> \
#     --github-repo <owner/repo> \
#     [--github-oidc-issuer URL | --enterprise-slug SLUG] \
#     [--dry-run]
#
# Enterprise OIDC issuer (#359 / AADSTS700211):
#   Resolution: --github-oidc-issuer | GITHUB_OIDC_ISSUER | --enterprise-slug |
#   GITHUB_ENTERPRISE_SLUG | owner heuristic (IBuySpy-Dev→ibuyspy) | gh org API | public default

set -euo pipefail

DRY_RUN=false
APP_NAME=""
SUBSCRIPTION_ID=""
TENANT_ID=""
GITHUB_REPO=""
GITHUB_OIDC_ISSUER_ARG=""
ENTERPRISE_SLUG_ARG=""
PUBLIC_ISSUER="https://token.actions.githubusercontent.com"

usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Required:
  --subscription-id ID       Azure subscription ID
  --tenant-id ID             Azure tenant ID
  --app-name NAME            Display name for the Azure AD app registration
  --github-repo OWNER/REPO   GitHub repository (e.g. contoso/myapp)

Optional:
  --github-oidc-issuer URL   Full OIDC issuer (overrides slug/auto-detect)
  --enterprise-slug SLUG     GHEC enterprise slug → issuer …/SLUG
  --dry-run                  Show what would be done without making changes
  -h, --help                 Show this help message

Env:
  GITHUB_OIDC_ISSUER         Same as --github-oidc-issuer
  GITHUB_ENTERPRISE_SLUG     Same as --enterprise-slug
EOF
  exit "${1:-0}"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --subscription-id)     SUBSCRIPTION_ID="$2"; shift 2 ;;
    --tenant-id)           TENANT_ID="$2"; shift 2 ;;
    --app-name)            APP_NAME="$2"; shift 2 ;;
    --github-repo)         GITHUB_REPO="$2"; shift 2 ;;
    --github-oidc-issuer)  GITHUB_OIDC_ISSUER_ARG="$2"; shift 2 ;;
    --enterprise-slug)     ENTERPRISE_SLUG_ARG="$2"; shift 2 ;;
    --dry-run)             DRY_RUN=true; shift ;;
    -h|--help)             usage 0 ;;
    *) echo "Unknown option: $1"; usage 1 ;;
  esac
done

missing=""
[[ -z "$SUBSCRIPTION_ID" ]] && missing="$missing --subscription-id"
[[ -z "$TENANT_ID" ]]       && missing="$missing --tenant-id"
[[ -z "$APP_NAME" ]]        && missing="$missing --app-name"
[[ -z "$GITHUB_REPO" ]]     && missing="$missing --github-repo"

if [[ -n "$missing" ]]; then
  echo "❌ Missing required parameters:$missing"
  usage 1
fi

if ! command -v az &>/dev/null; then
  echo "❌ Azure CLI (az) is required but not found. Install from https://aka.ms/install-azure-cli"
  exit 1
fi

if ! az account show &>/dev/null; then
  echo "❌ Not logged into Azure CLI. Run 'az login' first."
  exit 1
fi

log()  { echo "ℹ️  $*"; }
ok()   { echo "✅ $*"; }
warn() { echo "⚠️  $*"; }
dry()  { echo "[DRY-RUN] $*"; }

resolve_oidc_issuer() {
  if [[ -n "${GITHUB_OIDC_ISSUER_ARG}" ]]; then
    echo "${GITHUB_OIDC_ISSUER_ARG%/}"
    return
  fi
  if [[ -n "${GITHUB_OIDC_ISSUER:-}" ]]; then
    echo "${GITHUB_OIDC_ISSUER%/}"
    return
  fi
  local slug="${ENTERPRISE_SLUG_ARG:-${GITHUB_ENTERPRISE_SLUG:-}}"
  if [[ -n "$slug" ]]; then
    echo "${PUBLIC_ISSUER}/${slug}"
    return
  fi
  local owner="${GITHUB_REPO%%/*}"
  case "${owner,,}" in
    ibuyspy-dev|ibuyspy)
      echo "${PUBLIC_ISSUER}/ibuyspy"
      return
      ;;
  esac
  if command -v gh &>/dev/null; then
    local ent
    ent=$(gh api "orgs/${owner}" --jq '.enterprise.slug // empty' 2>/dev/null || true)
    if [[ -n "$ent" ]]; then
      echo "${PUBLIC_ISSUER}/${ent}"
      return
    fi
  fi
  warn "Using public GitHub OIDC issuer. If login fails with AADSTS700211, re-run with --enterprise-slug <slug> or --github-oidc-issuer." >&2
  echo "$PUBLIC_ISSUER"
}

normalize_subject_repo() {
  local r="$1"
  r="${r%.git}"
  r="${r#https://github.com/}"
  r="${r#git@github.com:}"
  r="${r%/}"
  echo "$r"
}

add_federated_credential() {
  local app_object_id="$1"
  local cred_name="$2"
  local subject="$3"
  local description="$4"
  local issuer="$5"

  existing=$(az ad app federated-credential list \
    --id "$app_object_id" \
    --query "[?name=='$cred_name'].name" -o tsv 2>/dev/null || echo "")

  local params
  params=$(printf '%s' "{
    \"name\": \"$cred_name\",
    \"issuer\": \"$issuer\",
    \"subject\": \"$subject\",
    \"audiences\": [\"api://AzureADTokenExchange\"],
    \"description\": \"$description\"
  }")

  if [[ -n "$existing" ]]; then
    log "Federated credential '$cred_name' already exists — updating"
    if [[ "$DRY_RUN" == "true" ]]; then
      dry "Would update federated credential '$cred_name' (subject: $subject, issuer: $issuer)"
      return
    fi
    az ad app federated-credential update \
      --id "$app_object_id" \
      --federated-credential-id "$cred_name" \
      --parameters "$params" --output none
    ok "Updated federated credential: $cred_name"
  else
    if [[ "$DRY_RUN" == "true" ]]; then
      dry "Would create federated credential '$cred_name' (subject: $subject, issuer: $issuer)"
      return
    fi
    az ad app federated-credential create \
      --id "$app_object_id" \
      --parameters "$params" --output none
    ok "Created federated credential: $cred_name"
  fi
}

GITHUB_REPO=$(normalize_subject_repo "$GITHUB_REPO")
OIDC_ISSUER=$(resolve_oidc_issuer)

echo "🚀 GitHub Actions OIDC Setup"
echo "============================"
log "Subscription : $SUBSCRIPTION_ID"
log "Tenant       : $TENANT_ID"
log "App Name     : $APP_NAME"
log "GitHub Repo  : $GITHUB_REPO"
log "OIDC issuer  : $OIDC_ISSUER"
[[ "$DRY_RUN" == "true" ]] && warn "DRY-RUN mode — no changes will be made"
echo ""

az account set --subscription "$SUBSCRIPTION_ID" --output none

log "Looking for existing app registration '$APP_NAME'..."
APP_ID=$(az ad app list --display-name "$APP_NAME" --query "[0].appId" -o tsv 2>/dev/null || echo "")
APP_OBJECT_ID=$(az ad app list --display-name "$APP_NAME" --query "[0].id" -o tsv 2>/dev/null || echo "")

if [[ -n "$APP_ID" && -n "$APP_OBJECT_ID" ]]; then
  log "Found existing app registration: $APP_ID (object: $APP_OBJECT_ID)"
else
  if [[ "$DRY_RUN" == "true" ]]; then
    dry "Would create app registration '$APP_NAME'"
    APP_ID="<would-be-created>"
    APP_OBJECT_ID="<would-be-created>"
  else
    log "Creating app registration '$APP_NAME'..."
    APP_OBJECT_ID=$(az ad app create --display-name "$APP_NAME" --query id -o tsv)
    APP_ID=$(az ad app show --id "$APP_OBJECT_ID" --query appId -o tsv)
    ok "Created app registration: $APP_ID"
  fi
fi

if [[ "$DRY_RUN" != "true" && "$APP_ID" != "<would-be-created>" ]]; then
  SP_ID=$(az ad sp list --filter "appId eq '$APP_ID'" --query "[0].id" -o tsv 2>/dev/null || echo "")
  if [[ -z "$SP_ID" ]]; then
    log "Creating service principal..."
    az ad sp create --id "$APP_ID" --output none
    ok "Service principal created"
  else
    log "Service principal already exists: $SP_ID"
  fi
else
  [[ "$DRY_RUN" == "true" ]] && dry "Would ensure service principal exists"
fi

echo ""
log "Configuring federated identity credentials for GitHub Actions..."

for env_name in dev staging prod; do
  add_federated_credential "$APP_OBJECT_ID" \
    "github-actions-env-${env_name}" \
    "repo:${GITHUB_REPO}:environment:${env_name}" \
    "GitHub Actions OIDC for ${GITHUB_REPO} environment ${env_name}" \
    "$OIDC_ISSUER"
done

add_federated_credential "$APP_OBJECT_ID" \
  "github-actions-branch-master" \
  "repo:${GITHUB_REPO}:ref:refs/heads/master" \
  "GitHub Actions OIDC for ${GITHUB_REPO} branch master" \
  "$OIDC_ISSUER"

add_federated_credential "$APP_OBJECT_ID" \
  "github-actions-pull-request" \
  "repo:${GITHUB_REPO}:pull_request" \
  "GitHub Actions OIDC for ${GITHUB_REPO} pull requests" \
  "$OIDC_ISSUER"

echo ""
echo "════════════════════════════════════════════════════════"
echo "✅ OIDC setup complete!"
echo ""
echo "📋 Values for GitHub Secrets:"
echo "   AZURE_CLIENT_ID       = $APP_ID"
echo "   AZURE_TENANT_ID       = $TENANT_ID"
echo "   AZURE_SUBSCRIPTION_ID = $SUBSCRIPTION_ID"
echo "   (optional) TF_VAR_github_oidc_issuer = $OIDC_ISSUER"
echo ""
echo "📝 Next steps:"
echo "   1. Set the above as GitHub repository secrets (or use set-github-secrets-from-terraform.ps1)"
echo "   2. Ensure the service principal has required RBAC roles (use bootstrap-permissions.ps1)"
echo "   3. Confirm FIC issuer matches the JWT iss claim (AADSTS700211 = mismatch)"
echo "════════════════════════════════════════════════════════"