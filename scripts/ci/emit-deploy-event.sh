#!/usr/bin/env bash
# Emit structured deployment observability events for CI (#438).
# Always prints one JSON line to stdout and appends a step-summary row.
# Optionally POSTs a customEvent to Application Insights when
# APPLICATIONINSIGHTS_CONNECTION_STRING (or APPINSIGHTS_CONNECTION_STRING) is set.
set -euo pipefail

PHASE="${1:-unknown}"
TARGET="${2:-unknown}"
STATUS="${3:-ok}"
HEALTH_URL="${4:-}"
HTTP_CODE="${5:-}"
EXTRA_JSON="${6:-{}}"

CID="${DEPLOYMENT_CORRELATION_ID:-}"
if [[ -z "$CID" ]]; then
  CID="${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-0}-${GITHUB_SHA:-unknown}"
  CID="${CID:0:80}"
fi

REPO="${GITHUB_REPOSITORY:-unknown}"
RUN_ID="${GITHUB_RUN_ID:-}"
RUN_URL=""
if [[ -n "$RUN_ID" && -n "${GITHUB_SERVER_URL:-}" && "$REPO" != "unknown" ]]; then
  RUN_URL="${GITHUB_SERVER_URL}/${REPO}/actions/runs/${RUN_ID}"
fi

TS="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
SHA="${GITHUB_SHA:-}"
ACTOR="${GITHUB_ACTOR:-}"
WORKFLOW="${GITHUB_WORKFLOW:-}"
JOB="${GITHUB_JOB:-}"
REF="${GITHUB_REF_NAME:-}"

# Build JSON payload (no secrets)
EVENT=$(python3 - "$PHASE" "$TARGET" "$STATUS" "$HEALTH_URL" "$HTTP_CODE" "$CID" "$REPO" "$RUN_ID" "$RUN_URL" "$TS" "$SHA" "$ACTOR" "$WORKFLOW" "$JOB" "$REF" "$EXTRA_JSON" <<'PY'
import json, sys
(
    phase, target, status, health_url, http_code, cid, repo, run_id, run_url,
    ts, sha, actor, workflow, job, ref, extra
) = sys.argv[1:17]
try:
    extra_obj = json.loads(extra) if extra else {}
except json.JSONDecodeError:
    extra_obj = {"extra_raw": extra}
payload = {
    "eventType": "deployment.observe",
    "timestamp": ts,
    "phase": phase,
    "target": target,
    "status": status,
    "correlationId": cid,
    "healthUrl": health_url or None,
    "httpCode": http_code or None,
    "repository": repo,
    "runId": run_id or None,
    "runUrl": run_url or None,
    "sha": sha or None,
    "actor": actor or None,
    "workflow": workflow or None,
    "job": job or None,
    "ref": ref or None,
    "extra": extra_obj,
}
print(json.dumps(payload, separators=(",", ":")))
PY
)

echo "$EVENT"
echo "::notice title=deploy.observe::$PHASE target=$TARGET status=$STATUS correlationId=$CID"

# Step summary (markdown)
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo "### Deploy observe — \`$PHASE\`"
    echo ""
    echo "| Field | Value |"
    echo "|-------|-------|"
    echo "| correlationId | \`$CID\` |"
    echo "| target | \`$TARGET\` |"
    echo "| status | \`$STATUS\` |"
    echo "| httpCode | \`${HTTP_CODE:-n/a}\` |"
    echo "| healthUrl | \`${HEALTH_URL:-n/a}\` |"
    echo "| run | ${RUN_URL:-n/a} |"
    echo ""
    echo '```json'
    echo "$EVENT"
    echo '```'
    echo ""
  } >> "$GITHUB_STEP_SUMMARY"
fi

# Optional Application Insights custom event (best-effort; never fail deploy on AI outage)
CONN="${APPLICATIONINSIGHTS_CONNECTION_STRING:-${APPINSIGHTS_CONNECTION_STRING:-}}"
if [[ -n "$CONN" ]]; then
  IKEY=$(echo "$CONN" | tr ';' '\n' | sed -n 's/^InstrumentationKey=//p' | head -n1)
  INGEST=$(echo "$CONN" | tr ';' '\n' | sed -n 's/^IngestionEndpoint=//p' | head -n1)
  INGEST="${INGEST%/}"
  if [[ -n "$IKEY" ]]; then
    ENDPOINT="${INGEST:-https://dc.services.visualstudio.com}/v2/track"
    BODY=$(python3 - "$EVENT" "$IKEY" "$TS" <<'PY'
import json, sys
event = json.loads(sys.argv[1])
ikey = sys.argv[2]
ts = sys.argv[3]
envelope = {
    "name": "Microsoft.ApplicationInsights.Event",
    "time": ts,
    "iKey": ikey,
    "tags": {
        "ai.cloud.role": "github-actions-deploy",
        "ai.operation.id": event.get("correlationId") or "",
        "ai.operation.name": "deploy.%s.%s" % (event.get("target"), event.get("phase")),
    },
    "data": {
        "baseType": "EventData",
        "baseData": {
            "ver": 2,
            "name": "DeploymentObserve",
            "properties": {k: ("" if v is None else str(v)) for k, v in event.items() if k != "extra"},
            "measurements": {},
        },
    },
}
if event.get("httpCode") and str(event["httpCode"]).isdigit():
    envelope["data"]["baseData"]["measurements"]["httpCode"] = float(event["httpCode"])
print(json.dumps(envelope))
PY
)
    set +e
    HTTP_AI=$(curl -sS -o /tmp/ai-track.out -w "%{http_code}" \
      -H "Content-Type: application/json" \
      -X POST "$ENDPOINT" \
      --data "$BODY" \
      --max-time 10 2>/tmp/ai-track.err)
    set -e
    echo "app_insights_track_http=${HTTP_AI:-error}"
  fi
fi

# Export correlation for subsequent steps
if [[ -n "${GITHUB_ENV:-}" ]]; then
  echo "DEPLOYMENT_CORRELATION_ID=$CID" >> "$GITHUB_ENV"
fi
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "correlation_id=$CID" >> "$GITHUB_OUTPUT"
  if [[ -n "$HTTP_CODE" ]]; then
    echo "http_code=$HTTP_CODE" >> "$GITHUB_OUTPUT"
  fi
fi
