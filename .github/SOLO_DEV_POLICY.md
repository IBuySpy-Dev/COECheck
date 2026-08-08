# Solo Developer Policy

This document defines when solo developers can self-merge without human review, while maintaining safety and quality standards.

## 1. When Solo Dev Is Allowed

Solo development (self-merge without review) is permitted **only** under these conditions:

### ✅ Allowed Scope
- **Documentation-only changes**: README, guides, comments, docs/** directory
- **Configuration files**: .env.example, .gitignore, config templates
- **Non-functional updates**: Typo fixes, formatting, minor wording changes
- **Issue-first requirement still applies**: Every change requires an issue labeled `solo-dev`

### ❌ NOT Allowed
- **Any backend code**: app/routes/**, app/middleware/**, app/server.js
- **Any frontend code**: app/client/src/**
- **Any infrastructure**: iac/TF/**, bicep/**
- **API changes**: Request/response shape changes, endpoint modifications
- **Workflow changes**: .github/workflows/**
- **Security**: auth, encryption, secrets handling
- **Database**: Schema changes, migrations, Cosmos configuration
- **Anything in CODEOWNERS**: Modifications to code ownership rules

---

## 2. Solo Dev Workflow

Follow this exact process to self-merge changes:

### Step 1: File Issue with solo-dev Label
```
GitHub Issue (required):
- Title: [solo-dev] <description>
- Label: solo-dev
- Description: Explain what's being changed and why solo-dev is appropriate
- Link any related issues
```

### Step 2: Create PR from solo-dev Branch
```bash
# Branch name must follow convention
git checkout -b solo-dev/<issue-number>-<short-description>

# Examples:
# solo-dev/42-update-readme
# solo-dev/51-fix-typo-contributing
# solo-dev/38-env-example-refresh
```

### Step 3: Add PR Comment
```
Comment on PR:
"Self-merge: <reason>"

Example:
"Self-merge: Documentation-only update, all CI checks passing"
```

### Step 4: Wait for CI Checks to Pass
**All automated checks are still required and must pass:**
- ✅ enforce-conventions (branch naming, commit format)
- ✅ detect-secrets (no credentials)
- ✅ validate-workflows (if .yml files touched)
- ✅ 01-ci (build & test)
- ✅ 04-lint (linting)

**Status checks must show 🟢 green before merging**

### Step 5: Self-Approve and Merge
```
When CI is 100% green:
1. Approve your own PR in GitHub
2. Merge using "Squash and merge"
3. Delete the branch
```

### Optional: Request Secondary Review
Even though solo-dev allows self-merge, you may optionally request review from code owners for validation or confidence.

---

## 3. Automated Checks (Always Required)

These checks **always run** and **must pass** for any PR:

| Check | Purpose | Blocks Merge? |
|-------|---------|---------------|
| **enforce-conventions** | Branch naming, commit message format | ✅ Yes |
| **detect-secrets** | No credentials, tokens, keys | ✅ Yes |
| **validate-workflows** | Syntax validation for .yml files | ✅ Yes (if .yml touched) |
| **01-ci** | Build, compile, test suite | ✅ Yes |
| **04-lint** | ESLint, Prettier, style checks | ✅ Yes |

Automated checks enforce governance **without human judgment**. You cannot merge if any check fails.

---

## 4. What Still Requires Human Review

The following **always require** approval from code owners, even if submitted as "solo-dev":

| Category | Paths | Required Team |
|----------|-------|------------------|
| **Backend code** | app/routes/**, app/middleware/**, app/server.js | @basecoat-backend-team |
| **Frontend code** | app/client/src/** | @basecoat-frontend-team |
| **Infrastructure** | iac/TF/**, bicep/** | @basecoat-architects, @basecoat-devops-team |
| **API changes** | API request/response shapes | @basecoat-backend-team |
| **Workflows** | .github/workflows/** | @basecoat-devops-team |
| **Auth/Security** | app/middleware/auth.js, crypto logic | @basecoat-security-team |
| **Database** | Schema, migrations, Cosmos config | @basecoat-data-team |
| **Code ownership** | CODEOWNERS | @basecoat-devops-team |

If your PR touches any of these, mark it for review, do not self-merge.

---

## 5. Exceptions & Edge Cases

### Emergency Hotfixes
Critical production issues bypass normal review but follow an expedited lane:
- Use `hotfix/` branch prefix
- Add label `hotfix-fast-lane`
- Requires 2 approvals from @basecoat-core-team (fast-tracked, not skipped)
- Cannot use solo-dev for hotfixes

### Critical Security Issues
Security vulnerabilities **always require**:
- Approval from @basecoat-security-team
- Cannot be solo-merged
- May use expedited hotfix lane with 2 approvals

### Database Migrations
Schema changes **always require**:
- Approval from @basecoat-data-team
- Rollback plan documented in PR description
- Cannot be solo-merged

---

## 6. Audit Trail & Monitoring

### Commit Message Note
Solo merges are recorded with a commit message note:
```
Merge commit message:
feat(docs): update README (#42)

Solo-merge: Documentation-only update
```

### Metrics Tracked
Monthly, these metrics are reviewed:
- `solo_merge_count`: Total solo merges in month
- `solo_merge_ratio`: % of solo merges vs team reviews
- `solo_merge_avg_size`: Average lines changed per solo merge
- `solo_merge_authors`: Who uses solo-dev policy

### Monthly Report
The team reviews solo-dev usage monthly to:
- Identify patterns and trends
- Detect misuse or policy drift
- Adjust allowed paths if needed
- Provide feedback to developers

---

## 7. Common Questions

**Q: Can I use solo-dev for a config change?**
A: Only if it's truly non-functional (e.g., .env.example, .gitignore). Changes to terraform.tfvars.example or backend.hcl.example require @basecoat-architects and @basecoat-devops-team review.

**Q: My PR failed lint checks. Can I still self-merge?**
A: No. Automated checks are non-negotiable. Fix the issues and re-run the check.

**Q: Do I need to wait for all CI checks even for a typo fix?**
A: Yes. All CI checks serve as safety rails. They're fast (<5 min typically) and non-negotiable.

**Q: Can I use solo-dev if I'm not the original code author?**
A: Yes, solo-dev is role-based (documentation, config, non-code), not author-based.

**Q: What if CODEOWNERS requests review on my solo-dev PR?**
A: Respect their request and wait for their approval. Don't override automated review requests.

**Q: Can I request 2 people approve for extra confidence?**
A: Yes. Request review and wait for approvals. This is better than solo-merge for high-stakes changes.

---

## 8. Violating Solo Dev Policy

Misuse of solo-dev self-merge capability (e.g., merging code logic without review, merging security changes without approval) will:

1. Trigger a code review by @basecoat-security-team
2. Require a post-merge correction PR
3. Result in a note in the developer's profile
4. May result in solo-dev privilege suspension for the user

Violations are reviewed monthly and escalated if patterns emerge.

---

## References

- **Automation**: `.github/workflows/solo-dev-validator.yml` enforces these rules
- **Machine-readable rules**: `.github/policies/SOLO_DEV_RULES.json`
- **Issue template**: `.github/ISSUE_TEMPLATES/solo-dev.md`
- **Developer guide**: `docs/SOLO_DEV_GUIDE.md`
- **Code ownership**: `.github/CODEOWNERS`
