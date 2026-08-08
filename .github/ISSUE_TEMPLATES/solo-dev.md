---
name: Solo Dev Work
about: Create an issue for documentation, configuration, or non-functional changes that qualify for solo-dev self-merge
title: "[solo-dev] "
labels: ["solo-dev"]
assignees: []
---

## Description
<!-- Describe the change you're making -->

## Type of Solo Dev Work
<!-- Select one -->
- [ ] Documentation update (README, guides, docs/)
- [ ] Configuration file update (.env.example, .gitignore, etc.)
- [ ] Typo or wording fix
- [ ] Comment clarification
- [ ] Minor formatting

## Justification
<!-- Explain why this qualifies for solo-dev (no code logic, no API changes, etc.) -->

## Affected Area
<!-- Which part of the codebase? (docs, config, comments, etc.) -->

## Acceptance Criteria
<!-- What does "done" look like? -->
- [ ] Change is clearly non-functional
- [ ] No code logic modifications
- [ ] All CI checks pass
- [ ] Branch name follows `solo-dev/<issue-number>-<description>` format

## Solo Dev Checklist
Before opening your PR, confirm all items:

- [ ] This is documentation-only or non-functional
- [ ] No code logic changes
- [ ] No API changes (request/response shapes)
- [ ] No workflow changes (.github/workflows/**)
- [ ] No infrastructure changes (iac/TF/**, bicep/**)
- [ ] No security changes (auth, encryption, secrets)
- [ ] No CODEOWNERS modifications
- [ ] No database schema or migration changes
- [ ] I will create PR from `solo-dev/<issue-number>-<desc>` branch
- [ ] I will add "Self-merge: <reason>" comment on the PR
- [ ] I will wait for all CI checks to pass (enforce-conventions, detect-secrets, 01-ci, 04-lint, etc.)
- [ ] I understand CI/security checks are still required
- [ ] I will not merge until all status checks are 🟢 green

## Files to Change
<!-- List the files you'll modify -->

## Additional Context
<!-- Add any other context about the change -->

---

## After Opening PR
1. Open a PR from branch `solo-dev/<issue-number>-<short-description>`
2. Link this issue in the PR description: `Fixes #<issue-number>`
3. Add a comment on the PR: `Self-merge: <reason>`
4. Wait for all CI checks to pass
5. Approve your own PR
6. Merge using "Squash and merge"

See [Solo Dev Policy](.github/SOLO_DEV_POLICY.md) for complete guidelines.
