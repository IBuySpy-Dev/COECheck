# GitHub configuration baseline (AUDIT-007 / #449)

> **Purpose:** Version-control and audit GitHub branch protection, environment rules, and CODEOWNERS so controls are not UI-only.

## Source of truth

| Artifact | Role |
|----------|------|
| [`.github/github-configuration-baseline.yml`](../.github/github-configuration-baseline.yml) | Machine-readable target state |
| [`scripts/configure-github-branch-protection.ps1`](../scripts/configure-github-branch-protection.ps1) | Apply master branch protection |
| [`scripts/configure-github-environments.ps1`](../scripts/configure-github-environments.ps1) | Apply env protection (#442) |
| [`scripts/verify-github-configuration.ps1`](../scripts/verify-github-configuration.ps1) | Drift check vs baseline |
| [`.github/CODEOWNERS`](../.github/CODEOWNERS) | Required reviewers for paths |

## Live verification snapshot (2026-08-10)

Captured with `gh api` against `IBuySpy-Dev/COECheck` (default branch **master**).

### Branch protection — `master`

| Control | Live (before baseline apply) | Target baseline |
|---------|------------------------------|-----------------|
| Required approving reviews | **0** | **1** |
| Dismiss stale reviews | false | true |
| Require code owner reviews | false | true |
| Required status checks | **not enabled** | ESLint, Dependency & Security, Secret Scan, React Build |
| Require branches up to date | n/a | true (`strict`) |
| Enforce admins | false | true |
| Linear history | false | true |
| Allow force push | false | false |
| Allow deletions | false | false |
| Conversation resolution | false | true |

### Environments

| Environment | Live protection | Target |
|-------------|-----------------|--------|
| `dev` | none | none (fast path) |
| `staging` | none | optional protected branches |
| `prod` | **protected_branches=true** | protected_branches=true (+ optional reviewers/wait) |
| `copilot` | none | none |

### CODEOWNERS

- Present at `.github/CODEOWNERS`
- Default owner: `@ivegamsft`
- High-risk paths: `/iac/`, `/.github/workflows/`, auth middleware, `docs/guardrails/`

## How to apply

```powershell
# Preview
pwsh -File scripts/configure-github-branch-protection.ps1 -DryRun
pwsh -File scripts/configure-github-environments.ps1 -DryRun

# Apply (requires admin: repo + environments)
pwsh -File scripts/configure-github-branch-protection.ps1
pwsh -File scripts/configure-github-environments.ps1 -ProdReviewerLogins @('<maintainer>')

# Verify no drift
pwsh -File scripts/verify-github-configuration.ps1
```

## Manual UI cross-check

1. **Settings → Branches → Branch protection rules** for `master`
2. **Settings → Environments** for `dev` / `staging` / `prod` / `copilot`
3. **Settings → Code security** (Dependabot, secret scanning) — org policy; not fully expressed in this baseline yet

## Merge queue (#507)

- Ruleset `master-merge-queue` active on `master` (squash, ALLGREEN).
- Details: [MERGE_QUEUE.md](operations/MERGE_QUEUE.md)

## Gaps still outside this baseline

- Org-level runner group authorization (`shared-build-agents`, #358)
- Rulesets beyond classic branch protection (one ruleset name observed: Enterprise Custom Agent Configuration)
- Required check names may need adjustment when CI job names change — update the YAML and re-apply

## Acceptance (#449)

- [x] Live settings verified via API
- [x] Documented in this file + machine-readable YAML
- [x] Apply + verify scripts checked in
- [ ] Operator runs apply + verify (evidence in issue comment)
