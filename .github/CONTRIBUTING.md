# Contributing to BaseCoat

Thank you for contributing to BaseCoat! This document outlines our guidelines and policies for contributing code, documentation, and other improvements.

---

## Table of Contents
- [Getting Started](#getting-started)
- [Issue-First Policy](#issue-first-policy)
- [Branch Naming](#branch-naming)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Solo Developer Policy](#solo-developer-policy)
- [Code Review Standards](#code-review-standards)
- [Testing Requirements](#testing-requirements)

---

## Getting Started

1. **Fork the repository** (if you're an external contributor)
2. **Clone your fork** locally
3. **Create an issue** before starting work (see Issue-First Policy)
4. **Create a branch** from the issue (see Branch Naming)
5. **Make your changes** and commit (see Commit Guidelines)
6. **Open a PR** linking your issue (see Pull Request Process)
7. **Wait for review** or self-merge if eligible (see Solo Developer Policy)

---

## Issue-First Policy

**Every change requires a GitHub issue before implementation.**

### Why?
- Ensures clarity on scope and requirements
- Prevents duplicate work
- Allows discussion and alignment before coding
- Provides traceability and audit trail

### How?
```
1. Go to GitHub Issues
2. Click "New Issue"
3. Select appropriate template (solo-dev, feature, bug, etc.)
4. Fill in details
5. Submit the issue
6. Wait for acknowledgment or clarification
7. Begin implementation once issue is accepted
```

### Exception
Bug fixes with obvious scope may start coding immediately, but an issue must still be filed and referenced in the commit message.

---

## Branch Naming

Use the format: **`<type>/<issue-number>-<short-description>`**

### Types
| Type | Use For |
|------|---------|
| `feature/` | New features |
| `fix/` | Bug fixes |
| `docs/` | Documentation |
| `chore/` | Maintenance, dependencies |
| `refactor/` | Code restructuring |
| `solo-dev/` | Solo-dev eligible changes |

### Examples
```bash
feature/42-add-assessment-scoring
fix/51-handle-null-values
docs/38-update-readme
chore/72-upgrade-eslint
solo-dev/19-fix-contributing-typo
```

### Branch Naming Enforcement
Branch naming is **enforced by CI**. PRs from improperly named branches will fail the `enforce-conventions` check.

---

## Commit Guidelines

Follow **Conventional Commits** format:

```
<type>(<scope>): <short summary>

<optional body>

<optional footer>
```

### Type
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `chore`: Build, dependencies, tooling
- `test`: Tests
- `ci`: CI/CD
- `refactor`: Code restructuring

### Scope (Optional)
The area affected: `api`, `ui`, `database`, `auth`, etc.

### Summary
- Imperative mood ("add" not "added")
- Lowercase, no period
- Max 72 characters

### Example
```
feat(api): add new scoring endpoint

This adds a POST /api/assessments/:id/score endpoint
to calculate maturity scores dynamically.

Fixes #42
```

### Issue Reference
Always include in the footer:
- `Fixes #<issue-number>` (closes the issue)
- `Closes #<issue-number>`
- `Resolves #<issue-number>`

---

## Pull Request Process

### Before Opening
- [ ] Issue exists and is linked
- [ ] Branch follows naming convention
- [ ] Code follows style guidelines
- [ ] Commits follow conventional format
- [ ] PR description explains the change
- [ ] Tests added/updated

### PR Description Template
```markdown
## Summary
<what changed and why>

## Related Issue
Fixes #<issue-number>

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Documentation
- [ ] Solo-dev

## Verification
<how you tested this>

## Checklist
- [ ] All tests passing
- [ ] No new warnings
- [ ] Documentation updated
- [ ] No secrets committed
```

### CI Checks Must Pass
All automated checks must be 🟢 green:
- `enforce-conventions` — Branch naming and commit format
- `detect-secrets` — No credentials
- `01-ci` — Build and tests
- `04-lint` — Code style
- `validate-workflows` — (if .yml files changed)

---

## Solo Developer Policy

Eligible solo developers can self-merge without human review for **documentation and non-functional changes only**.

### When Solo-Dev Is Allowed
- ✅ Documentation updates (README, guides, docs/)
- ✅ Configuration files (.env.example, .gitignore)
- ✅ Typo fixes
- ✅ Comment clarifications

### When Solo-Dev Is NOT Allowed
- ❌ Code logic changes
- ❌ API modifications
- ❌ Infrastructure changes
- ❌ Security/auth changes
- ❌ Database schema changes
- ❌ Workflow file changes

### Solo-Dev Workflow
1. File issue with `solo-dev` label
2. Create branch: `solo-dev/<issue>-<description>`
3. Make changes and push
4. Comment on PR: "Self-merge: <reason>"
5. Wait for CI checks to pass (still required!)
6. Self-approve and merge

### Resources
- **Full Policy**: [.github/SOLO_DEV_POLICY.md](.github/SOLO_DEV_POLICY.md)
- **Developer Guide**: [docs/SOLO_DEV_GUIDE.md](../docs/SOLO_DEV_GUIDE.md)
- **Issue Template**: [.github/ISSUE_TEMPLATES/solo-dev.md](.github/ISSUE_TEMPLATES/solo-dev.md)

---

## Code Review Standards

### Required Reviewers (CODEOWNERS)
Your PR may be automatically assigned reviewers based on changed paths. Respect review requests from:

- **@basecoat-backend-team** — Backend code (app/routes/, middleware/)
- **@basecoat-frontend-team** — Frontend code (app/client/src/)
- **@basecoat-architects** — Infrastructure (iac/TF/, bicep/)
- **@basecoat-devops-team** — CI/CD, deployment
- **@basecoat-security-team** — Security, auth
- **@basecoat-data-team** — Database, data tier
- **@basecoat-qa-team** — Tests
- **@basecoat-tech-writers** — Documentation

See [.github/CODEOWNERS](.github/CODEOWNERS) for path-based assignments.

### Review Process
1. **Author** creates PR with issue link
2. **CI** runs automated checks
3. **Reviewers** provide feedback (1-2 days typically)
4. **Author** addresses feedback
5. **Reviewers** approve
6. **Maintainer** merges PR

### What Reviewers Check
- Correctness of logic
- Adherence to coding standards
- Test coverage
- No security issues
- Documentation completeness
- No secrets or PII

---

## Testing Requirements

### Unit Tests
- New functions must have tests
- Bug fixes must include regression tests
- Target: 80% coverage minimum

### Running Tests
```bash
cd app
npm test                    # Run all tests
npm test -- --watch       # Watch mode
npx jest tests/unit/      # Specific directory
```

### E2E Tests
For user-facing changes:
```bash
cd app
npx playwright test
```

### Pre-Commit
Before pushing, run:
```bash
npm run lint              # ESLint + Prettier
npm test                  # Jest suite
npm run build             # Build check
```

---

## Best Practices

### Code
- Keep functions small (<40 lines)
- Use descriptive names (no single-letter vars except loops)
- Comment non-obvious logic only
- Follow the style guide in `.github/`

### Commits
- One concern per commit
- Frequent, atomic commits (not one giant commit)
- Write clear commit messages (see guidelines above)

### PRs
- Keep PRs focused (one feature/fix per PR)
- Keep PR size reasonable (<400 lines changed)
- Break large work into multiple issues/PRs

### Review
- Be respectful and constructive
- Ask questions if unclear
- Provide reasoning for suggestions
- Trust reviewers' expertise

---

## Reporting Issues

### Security Issues
**Do not open public issues for security vulnerabilities.** 

Instead, email security@example.com with details.

### Bug Reports
Include:
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment (OS, Node version, etc.)
- Screenshots if UI-related

### Feature Requests
Include:
- User need or problem solved
- Proposed solution
- Alternatives considered
- Why this matters

---

## Getting Help

- **Questions?** Ask in a GitHub Discussion
- **Stuck?** Comment on your issue for help
- **Unsure?** Request review anyway — reviewers will guide you
- **Team**: @basecoat-core-team, @basecoat-devops-team

---

## Code of Conduct

This project adheres to the Contributor Covenant Code of Conduct. By participating, you agree to uphold its standards. Report violations to conduct@example.com.

---

## License

By contributing, you agree that your contributions are licensed under the same license as the project.

---

**Thank you for contributing to BaseCoat! 🎉**
