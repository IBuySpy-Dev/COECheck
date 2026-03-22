#!/usr/bin/env bash
# =============================================================================
# NextRung Infrastructure Bootstrap
# =============================================================================
# Single-command setup for Terraform remote state, configuration files,
# and initialization. Reduces 12+ manual steps to one command.
#
# Usage:
#   ./scripts/bootstrap-infra.sh \
#     --subscription YOUR_SUBSCRIPTION_ID \
#     --location "Sweden Central" \
#     --env dev
#
#   ./scripts/bootstrap-infra.sh --dry-run   # Preview without executing
#
# Prerequisites: az CLI, terraform, jq
# =============================================================================

set -euo pipefail

# ── Defaults ──────────────────────────────────────────────────────────────────
LOCATION="Sweden Central"
ENV_SUFFIX=""
SUBSCRIPTION_ID=""
TENANT_ID=""
STATE_RG="rg-coecheck-STATE"
STATE_STORAGE=""          # derived from env suffix if not provided
STATE_CONTAINER="tfstate"
STATE_KEY="coecheck/terraform.tfstate"
DRY_RUN=false
SKIP_INIT=false
GITHUB_REPO=""            # optional: YOUR_ORG/YOUR_REPO
TF_DIR=""                 # resolved at runtime

# ── Colors ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BLUE='\033[0;34m'; NC='\033[0m'

info()  { echo -e "${CYAN}ℹ️  $*${NC}"; }
ok()    { echo -e "${GREEN}✅ $*${NC}"; }
warn()  { echo -e "${YELLOW}⚠️  $*${NC}"; }
err()   { echo -e "${RED}❌ $*${NC}" >&2; }
step()  { echo -e "\n${BLUE}── $* ──${NC}"; }

# ── Usage ─────────────────────────────────────────────────────────────────────
usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Bootstrap NextRung infrastructure: remote state storage, config files,
and Terraform initialization.

Required:
  --subscription ID    Azure subscription ID
  --env SUFFIX         Environment suffix (e.g. dev, staging, prod)

Optional:
  --location LOC       Azure region (default: "Sweden Central")
  --tenant ID          Azure tenant ID (auto-detected if omitted)
  --state-rg NAME      State resource group (default: rg-coecheck-STATE)
  --state-storage NAME State storage account (default: stcoecheckstate<suffix>)
  --state-container N  State blob container (default: tfstate)
  --github-repo ORG/R  GitHub org/repo for OIDC subjects
  --skip-init          Skip terraform init step
  --dry-run            Show what would happen without executing
  -h, --help           Show this help message

Examples:
  # Interactive — prompts for missing values
  $(basename "$0")

  # Fully non-interactive
  $(basename "$0") --subscription 00000000-0000-0000-0000-000000000000 \\
    --env dev --location "Sweden Central"

  # Dry run
  $(basename "$0") --subscription 00000000-0000-0000-0000-000000000000 \\
    --env dev --dry-run
EOF
  exit 0
}

# ── Parse arguments ───────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --subscription)   SUBSCRIPTION_ID="$2"; shift 2 ;;
    --env)            ENV_SUFFIX="$2"; shift 2 ;;
    --location)       LOCATION="$2"; shift 2 ;;
    --tenant)         TENANT_ID="$2"; shift 2 ;;
    --state-rg)       STATE_RG="$2"; shift 2 ;;
    --state-storage)  STATE_STORAGE="$2"; shift 2 ;;
    --state-container) STATE_CONTAINER="$2"; shift 2 ;;
    --github-repo)    GITHUB_REPO="$2"; shift 2 ;;
    --skip-init)      SKIP_INIT=true; shift ;;
    --dry-run)        DRY_RUN=true; shift ;;
    -h|--help)        usage ;;
    *)                err "Unknown option: $1"; usage ;;
  esac
done

# ── Resolve TF directory ─────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TF_DIR="$REPO_ROOT/iac/TF"

if [[ ! -d "$TF_DIR" ]]; then
  err "Terraform directory not found: $TF_DIR"
  exit 1
fi

# ── Prerequisite checks ──────────────────────────────────────────────────────
step "Checking prerequisites"

check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    err "$1 is required but not found in PATH."
    err "Install it and re-run this script."
    return 1
  fi
  ok "$1 found ($(command -v "$1"))"
}

PREREQ_OK=true
check_cmd az        || PREREQ_OK=false
check_cmd terraform || PREREQ_OK=false
check_cmd jq        || PREREQ_OK=false

if [[ "$PREREQ_OK" != "true" ]]; then
  err "Missing prerequisites — install the tools above and retry."
  exit 1
fi

# ── Interactive prompts for missing values ────────────────────────────────────
prompt_value() {
  local var_name="$1" prompt_text="$2" default="$3"
  local current_val="${!var_name}"
  if [[ -z "$current_val" ]]; then
    if [[ -n "$default" ]]; then
      read -rp "$prompt_text [$default]: " current_val
      current_val="${current_val:-$default}"
    else
      read -rp "$prompt_text: " current_val
    fi
    if [[ -z "$current_val" ]]; then
      err "$var_name is required."
      exit 1
    fi
    eval "$var_name=\"$current_val\""
  fi
}

prompt_value SUBSCRIPTION_ID "Azure Subscription ID" ""
prompt_value ENV_SUFFIX      "Environment suffix (dev, staging, prod)" "dev"
prompt_value LOCATION        "Azure location" "$LOCATION"

# Derive state storage account name if not provided
if [[ -z "$STATE_STORAGE" ]]; then
  # Storage account names: 3-24 chars, lowercase alphanumeric only
  STATE_STORAGE="stcoecheckstate${ENV_SUFFIX}"
fi

# ── Azure login check ────────────────────────────────────────────────────────
step "Checking Azure authentication"

if az account show &>/dev/null; then
  CURRENT_ACCOUNT=$(az account show --query '{name:name, id:id}' -o tsv 2>/dev/null)
  ok "Already logged in: $CURRENT_ACCOUNT"
else
  info "Not logged in — launching az login..."
  if [[ "$DRY_RUN" == "true" ]]; then
    info "[DRY RUN] Would run: az login"
  else
    az login
  fi
fi

# Auto-detect tenant ID if not provided
if [[ -z "$TENANT_ID" ]]; then
  if [[ "$DRY_RUN" == "true" ]]; then
    TENANT_ID="AUTO_DETECTED_TENANT_ID"
    info "[DRY RUN] Would auto-detect tenant ID"
  else
    TENANT_ID=$(az account show --subscription "$SUBSCRIPTION_ID" --query tenantId -o tsv 2>/dev/null || true)
    if [[ -z "$TENANT_ID" ]]; then
      err "Could not auto-detect tenant ID. Provide it with --tenant."
      exit 1
    fi
    ok "Auto-detected tenant ID: $TENANT_ID"
  fi
fi

# ── Set subscription ─────────────────────────────────────────────────────────
step "Setting Azure subscription"
info "Subscription: $SUBSCRIPTION_ID"
if [[ "$DRY_RUN" == "true" ]]; then
  info "[DRY RUN] Would run: az account set --subscription $SUBSCRIPTION_ID"
else
  az account set --subscription "$SUBSCRIPTION_ID"
  ok "Subscription set"
fi

# ── Summary ───────────────────────────────────────────────────────────────────
step "Configuration summary"
cat <<EOF
  Environment suffix:  $ENV_SUFFIX
  Subscription ID:     $SUBSCRIPTION_ID
  Tenant ID:           $TENANT_ID
  Location:            $LOCATION
  State RG:            $STATE_RG
  State Storage:       $STATE_STORAGE
  State Container:     $STATE_CONTAINER
  State Key:           $STATE_KEY
  Terraform dir:       $TF_DIR
  Dry run:             $DRY_RUN
EOF

if [[ "$DRY_RUN" == "false" ]]; then
  echo ""
  read -rp "Proceed with these settings? [Y/n]: " CONFIRM
  CONFIRM="${CONFIRM:-Y}"
  if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
    info "Aborted."
    exit 0
  fi
fi

# ── Helper: run or dry-run ────────────────────────────────────────────────────
run_cmd() {
  if [[ "$DRY_RUN" == "true" ]]; then
    info "[DRY RUN] $*"
  else
    "$@"
  fi
}

# ── Step 1: Create state resource group ───────────────────────────────────────
step "Step 1/6 — Create state resource group"
info "Resource group: $STATE_RG in $LOCATION"
run_cmd az group create \
  --name "$STATE_RG" \
  --location "$LOCATION" \
  --output none

ok "Resource group ready: $STATE_RG"

# ── Step 2: Create state storage account ──────────────────────────────────────
step "Step 2/6 — Create state storage account"
info "Storage account: $STATE_STORAGE"

if [[ "$DRY_RUN" == "true" ]]; then
  info "[DRY RUN] Would create storage account $STATE_STORAGE (StorageV2, Standard_LRS)"
else
  EXISTING=$(az storage account check-name --name "$STATE_STORAGE" --query nameAvailable -o tsv 2>/dev/null || echo "unknown")
  if [[ "$EXISTING" == "true" ]]; then
    az storage account create \
      --name "$STATE_STORAGE" \
      --resource-group "$STATE_RG" \
      --location "$LOCATION" \
      --sku Standard_LRS \
      --kind StorageV2 \
      --output none
    ok "Storage account created: $STATE_STORAGE"
  else
    info "Storage account already exists or name unavailable — skipping create"
  fi
fi

# ── Step 3: Create blob container ─────────────────────────────────────────────
step "Step 3/6 — Create blob container"
info "Container: $STATE_CONTAINER on $STATE_STORAGE"
run_cmd az storage container create \
  --account-name "$STATE_STORAGE" \
  --name "$STATE_CONTAINER" \
  --auth-mode login \
  --output none

ok "Blob container ready: $STATE_CONTAINER"

# ── Step 4: Assign Storage Blob Data Contributor role ─────────────────────────
step "Step 4/6 — Assign RBAC for state access"

if [[ "$DRY_RUN" == "true" ]]; then
  info "[DRY RUN] Would assign 'Storage Blob Data Contributor' on $STATE_STORAGE"
else
  PRINCIPAL_ID=$(az ad signed-in-user show --query id -o tsv 2>/dev/null || true)
  if [[ -n "$PRINCIPAL_ID" ]]; then
    SCOPE="/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$STATE_RG/providers/Microsoft.Storage/storageAccounts/$STATE_STORAGE"
    info "Assigning Storage Blob Data Contributor to $PRINCIPAL_ID"
    az role assignment create \
      --assignee-object-id "$PRINCIPAL_ID" \
      --role "Storage Blob Data Contributor" \
      --scope "$SCOPE" \
      --output none 2>/dev/null || true
    ok "RBAC role assigned (or already exists)"
  else
    warn "Could not detect signed-in user — assign 'Storage Blob Data Contributor' manually"
  fi
fi

# ── Step 5: Generate configuration files ──────────────────────────────────────
step "Step 5/6 — Generate configuration files"

# --- backend.hcl ---
BACKEND_EXAMPLE="$TF_DIR/backend.hcl.example"
BACKEND_FILE="$TF_DIR/backend.hcl"

if [[ -f "$BACKEND_FILE" ]]; then
  warn "backend.hcl already exists — backing up to backend.hcl.bak"
  if [[ "$DRY_RUN" == "false" ]]; then
    cp "$BACKEND_FILE" "$BACKEND_FILE.bak"
  fi
fi

info "Generating backend.hcl from template"
if [[ "$DRY_RUN" == "true" ]]; then
  info "[DRY RUN] Would write backend.hcl with state storage values"
else
  cat > "$BACKEND_FILE" <<BACKEND
# Auto-generated by bootstrap-infra.sh — do not commit (gitignored)
# AzureRM backend config via Azure AD (no account keys)

resource_group_name  = "${STATE_RG}"
storage_account_name = "${STATE_STORAGE}"
container_name       = "${STATE_CONTAINER}"
key                  = "${STATE_KEY}"
subscription_id      = "${SUBSCRIPTION_ID}"
tenant_id            = "${TENANT_ID}"
BACKEND
  ok "Created: $BACKEND_FILE"
fi

# --- terraform.tfvars ---
TFVARS_EXAMPLE="$TF_DIR/terraform.tfvars.example"
TFVARS_FILE="$TF_DIR/terraform.tfvars"

if [[ -f "$TFVARS_FILE" ]]; then
  warn "terraform.tfvars already exists — keeping existing file"
  info "To regenerate, delete terraform.tfvars and re-run this script"
else
  info "Generating terraform.tfvars from template"
  if [[ "$DRY_RUN" == "true" ]]; then
    info "[DRY RUN] Would write terraform.tfvars with environment values"
  else
    if [[ -f "$TFVARS_EXAMPLE" ]]; then
      # Replace placeholders with actual values
      sed \
        -e "s/YOUR_ENV_ID/${ENV_SUFFIX}/g" \
        -e "s/YOURENVID/${ENV_SUFFIX}/g" \
        -e "s/YOUR_SUBSCRIPTION_ID/${SUBSCRIPTION_ID}/g" \
        -e "s/YOUR_TENANT_ID/${TENANT_ID}/g" \
        -e "s|YOUR_ORG/YOUR_REPO|${GITHUB_REPO:-YOUR_ORG/YOUR_REPO}|g" \
        "$TFVARS_EXAMPLE" > "$TFVARS_FILE"
      ok "Created: $TFVARS_FILE"
      warn "Review terraform.tfvars and update remaining YOUR_* placeholders"
    else
      warn "Template not found: $TFVARS_EXAMPLE — skipping terraform.tfvars generation"
    fi
  fi
fi

# ── Step 6: Terraform init ────────────────────────────────────────────────────
step "Step 6/6 — Initialize Terraform"

if [[ "$SKIP_INIT" == "true" ]]; then
  info "Skipping terraform init (--skip-init flag set)"
elif [[ "$DRY_RUN" == "true" ]]; then
  info "[DRY RUN] Would run: terraform -chdir=$TF_DIR init -backend-config=backend.hcl"
else
  info "Running terraform init..."
  terraform -chdir="$TF_DIR" init -backend-config="$BACKEND_FILE"
  ok "Terraform initialized"
fi

# ── Done ──────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  Bootstrap complete!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo "📝 Next steps:"
echo "  1. Review and edit:  iac/TF/terraform.tfvars"
echo "     - Update any remaining YOUR_* placeholders"
echo "     - Verify IP ranges and redirect URIs"
echo "  2. (Optional) Grant deployment permissions:"
echo "     ./scripts/bootstrap-permissions.sh"
echo "  3. Plan:   terraform -chdir=iac/TF plan"
echo "  4. Apply:  terraform -chdir=iac/TF apply"
echo ""
if [[ "$DRY_RUN" == "true" ]]; then
  echo -e "${YELLOW}This was a dry run — no changes were made.${NC}"
  echo "Re-run without --dry-run to execute."
fi
