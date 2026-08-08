# Solo Developer Guide

A practical, step-by-step guide for solo developers on when and how to use self-merge capability.

---

## Quick Reference

| Question | Answer | Reference |
|----------|--------|-----------|
| Can I self-merge my change? | Use the decision tree below | [Decision Tree](#decision-tree) |
| What are the exact steps? | Step-by-step workflow | [Workflow](#step-by-step-workflow) |
| What types of changes qualify? | Documentation, config, non-functional | [Allowed Changes](#allowed-changes) |
| What needs human review? | Code, infrastructure, security, API | [Required Reviews](#what-requires-review) |
| How do I request an exception? | Contact @basecoat-devops-team | [Exceptions](#exceptions) |

---

## Decision Tree: Can I Solo-Dev This Change?

Start at the top and follow the branches:

```
Is this a documentation or non-functional change?
├─ YES → Is it code logic, API, or infrastructure?
│        ├─ YES → ❌ Requires review
│        └─ NO → Continue to next question
│
├─ NO → ❌ Requires review (code logic detected)
```

```
Does it touch any of these paths?
├─ app/routes/**                    → ❌ Backend code (requires review)
├─ app/client/src/**                → ❌ Frontend code (requires review)
├─ app/middleware/**                → ❌ Middleware/security (requires review)
├─ iac/TF/**, bicep/**              → ❌ Infrastructure (requires review)
├─ .github/workflows/**             → ❌ CI/CD (requires review)
├─ tests/**                         → ❌ Tests (requires review)
├─ .github/CODEOWNERS              → ❌ Code ownership (requires review)
└─ Other paths                      → ✓ Continue
```

```
Is it documentation, config, or non-code?
├─ docs/**                          → ✅ Solo-dev allowed
├─ README.md                        → ✅ Solo-dev allowed
├─ .github/SOLO_DEV_POLICY.md      → ✅ Solo-dev allowed
├─ .github/CONTRIBUTING.md         → ✅ Solo-dev allowed
├─ .env.example                    → ✅ Solo-dev allowed
├─ .gitignore                      → ✅ Solo-dev allowed
├─ *.md (any markdown file)        → ✅ Solo-dev allowed
└─ Comments or formatting          → ✅ Solo-dev allowed (if in allowed paths)
```

**Result**: ✅ **Solo-dev allowed** OR ❌ **Requires review**

---

## Step-by-Step Workflow

### Step 1: Create an Issue with solo-dev Label

```
Go to GitHub Issues → New Issue

Title: [solo-dev] <description>
Example: [solo-dev] Update README with troubleshooting section

Labels: solo-dev

Description:
- Explain what's changing
- Why it's solo-dev appropriate
- Any relevant context
```

### Step 2: Create a Branch with Correct Name

```bash
# Branch name pattern: solo-dev/<issue-number>-<short-desc>

git checkout -b solo-dev/42-update-readme
# or
git checkout -b solo-dev/51-fix-typo-contributing
```

**Branch naming is enforced by CI. It must start with `solo-dev/`**

### Step 3: Make Your Changes

```bash
# Edit files
code docs/README.md

# Commit with conventional format
git commit -m "docs: update README troubleshooting section

This adds a new troubleshooting section to help developers debug common issues.

Fixes #42"
```

**Commit message format is enforced:**
- Type: `docs`, `chore`, `fix`
- Scope (optional): `(docs)`, `(config)`
- Summary: Imperative mood, lowercase
- Issue reference: `Fixes #<issue-number>`

### Step 4: Push and Create PR

```bash
git push -u origin solo-dev/42-update-readme
```

Then in GitHub:
1. Create PR
2. Link the issue: `Fixes #42` in description
3. Request no reviewers (solo-dev means self-merge)

### Step 5: Add Self-Merge Comment

```
Comment on PR:
"Self-merge: Documentation-only update to README, all CI checks passing"
```

### Step 6: Wait for CI ✅

**All of these must be 🟢 green:**
- ✅ enforce-conventions (branch/commit format)
- ✅ detect-secrets (no credentials)
- ✅ 01-ci (build & test)
- ✅ 04-lint (linting)

**Status checks typically take 3-5 minutes.**

### Step 7: Self-Approve and Merge

```
When all CI checks are green:

1. Click "Approve" on the PR
2. Click "Squash and merge"
3. Delete the branch (GitHub offers this after merge)
```

✅ **Done!** Your change is merged to main.

---

## Allowed Changes

### ✅ Documentation
- README.md and other .md files
- docs/** directory (any files)
- .github/SOLO_DEV_POLICY.md
- .github/CONTRIBUTING.md
- CONTRIBUTING.md

### ✅ Configuration Files
- .env.example (environment template)
- .env.docker.example
- .gitignore (git ignore rules)

### ✅ Comments and Formatting
- Code comments (clarification, no logic change)
- Whitespace and formatting (no logic change)
- Typo fixes in strings

### ✅ Non-Functional Updates
- TODO comments
- Deprecation notices (without code logic change)
- Example configurations

---

## What Requires Review

### ❌ Any Code Logic
- Backend routes (app/routes/**)
- Frontend components (app/client/src/**)
- Business logic
- Scoring algorithms
- API implementations

### ❌ API Changes
- Request/response shape changes
- New endpoints
- Parameter additions/removals
- Response field changes

### ❌ Infrastructure
- Terraform files (iac/TF/**)
- Bicep templates
- Docker configurations
- Kubernetes manifests
- Azure resource definitions

### ❌ CI/CD
- GitHub Actions workflows (.github/workflows/**)
- CI/CD scripts
- Build configuration

### ❌ Security & Authentication
- auth.js middleware
- Encryption logic
- Token handling
- Secrets management

### ❌ Database
- Schema changes
- Migrations
- Cosmos DB configuration
- Connection string updates

### ❌ Tests
- tests/** directory
- Test modifications
- Test infrastructure

### ❌ Code Ownership
- .github/CODEOWNERS
- Team assignments
- Review requirements

---

## Examples

### ✅ What IS Solo-Dev Allowed

**Example 1: Update README**
```markdown
# Change Type: solo-dev (documentation)
# Files: README.md
# Result: ✅ Allowed

Update troubleshooting section with new error message handling.
- No code changes
- Documentation only
- Purely informational
```

**Example 2: Fix typo in contributing guidelines**
```markdown
# Change Type: solo-dev (documentation)
# Files: .github/CONTRIBUTING.md
# Result: ✅ Allowed

Fix typo: "resquest" → "request" in CONTRIBUTING.md
- Typo correction
- No logic change
- Documentation only
```

**Example 3: Update .env.example**
```markdown
# Change Type: solo-dev (configuration)
# Files: .env.example
# Result: ✅ Allowed

Add FEATURE_FLAG_NEW_UI environment variable to .env.example
- Template update only
- No secrets, just placeholder
- Configuration documentation
```

### ❌ What IS NOT Solo-Dev Allowed

**Example 1: Add new API endpoint**
```typescript
// ❌ NOT ALLOWED
// File: app/routes/assessments.js
// Reason: Backend code logic

router.post('/api/assessments/new', (req, res) => {
  // Implementation
});
// ↑ Requires @basecoat-backend-team review
```

**Example 2: Update React component**
```tsx
// ❌ NOT ALLOWED
// File: app/client/src/components/Dashboard.tsx
// Reason: Frontend code logic

export function Dashboard() {
  // Implementation
}
// ↑ Requires @basecoat-frontend-team review
```

**Example 3: Change Terraform**
```hcl
# ❌ NOT ALLOWED
# File: iac/TF/main.tf
# Reason: Infrastructure code

resource "azurerm_cosmosdb_account" "main" {
  # Implementation
}
# ↑ Requires @basecoat-architects and @basecoat-devops-team review
```

**Example 4: Modify auth middleware**
```typescript
// ❌ NOT ALLOWED
// File: app/middleware/auth.js
// Reason: Security-sensitive code

exports.authenticate = (req, res, next) => {
  // Implementation
};
// ↑ Requires @basecoat-security-team review
```

---

## Troubleshooting

### ❓ CI Check Failed - What Do I Do?

| Check | Common Cause | Fix |
|-------|--------------|-----|
| **enforce-conventions** | Branch name or commit format wrong | Check branch starts with `solo-dev/`, commit has proper format |
| **detect-secrets** | Credentials detected | Remove any API keys, passwords, connection strings |
| **01-ci** | Build or test failure | Run tests locally and fix issues |
| **04-lint** | Linting error | Fix formatting with `npm run lint -- --fix` |

### ❓ Can I Update Someone Else's Documentation?

**Answer**: Yes, as long as it's solo-dev appropriate (no code changes) and you follow the branch naming convention.

### ❓ My PR Looks Solo-Dev, But I'm Not Sure

**Answer**: Optional: Request review anyway from code owners. It's better to ask than to merge and cause issues.

```
Add comment on PR:
"@basecoat-tech-writers - Can you review before I self-merge?"
```

### ❓ I Made a Mistake in My Solo Merge

**Answer**: File a new issue immediately and create a correction PR following the same process.

### ❓ How Do I Know If All CI Checks Passed?

**Answer**: In GitHub, look for the green checkmark (✅) next to "Merge pull request" button. All status checks must be green.

### ❓ My Branch Name Doesn't Match. Can I Still Merge?

**Answer**: No. The `enforce-conventions` check will block it. You must:
1. Delete the branch
2. Create a new one with correct name: `solo-dev/<issue-number>-<description>`
3. Cherry-pick your commits or re-make your changes
4. Push and re-create the PR

---

## FAQ

**Q: Do I need approval if solo-dev is allowed?**
A: No. Once all CI checks pass, you can self-approve and merge immediately.

**Q: What if someone requests review on a solo-dev PR?**
A: Respect their request. Wait for their approval. Don't override.

**Q: Can I use solo-dev for urgent hotfixes?**
A: No. Hotfixes use `hotfix/` branch prefix and require 2 approvals via the fast-lane process.

**Q: Does solo-dev bypass security scanning?**
A: No. All CI checks (including `detect-secrets`) still run and must pass.

**Q: How often can I use solo-dev?**
A: As often as you need for documentation, config, and non-functional changes. Overuse is monitored.

**Q: What happens if I abuse solo-dev and merge code logic?**
A: The PR will be identified as a violation, require a security review, and may result in solo-dev privilege suspension.

**Q: Can I merge before CI checks finish?**
A: No. You must wait for all status checks to be green.

**Q: Who can use solo-dev?**
A: Any contributor. Role-based (not author-based).

**Q: Does my PR need CODEOWNERS approval if I use solo-dev?**
A: Yes, if CODEOWNERS has assigned reviewers and your changes touch those paths. But for pure documentation in `docs/**` or `*.md`, solo-dev is appropriate.

---

## Resources

- **Full Policy**: [.github/SOLO_DEV_POLICY.md](.github/SOLO_DEV_POLICY.md)
- **Issue Template**: [.github/ISSUE_TEMPLATES/solo-dev.md](.github/ISSUE_TEMPLATES/solo-dev.md)
- **Rules (Machine-Readable)**: [.github/policies/SOLO_DEV_RULES.json](.github/policies/SOLO_DEV_RULES.json)
- **Validation Workflow**: [.github/workflows/solo-dev-validator.yml](.github/workflows/solo-dev-validator.yml)
- **Code Ownership**: [.github/CODEOWNERS](.github/CODEOWNERS)

---

## Getting Help

If you have questions about whether your change qualifies for solo-dev:

1. **Check the decision tree** above
2. **Ask in a comment** on your PR or GitHub Discussion
3. **Contact**: @basecoat-devops-team or @basecoat-core-team

When in doubt, request review. It's faster and safer than guessing.
