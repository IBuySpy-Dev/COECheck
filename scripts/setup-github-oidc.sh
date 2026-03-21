#!/usr/bin/env bash
# setup-github-oidc.sh — Create/update Azure AD federated credentials for GitHub Actions OIDC
#
# Usage:
#   ./scripts/setup-github-oidc.sh \
#     --subscription-id <SUB_ID> \
#     --tenant-id <TENANT_ID> \
#     --app-name <APP_DISPLAY_NAME> \
#     --github-repo <owner/repo> \
#     [--dry-run]
#
# Creates an Azure AD app registration (or reuses an existing one) and configures
# federated identity credentials so GitHub Actions can authenticate via OIDC.
# Idempotent — safe to re-run.

set -euo pipefail

# ── Defaults ────────────────────────────────────────────────────────────────
DRY_RUN=false
APP_NAME=""
SUBSCRIPTION_ID=""
TENANT_ID=""
GITHUB_REPO=""

# ── Parse arguments ─────────────────────────────────────────────────────────
usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Required:
  --subscription-id ID    Azure subscription ID
  --tenant-id ID          Azure tenant ID
  --app-name NAME         Display name for the Azure AD app registration
  --github-repo OWNER/REPO  GitHub repository (e.g. contoso/myapp)

Optional:
  --dry-run               Show what would be done without making changes
  -h, --help              Show this help message
EOF
  exit "${1:-0}"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --subscription-id) SUBSCRIPTION_ID="$2"; shift 2 ;;
    --tenant-id)       TENANT_ID="$2"; shift 2 ;;
    --app-name)        APP_NAME="$2"; shift 2 ;;
    --github-repo)     GITHUB_REPO="$2"; shift 2 ;;
    --dry-run)         DRY_RUN=true; shift ;;
    -h|--help)         usage 0 ;;
    *) echo "Unknown option: $1"; usage 1 ;;
  esac
done

# ── Validate required parameters ────────────────────────────────────────────
missing=""
[[ -z "$SUBSCRIPTION_ID" ]] && missing="$missing --subscription-id"
[[ -z "$TENANT_ID" ]]       && missing="$missing --tenant-id"
[[ -z "$APP_NAME" ]]        && missing="$missing --app-name"
[[ -z "$GITHUB_REPO" ]]     && missing="$missing --github-repo"

if [[ -n "$missing" ]]; then
  echo "❌ Missing required parameters:$missing"
  usage 1
fi

# ── Validate tooling ────────────────────────────────────────────────────────
if ! command -v az &>/dev/null; then
  echo "❌ Azure CLI (az) is required but not found. Install from https://aka.ms/install-azure-cli"
  exit 1
fi

if ! az account show &>/dev/null; then
  echo "❌ Not logged into Azure CLI. Run 'az login' first."
  exit 1
fi

# ── Helpers ──────────────────────────────────────────────────────────────────
log()  { echo "ℹ️  $*"; }
ok()   { echo "✅ $*"; }
warn() { echo "⚠️  $*"; }
dry()  { echo "[DRY-RUN] $*"; }

add_federated_credential() {
  local app_object_id="$1"
  local cred_name="$2"
  local subject="$3"
  local description="$4"

  # Check if credential already exists
  existing=$(az ad app federated-credential list \
    --id "$app_object_id" \
    --query "[?name=='$cred_name'].name" -o tsv 2>/dev/null || echo "")

  if [[ -n "$existing" ]]; then
    log "Federated credential '$cred_name' already exists — updating"
    if [[ "$DRY_RUN" == "true" ]]; then
      dry "Would update federated credential '$cred_name' (subject: $subject)"
      return
    fi
    az ad app federated-credential update \
      --id "$app_object_id" \
      --federated-credential-id "$cred_name" \
      --parameters "{
        \"name\": \"$cred_name\",
        \"issuer\": \"https://token.actions.githubusercontent.com\",
        \"subject\": \"$subject\",
        \"audiences\": [\"api://AzureADTokenExchange\"],
        \"description\": \"$description\"
      }" --output none
    ok "Updated federated credential: $cred_name"
  else
    if [[ "$DRY_RUN" == "true" ]]; then
      dry "Would create federated credential '$cred_name' (subject: $subject)"
      return
    fi
    az ad app federated-credential create \
      --id "$app_object_id" \
      --parameters "{
        \"name\": \"$cred_name\",
        \"issuer\": \"https://token.actions.githubusercontent.com\",
        \"subject\": \"$subject\",
        \"audiences\": [\"api://AzureADTokenExchange\"],
        \"description\": \"$description\"
      }" --output none
    ok "Created federated credential: $cred_name"
  fi
}

# ── Main ─────────────────────────────────────────────────────────────────────
echo "🚀 GitHub Actions OIDC Setup"
echo "============================"
log "Subscription : $SUBSCRIPTION_ID"
log "Tenant       : $TENANT_ID"
log "App Name     : $APP_NAME"
log "GitHub Repo  : $GITHUB_REPO"
[[ "$DRY_RUN" == "true" ]] && warn "DRY-RUN mode — no changes will be made"
echo ""

# Set subscription context
az account set --subscription "$SUBSCRIPTION_ID" --output none

# 1) Create or find the app registration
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

# 2) Ensure service principal exists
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

# 3) Add federated identity credentials
echo ""
log "Configuring federated identity credentials for GitHub Actions..."

# Environment-based credentials
for env_name in prod dev; do
  add_federated_credential "$APP_OBJECT_ID" \
    "github-actions-env-${env_name}" \
    "repo:${GITHUB_REPO}:environment:${env_name}" \
    "GitHub Actions OIDC for ${GITHUB_REPO} environment ${env_name}"
done

# Branch-based credential (master)
add_federated_credential "$APP_OBJECT_ID" \
  "github-actions-branch-master" \
  "repo:${GITHUB_REPO}:ref:refs/heads/master" \
  "GitHub Actions OIDC for ${GITHUB_REPO} branch master"

# Pull request credential
add_federated_credential "$APP_OBJECT_ID" \
  "github-actions-pull-request" \
  "repo:${GITHUB_REPO}:pull_request" \
  "GitHub Actions OIDC for ${GITHUB_REPO} pull requests"

# 4) Summary
echo ""
echo "════════════════════════════════════════════════════════"
echo "✅ OIDC setup complete!"
echo ""
echo "📋 Values for GitHub Secrets:"
echo "   AZURE_CLIENT_ID       = $APP_ID"
echo "   AZURE_TENANT_ID       = $TENANT_ID"
echo "   AZURE_SUBSCRIPTION_ID = $SUBSCRIPTION_ID"
echo ""
echo "📝 Next steps:"
echo "   1. Set the above as GitHub repository secrets (or use set-github-secrets-from-terraform.ps1)"
echo "   2. Ensure the service principal has required RBAC roles (use bootstrap-permissions.ps1)"
echo "════════════════════════════════════════════════════════"
