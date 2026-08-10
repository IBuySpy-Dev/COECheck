# Sensitive artifact disposition (#620)

Parent hygiene epic: #619.  
Scope: tracked diagnostic dumps and root audit reports.  
Date of assessment: 2026-04-09 (session).  
History rewrite: **not** performed — requires separate explicit approval.

## Safety method

- Inventory used filenames, sizes, and ages only.
- Secret scans reported **counts and categories**, not raw matches.
- No log bodies, resource names, endpoints, or credentials are reproduced here.

## Tracked `app-logs/` (App Service / Kudu dump)

| Attribute | Finding |
|-----------|---------|
| Tracked files | 60 |
| Categories | `deployments/*` (zipdeploy status), `LogFiles/*_docker.log`, `LogFiles/Application/diagnostics-*.txt`, `LogFiles/kudu/trace/*` |
| Provenance | Committed under debug work linked to #309 (startup hang diagnostics) |
| Age | Local mtimes ~2026-05-01 through 2026-05-04 |
| Purpose | One-off production diagnosis; not a durable runbook |

### Scan summary (current tree)

| Pattern class | Result |
|---------------|--------|
| Private keys / PEM | 0 |
| JWT-shaped tokens | 0 |
| Connection strings / AccountKey / SAS | 0 |
| `password=` / `client_secret=` literals | 0 |
| `ClientSecret` string occurrences | 4 — inside Easy Auth **config dump** lines (`SettingName=EasyAuthConfig`); treated as **sensitive configuration surface**, not confirmed live secret values in this write-up |
| GUID-shaped tokens | Hundreds (deployment IDs, correlation-style IDs) |
| Host / site identifiers | Present in filenames and log metadata (App Service / Kudu style) |

### Disposition — **remove from Git tree**

| Action | Status |
|--------|--------|
| Delete tracked `app-logs/**` from the working tree and index | This change set |
| Ignore `app-logs/` (and zip variants) in `.gitignore` | This change set |
| Retain useful incident narrative | None required — operational knowledge already covered by deployment docs and App Insights |
| Git history purge / BFG / `git filter-repo` | **Deferred** — open follow-up only if security process requires history remediation; current-tree removal does **not** erase prior commits |

**Rationale:** Diagnostic dump of a live environment; contains environment identifiers and auth configuration surfaces. Not reproducible source of truth. Live logs belong in Log Analytics / App Insights, not the application repo.

## Root audit / completion reports

| Artifact | Sensitivity signals (counts only) | Disposition |
|----------|-----------------------------------|-------------|
| `CICD-AUDIT-REPORT.md` | No GUID/host hits in scan; “secret”-class words appear in prose (policy language) | **Retain for #622** — durable process notes; normalize into `docs/` (likely `docs/archive/` or `docs/deployment/`) without publishing raw env data |
| `COMPREHENSIVE_CICD_AUDIT_REPORT.md` | Same class as above | **Retain for #622** — same path |
| `cosmos-db-audit-report.md` | Multiple GUID-shaped values and Azure host-shaped strings (local working copy) | **Not tracked in Git** at assessment time; deleted from the local working tree if present. Do not add. Prefer IaC + `docs/guides/MANAGED_IDENTITY_GUIDE.md` for durable guidance |
| `RBAC_FIX_COMPLETION_REPORT.md` | Azure host-shaped strings; low GUID count | **Retain for #622** — completion narrative; sanitize/move under `docs/archive/` in #622 (do not expand identifiers in PRs) |

## Historical exposure decision

| Decision | Detail |
|----------|--------|
| Current-tree risk | Mitigated by deleting `app-logs/` and `cosmos-db-audit-report.md` and ignoring future dumps |
| History risk | Files remain in older commits until an **approval-gated** history rewrite |
| Secret rotation | No confirmed standalone secret literals (keys/PEM/JWT/connection strings) in the count-based scan. Easy Auth config dumps are still treated as sensitive. If security review later confirms a live credential in history, rotate via the normal secrets process **before** or **with** history rewrite |
| Follow-up issue | File only if security/compliance requires history purge; do not auto-rewrite |

## Validation after this change

- [x] `app-logs/` no longer tracked (`git ls-files app-logs` empty)
- [x] `cosmos-db-audit-report.md` confirmed untracked; local copy removed when present
- [x] `.gitignore` covers `app-logs/`, `app-logs.zip`, related dump names
- [ ] CI green on the path-scoped PR
- [ ] #622 owns durable report placement; #621 owns ignore-rule dedupe after classifications settle
- [ ] #623/#624 remain sequential per #619

## Explicit non-goals

- No `terraform apply`, Azure resource changes, or identity operations
- No execution of legacy cleanup scripts
- No `git add .`
- No history rewrite in this PR
