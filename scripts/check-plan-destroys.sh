#!/usr/bin/env bash
# Surface destroy actions in a Terraform plan before apply (#773, from #771).
#
# Static diff analysis cannot catch destroys that emerge from state and resource-address
# semantics rather than changed text. #771 was exactly that: a resource moved between
# files with its address reused and application_id repointed, producing a destroy that
# appeared nowhere in the diff.
#
# Usage:
#   check-plan-destroys.sh <plan-file> [--protected-types "regex"] [--format github|text]
#
# Exit codes:
#   0 - no destroys, or destroys affect only unprotected resource types
#   1 - usage / tooling error
#   2 - destroys affect protected resource types (caller decides whether to block)

set -euo pipefail

PLAN_FILE="${1:-}"
shift || true

# Identity, access, and secret-bearing resources. Deleting these breaks authentication
# with no self-healing path once state is gone.
PROTECTED_TYPES='^(azuread_|azurerm_role_assignment|azurerm_key_vault|azurerm_user_assigned_identity)'
FORMAT="text"

while [ $# -gt 0 ]; do
  case "$1" in
    --protected-types) PROTECTED_TYPES="$2"; shift 2 ;;
    --format)          FORMAT="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
done

if [ -z "$PLAN_FILE" ]; then
  echo "Usage: check-plan-destroys.sh <plan-file> [--protected-types REGEX] [--format github|text]" >&2
  exit 1
fi

if [ ! -f "$PLAN_FILE" ]; then
  echo "Plan file not found: $PLAN_FILE" >&2
  exit 1
fi

for tool in terraform jq; do
  command -v "$tool" >/dev/null 2>&1 || { echo "Required tool not found: $tool" >&2; exit 1; }
done

PLAN_JSON="$(mktemp)"
trap 'rm -f "$PLAN_JSON"' EXIT

terraform show -json "$PLAN_FILE" > "$PLAN_JSON"

# A "delete" action covers both plain destroys and the destroy half of a
# destroy-then-recreate (which Terraform reports as ["delete","create"] or
# ["create","delete"] depending on create_before_destroy).
DESTROYS="$(jq -r '
  .resource_changes[]?
  | select(.change.actions | index("delete"))
  | "\(.address)\t\(.change.actions | join(","))"
' "$PLAN_JSON")"

if [ -z "$DESTROYS" ]; then
  echo "No destroy actions in plan."
  exit 0
fi

PROTECTED="$(echo "$DESTROYS" | grep -E "	" | awk -F'\t' '{print $1}' | grep -E "$PROTECTED_TYPES" || true)"

COUNT="$(echo "$DESTROYS" | grep -c . || true)"
PROTECTED_COUNT="$(echo "$PROTECTED" | grep -c . || true)"

if [ "$FORMAT" = "github" ]; then
  {
    echo "## Terraform plan contains destroy actions"
    echo
    echo "This plan will **delete $COUNT resource(s)**. Review before approving."
    echo
    echo "| Resource | Actions |"
    echo "|---|---|"
    echo "$DESTROYS" | awk -F'\t' '{printf "| `%s` | %s |\n", $1, $2}'
    echo
    if [ "$PROTECTED_COUNT" -gt 0 ]; then
      echo "### Protected resources affected"
      echo
      echo "$PROTECTED_COUNT of these are identity, access, or secret-bearing resources."
      echo "Deleting them can break authentication with no self-healing path once state is gone"
      echo "(see #771)."
      echo
      echo "$PROTECTED" | while read -r addr; do
        [ -n "$addr" ] && echo "- \`$addr\`"
      done
      echo
      echo "Confirm this is intended before applying."
    fi
  }
else
  echo "Plan will delete $COUNT resource(s):"
  echo "$DESTROYS" | awk -F'\t' '{printf "  %s -> %s\n", $1, $2}'
  if [ "$PROTECTED_COUNT" -gt 0 ]; then
    echo
    echo "WARNING: $PROTECTED_COUNT protected resource(s) affected:"
    echo "$PROTECTED" | while read -r addr; do
      [ -n "$addr" ] && echo "  $addr"
    done
  fi
fi

if [ "$PROTECTED_COUNT" -gt 0 ]; then
  exit 2
fi

exit 0
