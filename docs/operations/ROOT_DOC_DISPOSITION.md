# Root document disposition (#622)

Parent: #619. Related: #620.

| Former root path | Decision | New location |
|------------------|----------|--------------|
| `cve-remediation-plan.md` | keep | `docs/security/CVE_REMEDIATION_PLAN.md` |
| `DIAGNOSTIC_APP_SERVICE_503.md` | keep (sanitized) | `docs/operations/DIAGNOSTIC_APP_SERVICE_503.md` |
| `INCIDENT_RESPONSE_20260504.md` | keep (sanitized) | `docs/operations/INCIDENT_RESPONSE_20260504.md` |
| `RCA_BROKEN_BUILDS.md` | keep | `docs/operations/RCA_BROKEN_BUILDS.md` |
| `SOLO_DEV_PROFILE_AUDIT.md` | keep | `docs/reference/SOLO_DEV_PROFILE_AUDIT.md` |
| `WAVE-PLANNING-AND-DEPENDENCIES.md` | keep | `docs/planning/WAVE_PLANNING_AND_DEPENDENCIES.md` |
| `TEST_RESULTS.md` | archive | `docs/archive/TEST_RESULTS_LEGACY.md` |
| `CICD-AUDIT-REPORT.md` | consolidate/retire | superseded by `docs/reference/CICD_AUDIT_BASELINE.md` |
| `COMPREHENSIVE_CICD_AUDIT_REPORT.md` | consolidate | `docs/reference/CICD_AUDIT_BASELINE.md` |
| `RBAC_FIX_COMPLETION_REPORT.md` | archive (sanitized) | `docs/archive/RBAC_FIX_COMPLETION.md` |

## CI/CD audit source of truth

1. **Maintained baseline:** `docs/reference/CICD_AUDIT_BASELINE.md`
2. **Workflow inventory:** `docs/deployment/WORKFLOW_MAP.md`
3. **Guardrails:** `docs/guardrails/`

Do not reintroduce long-form audit dumps at the repository root.
