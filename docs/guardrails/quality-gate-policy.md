# Quality Gate Policy

> Authoritative reference for which CI checks are required for merge and when
> `continue-on-error` is permitted. See also:
> [CI_QUALITY_WORKFLOWS.md](../operations/CI_QUALITY_WORKFLOWS.md)

## Required PR Status Checks

These four checks are configured as **branch protection requirements** on `master`.
A pull request cannot be merged (or enter the merge queue) unless all four pass.

| Check name | Workflow | Job | What it validates |
|---|---|---|---|
| `ESLint & Type Check` | `04-lint.yml` | `eslint-typecheck` | ESLint rules + TypeScript compilation |
| `Dependency & Security Check` | `01-ci.yml` | `dependency-check` | `npm audit --audit-level=high`, dependency-scan |
| `Secret Scan` | `01-ci.yml` | `secret-scan` | Gitleaks / pattern-based secret detection |
| `React Build Verification` | `01-ci.yml` | `react-build-check` | Production Vite build + TypeScript type check |

**Rule**: None of these steps may carry `continue-on-error: true`. Any failure must
surface immediately and block the merge queue.

## Advisory (Non-Blocking) Checks

These checks run automatically but do **not** gate merges.

| Check | Workflow | Why advisory |
|---|---|---|
| `validate-database-artifacts` | `database-cicd.yml` | DB artifact validation; blocks deploy workflow, not PRs |
| E2E tests | `05-e2e.yml` | Requires live infrastructure; results uploaded as artifacts |
| Container scan — HIGH severity | `30-build-container.yml` | In-progress hardening; CRITICAL scan already blocks container push |
| Container SARIF upload | `30-build-container.yml` | GHAS upload failure must not block delivery |
| Terraform notification steps | `10-11-12-13-14-15-*.yml` | Cleanup/teardown — must complete even after failures |
| Load tests | `40-run-load-test.yml` | Manual gate; results used for performance baseline |
| Agent label / enrichment steps | `agent-*.yml` | Transient GitHub API errors must not fail the check suite |
| Deployment artifact security audit | `03-build-artifact.yml` | Informational scan; hard gate is the PR-level `Dependency & Security Check` |

## `continue-on-error` Policy

### Permitted

`continue-on-error: true` is allowed **only** when the step meets at least one
of these criteria:

1. **Infrastructure teardown / cleanup** (`if: always()` steps that restore
   firewalls, release locks, or clean up ephemeral resources). These must never
   block the job even if the teardown itself encounters a transient error.
2. **SARIF / artifact upload** — GitHub Advanced Security and artifact upload
   steps that may fail when the upload target is unreachable or the file does
   not exist.
3. **Advisory reporting** — steps that enrich visibility (HIGH-severity scans,
   informational audits, advisory dashboards) where the hard gate lives
   elsewhere.
4. **Transient API calls** — steps that contact external APIs (GitHub, Azure)
   whose failure should not mask the actual build result.
5. **Non-required workflows** — entire jobs in workflows that are not required
   PR status checks (e.g., E2E, load tests, agent enrichment).

### Forbidden

`continue-on-error: true` is **never** allowed on:

- Any step in a required PR status check job
- Core build steps that produce deployment artifacts
- Security gates where a finding must block delivery
- Any step where a silent failure would hide a real problem

### Adding `continue-on-error` to new steps

Before adding `continue-on-error: true` to a new step, confirm:

1. The failure mode is genuinely transient or informational (not a real defect).
2. The step is **not** in a required PR status check job.
3. A comment explains *why* the step is advisory and which issue tracks the
   transition to a hard gate (if applicable).

Example — acceptable:

```yaml
- name: Upload SARIF report
  if: always() && hashFiles('trivy.sarif') != ''
  continue-on-error: true          # SARIF upload failure must not block delivery
  uses: github/codeql-action/upload-sarif@...
```

Example — not acceptable:

```yaml
- name: Run ESLint
  continue-on-error: true          # WRONG: ESLint is a required check
  run: npm run lint
```

## Adding a New Quality Check

| Decision | Where it goes |
|---|---|
| Must pass before merge | Add to `01-ci.yml` or `04-lint.yml`; register in branch protection |
| Informational / useful but not blocking | New job in relevant workflow with `continue-on-error: true` at job level |
| Deployment gate (not PR gate) | Add to deployment workflow; block deployment, not the PR |

Keep required-check job names stable — branch protection references them by name.
Renaming a job breaks the required check without a corresponding branch protection update.

## Related Documents

- [CI_QUALITY_WORKFLOWS.md](../operations/CI_QUALITY_WORKFLOWS.md) — workflow split rationale and consolidation rules
- [secrets-in-workflows.md](./secrets-in-workflows.md) — secret handling in GitHub Actions
- [NIST_CICD_CONTROL_MAPPING.md](../operations/NIST_CICD_CONTROL_MAPPING.md) — compliance mapping for these gates