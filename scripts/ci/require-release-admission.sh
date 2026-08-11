#!/usr/bin/env bash
# Aggregate release admission (#669).
# Fail-closed: refuse Azure mutation unless every required workflow succeeded
# for the exact full commit SHA.
#
# Env:
#   COMMIT_SHA            Full git SHA to admit (required, ≥40 hex)
#   GITHUB_REPOSITORY     owner/repo (required unless --repo)
#   GH_TOKEN              Token with actions:read (required in CI)
#   REQUIRED_WORKFLOWS    Comma-separated workflow files
#                         default: 01-ci.yml,02-test.yml
#   ADMISSION_TIMEOUT_SEC Wait budget per check (default 900)
#   ADMISSION_POLL_SEC    Poll interval (default 20)
#   GH_BIN                gh CLI path/override (default: gh) — used by tests
#
# Exit: 0 admitted | 1 refused / invalid input / timeout
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: require-release-admission.sh [--sha SHA] [--repo owner/repo] [--workflows a.yml,b.yml] [--timeout SEC]

Fail-closed release admission for an exact commit SHA (#669).
EOF
}

COMMIT_SHA="${COMMIT_SHA:-}"
REPO="${GITHUB_REPOSITORY:-}"
REQUIRED_WORKFLOWS="${REQUIRED_WORKFLOWS:-01-ci.yml,02-test.yml}"
TIMEOUT_SEC="${ADMISSION_TIMEOUT_SEC:-900}"
POLL_SEC="${ADMISSION_POLL_SEC:-20}"
GH_BIN="${GH_BIN:-gh}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --sha) COMMIT_SHA="${2:-}"; shift 2 ;;
    --repo) REPO="${2:-}"; shift 2 ;;
    --workflows) REQUIRED_WORKFLOWS="${2:-}"; shift 2 ;;
    --timeout) TIMEOUT_SEC="${2:-}"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *)
      echo "::error::#669 admission: unknown arg: $1"
      usage
      exit 1
      ;;
  esac
done

is_full_sha() {
  local s="$1"
  [[ ${#s} -ge 40 ]] && [[ "$s" =~ ^[0-9a-fA-F]+$ ]]
}

if [[ -z "$COMMIT_SHA" ]]; then
  echo "::error::#669 admission: COMMIT_SHA / --sha required"
  exit 1
fi
if ! is_full_sha "$COMMIT_SHA"; then
  echo "::error::#669 admission: refused empty/short/non-hex SHA ('${COMMIT_SHA}')"
  exit 1
fi
if [[ -z "$REPO" ]]; then
  echo "::error::#669 admission: GITHUB_REPOSITORY / --repo required"
  exit 1
fi
if [[ -z "${REQUIRED_WORKFLOWS//,/}" ]]; then
  echo "::error::#669 admission: REQUIRED_WORKFLOWS empty"
  exit 1
fi

echo "Admission package SHA=$COMMIT_SHA repo=$REPO workflows=$REQUIRED_WORKFLOWS timeout=${TIMEOUT_SEC}s correlationId=${DEPLOYMENT_CORRELATION_ID:-}"

# Returns via globals: _run_id _status _conclusion
query_latest_run() {
  local workflow_file="$1"
  local out
  # shellcheck disable=SC2086
  out="$("$GH_BIN" run list --repo "$REPO" --workflow "$workflow_file" --commit "$COMMIT_SHA" --limit 1 \
    --json databaseId,status,conclusion \
    --jq 'if length == 0 then "" else (.[0] | [.databaseId // "", .status // "", .conclusion // ""] | @tsv) end' 2>/dev/null || true)"
  _run_id=""
  _status=""
  _conclusion=""
  if [[ -z "$out" ]]; then
    return 0
  fi
  # tsv: id \t status \t conclusion
  IFS=$'\t' read -r _run_id _status _conclusion <<<"$out"
}

require_success() {
  local workflow_file="$1"
  local label="$2"
  local deadline=$((SECONDS + TIMEOUT_SEC))
  local run_id status conclusion

  while (( SECONDS < deadline )); do
    query_latest_run "$workflow_file"
    run_id="${_run_id:-}"
    status="${_status:-}"
    conclusion="${_conclusion:-}"
    echo "check $label run=${run_id:-none} status=${status:-missing} conclusion=${conclusion:-none}"

    if [[ -z "$run_id" ]]; then
      echo "No $label run yet for $COMMIT_SHA — waiting..."
      sleep "$POLL_SEC"
      continue
    fi

    # Fail closed on terminal non-success without waiting out the full budget
    if [[ "$status" == "completed" ]]; then
      case "$conclusion" in
        success)
          echo "OK $label succeeded (run $run_id)"
          return 0
          ;;
        failure|cancelled|skipped|timed_out|action_required|neutral|stale|"")
          echo "::error::#669 admission fail-closed: $label conclusion=${conclusion:-empty} for SHA $COMMIT_SHA (run $run_id). Refusing Azure mutation."
          exit 1
          ;;
        *)
          echo "::error::#669 admission fail-closed: $label unknown conclusion='$conclusion' for SHA $COMMIT_SHA (run $run_id)."
          exit 1
          ;;
      esac
    fi

    # in_progress / queued / waiting / requested / pending
    sleep "$POLL_SEC"
  done

  echo "::error::#669 admission timeout waiting for $label success on $COMMIT_SHA"
  exit 1
}

IFS=',' read -r -a WF_LIST <<<"$REQUIRED_WORKFLOWS"
for wf in "${WF_LIST[@]}"; do
  wf="$(echo "$wf" | xargs)" # trim
  [[ -z "$wf" ]] && continue
  label="$wf"
  require_success "$wf" "$label"
done

echo "Release admission PASSED for $COMMIT_SHA"
exit 0
