# Sprint 2 Security Remediation Closure

## Status

The Sprint 2 high-severity dependency remediation is complete. The backend dependency tree currently reports no critical or high-severity vulnerabilities.

Issue #218 tracks the final audit, test, and documentation reconciliation. PR #471 resolved the last high-severity finding by pinning `@opentelemetry/propagator-jaeger` to 2.9.0.

## Current Dependency Baseline

The backend now uses these relevant direct dependencies:

| Package | Version range | Status |
|---|---:|---|
| `@azure/msal-node` | `^5.2.2` | Upgraded from the vulnerable legacy baseline |
| `applicationinsights` | `^3.15.1` | Current supported major in this repository |
| `lodash` | `^4.17.21` | Protected by the matching package override |
| `uuid` | `^14.0.0` | Includes buffer-bound validation fixes |
| `@opentelemetry/propagator-jaeger` | `2.9.0` override | Resolves GHSA-45rx-2jwx-cxfr |

The legacy JSHint/Gulp toolchain described by the previous plan has been removed. Downgrading JSHint is no longer a valid or necessary remediation path.

## Verification Evidence

Run from `app/`:

```powershell
npm audit --audit-level=high
npx jest --no-coverage
```

Measured audit result on the issue #218 branch:

| Severity | Count |
|---|---:|
| Critical | 0 |
| High | 0 |
| Moderate | 12 |
| Low | 0 |
| Total | 12 |

`npm audit --audit-level=high` exits successfully because there are no findings at or above the configured CI threshold. The full backend unit-test result is recorded in the pull request validation evidence.

## Residual Risk

The 12 moderate findings are transitive dependencies under `applicationinsights` and its OpenTelemetry exporters. npm's proposed automatic remediation is a major downgrade to `applicationinsights@2.9.8`, which would replace the repository's supported 3.x telemetry stack and is not an appropriate unattended security fix.

These findings do not reopen the Sprint 2 high-severity gate. They should remain visible in routine dependency scanning and be re-evaluated when a compatible Application Insights/OpenTelemetry upgrade is published.

## Closure Criteria

- [x] High-severity dependency findings remediated.
- [x] Current dependency versions reconciled with repository manifests.
- [x] `npm audit --audit-level=high` succeeds.
- [x] Backend unit suite passes on the closure branch.
- [x] Residual moderate findings and upgrade constraints documented.

## References

- Issue #218: Sprint 2 security remediation closure
- PR #471: OpenTelemetry Jaeger propagator remediation
- GHSA-45rx-2jwx-cxfr: OpenTelemetry Jaeger propagator denial of service
- GHSA-8988-4f7v-96qf: OpenTelemetry baggage allocation issue
