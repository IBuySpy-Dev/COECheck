# Pull Request

## Description

<!-- What does this PR do? Why is it needed? -->

## Changes

<!-- Summarize the implementation changes. -->

## Testing

<!-- How was this tested? Include steps to reproduce if applicable. -->

- [ ] Unit tests pass (`npm test` in app/client and/or `npx jest` in app/)
- [ ] E2E tests pass (if applicable)
- [ ] Manually verified in local dev environment

## Review Escalation

Follow the [code review escalation guardrail](../docs/guardrails/code-review-escalation.md).
Bug and security findings block merge and require re-review. Findings that cannot
be fixed within this PR must be captured in a linked blocking issue.

- [ ] Blocking bug and security findings are resolved or linked to blocking issues
- [ ] High-risk auth, infrastructure, and security changes have CODEOWNER review

## Checklist

- [ ] Code follows project conventions
- [ ] No secrets or credentials committed
- [ ] Documentation updated (if applicable)
- [ ] Workflow YAML validated (if CI/CD changes)

## Ready to Merge? (solo-dev)

For this PR to **auto-merge**:

1. All CI checks must pass (automated)
2. Add the **`auto-merge`** label to this PR (manual)
3. Workflow **00 - Auto-Merge Queue** squash-merges when the PR is mergeable

```bash
gh pr edit <number> --add-label auto-merge
```

**Solo-dev profile:** see [docs/SOLO_DEV_PROFILE.md](../docs/SOLO_DEV_PROFILE.md).
