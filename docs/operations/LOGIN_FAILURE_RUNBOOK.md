# Login Failure Runbook

**Issue**: #316  
**Goal**: Detect production login outages in under 5 minutes (vs 30+ minute manual diagnosis).

## Alerts (IaC)

Defined in `iac/TF/modules/app_insights/`:

| Alert | Signal | Default window | Severity |
|-------|--------|----------------|----------|
| `*-failed-requests` | `requests/failed` count | 5 min | 2 |
| `*-exceptions` | `exceptions/count` | 5 min | 2 |
| `*-http-401` | `requests/count` where resultCode=401 | 5 min | 1 |
| `*-http-403` | `requests/count` where resultCode=403 | 5 min | 2 |
| `*-availability` | availability % (synthetic) | 5 min | 1 |

Action group: `{appi-name}-ops` — set `alert_email_receivers` in tfvars (never commit real emails in examples if sensitive).

Synthetic test: standard web test every 5 minutes against `availability_test_url` (Front Door homepage). Geo defaults: US + EU.

## First response checklist

1. **Confirm blast radius**
   - Open Application Insights → Failures / Availability.
   - Note start time and whether 401 vs 5xx vs availability-only.

2. **Entra redirect URI (most common root cause)**
   - App registration → Authentication → SPA / Web redirect URIs.
   - Must include exact public origin(s), e.g. `https://<front-door-host>/` and trailing-slash variants used by MSAL.
   - ACA default hostname is **not** the browser origin when Front Door terminates TLS — prefer FD URL only.
   - Change via IaC / app registration automation when possible; avoid one-off portal drift without updating Terraform or the registration script.

3. **MSAL / client config**
   - Browser network tab: authorize endpoint errors (`AADSTS*`).
   - Confirm `clientId`, `authority` (tenant), and `redirectUri` match registration.
   - Feature flags / env: production must not use mock auth.

4. **API 401/403 after UI login**
   - Token audience/scopes vs API `aud` validation.
   - App roles / group claims vs RBAC middleware.
   - Managed identity is for Azure data plane — not end-user login.

5. **Edge / ACA**
   - Front Door origin health for `origin-api-aca`.
   - ACA revision healthy; `/health` via FD.
   - Recent deploy that cleared AI / auth env vars.

## Useful KQL (App Insights Logs)

```kusto
// Failed requests last 30m
requests
| where timestamp > ago(30m)
| where success == false or toint(resultCode) >= 400
| summarize count() by resultCode, name, bin(timestamp, 5m)
| order by timestamp desc
```

```kusto
// Exceptions
exceptions
| where timestamp > ago(30m)
| summarize count() by type, outerMessage, bin(timestamp, 5m)
```

```kusto
// Availability
availabilityResults
| where timestamp > ago(1h)
| summarize avg(success), count() by name, bin(timestamp, 5m)
```

```kusto
// Auth-ish custom events (if client emits LoginFailure / msal:loginFailure)
customEvents
| where timestamp > ago(1h)
| where name has_any ("Login", "MSAL", "auth", "AAD")
| summarize count() by name, bin(timestamp, 5m)
```

## Escalation

| Condition | Owner | Action |
|-----------|-------|--------|
| Entra config wrong | Identity / platform | Fix redirect URIs + document in tfvars/registration |
| FD/ACA down | Platform / DevOps | Check FD origin, ACA logs, last release |
| Code regression | App owners | Rollback ACA revision; open `bug:` issue |
| Alert noise | Platform | Tune thresholds via TF variables; do not disable silently |

## Terraform variables

| Variable | Purpose |
|----------|---------|
| `enable_login_failure_alerts` | Master switch (default `true`) |
| `alert_email_receivers` | Email list for action group |
| `availability_test_url` | Public homepage URL; empty skips web test |
| `failed_request_threshold_5m` | Failed request count threshold |
| `http_401_threshold_5m` / `http_403_threshold_5m` | Auth status spikes |
| `exception_threshold_5m` | Exception count |
| `availability_percentage_threshold` | Synthetic availability floor |
| `availability_geo_locations` | Web test locations |

Apply via platform Terraform (`iac/TF`). Do not create portal-only alerts without coding them back into the module.

## Related

- Production path: Front Door → ACA (App Service not on edge).
- Security triage: `docs/guardrails/security-findings-triage.md`
- Platform ops: `docs/operations/PLATFORM_RUNBOOK.md`
