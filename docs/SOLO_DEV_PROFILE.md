# Solo-Dev Profile

**Repo:** IBuySpy-Dev/COECheck  
**Related:** #519, #523, `SOLO_DEV_PROFILE_AUDIT.md`  
**Workflow:** `.github/workflows/00-auto-merge-queue.yml`

## What is the solo-dev profile?

Solo-dev is a **single-maintainer** GitHub delivery mode:

- One human owns merges
- CI remains mandatory
- **Auto-merge** runs when the PR has the `auto-merge` label and checks are green
- Squash merge; no separate human approval gate in the workflow

Aligned with BaseCoat governance for solo maintainer repos (not a team approval model).

## How to enable auto-merge

1. Open a PR against `master`.
2. Wait for required CI checks to complete successfully.
3. Add the **`auto-merge`** label to the PR.
4. Workflow **00 - Auto-Merge Queue (Solo Dev)** squash-merges when the PR is mergeable.

```bash
gh pr edit <number> --add-label auto-merge
```

## Setup checklist

| Item | Status / how |
|------|----------------|
| Default branch ruleset / protection | Run `scripts/bootstrap-github-master-ruleset.ps1` (#520) |
| Secret scanning | Org/repo default |
| CI checks | `.github/workflows/01-ci.yml`, lint, CodeQL, etc. |
| Auto-merge workflow | `.github/workflows/00-auto-merge-queue.yml` |
| Code review dispatch | Agent workflows under `.github/workflows/` |

## Trusted workflow approval matrix

| Workflow class | Examples | Policy |
|----------------|----------|--------|
| Low-risk validation | `01-ci.yml`, `04-lint.yml` | Auto-run from internal branch pushes so trusted Copilot PR heads get CI without `action_required` deadlocks |
| Metadata-only PR automation | `00-auto-merge-queue.yml`, `agent-code-review.yml`, `agent-security-review.yml` | Auto-run on PR metadata only; no PR-head checkout |
| High-risk deploy/apply | `11-infra-apply.yml`, `15-edge-apply.yml`, `21a-deploy-appservice-zip.yml`, `22-release-static-site.yml`, `32-release-aca-container.yml` | Keep approval-gated via environment/manual controls in `docs/operations/DEPLOYMENT_LANES.md` |

## Troubleshooting

| Symptom | Check |
|---------|--------|
| Workflow skipped | PR must include label `auto-merge` |
| Timeout / not mergeable | Fix failing checks; resolve conflicts; re-push |
| Label present but no merge | Confirm workflow file on default branch; check Actions tab for the auto-merge run |
| Direct push to master | Ruleset should block; bootstrap ruleset if missing |

## Solo-dev vs team profile

| | Solo-dev | Team |
|--|----------|------|
| Approvals | CODEOWNERS + 1 approving review on `master` | CODEOWNERS / required reviews |
| Merge | `auto-merge` label + squash | Reviewer merge or queue |
| Use when | Single maintainer | Multiple reviewers |

## References

- Audit: `SOLO_DEV_PROFILE_AUDIT.md`
- PR template: `.github/pull_request_template.md`
- Ruleset bootstrap: `scripts/bootstrap-github-master-ruleset.ps1`
- Epic: #523
