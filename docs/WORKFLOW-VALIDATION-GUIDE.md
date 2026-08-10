# Workflow Validation Guide

Workflow files are the most critical part of our CI/CD pipeline. Small errors (syntax, formatting, schema violations) can silently fail or cause confusing issues. This guide shows how to validate workflows **locally before pushing** to avoid CI failures.

## Problem We're Solving

Recent RCAs identified several workflow validation gaps:
- ❌ Missing trailing newlines (accepted by YAML, rejected by GitHub)
- ❌ Unpinned GitHub Actions (security issue)
- ❌ Hardcoded secrets (security issue)
- ❌ Invalid job naming (framework integration issues)
- ❌ Malformed triggers/structures (silent failures)

**Root cause**: No local validation before push to GitHub. Issues only caught by CI, then require cycle to fix.

**Goal**: Catch issues locally in 10 seconds before committing.

## Quick Start

### 1. Validate All Workflows (Recommended)

```bash
# Python validator (recommended - cross-platform)
python3 scripts/validate-workflows-local.py

# OR Bash script (Linux/Mac only)
bash scripts/validate-workflows-local.sh
```

**Output**:
```
================================================================================
GitHub Actions Workflow Validator
================================================================================
Found 33 workflow file(s)

[OK] .github/workflows/01-ci.yml: Valid YAML structure
[OK] .github/workflows/01-ci.yml: File format valid (trailing newline, LF line endings)
[OK] .github/workflows/01-ci.yml: All actions properly pinned to commit SHA
[OK] .github/workflows/01-ci.yml: No hardcoded secrets detected
[OK] .github/workflows/01-ci.yml: Workflow structure valid

...

================================================================================
VALIDATION SUMMARY
================================================================================
Errors:   0
Warnings: 1

[OK] All checks passed (1 warning(s))
```

### 2. Validate a Single File

```bash
python3 scripts/validate-workflows-local.py .github/workflows/01-ci.yml
```

### 3. Auto-Fix Issues

The validator automatically fixes some issues:
- **Trailing newlines**: Added if missing
- **Line endings**: Can be normalized on check

All other issues require manual fixes.

## What Gets Checked

### Check 1: YAML Syntax & Schema ✅
- Valid YAML structure
- Required top-level keys: `name`, `on`, `jobs`
- **Note**: YAML parses `on:` as boolean `True` (a known quirk) — validator handles this

**Pass example**:
```yaml
name: My Workflow
on:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps: []
```

**Fail example**:
```yaml
# Missing 'jobs' key
name: My Workflow
on:
  push:
    branches: [main]
```

### Check 2: File Format ✅
- **Trailing newline**: File must end with `\n` (GitHub requirement)
- **Line endings**: Must be LF, not CRLF

**Auto-fix**: Adds trailing newline if missing

### Check 3: Action Pinning ⚠️
- All `uses:` references must pin to 40-character commit SHA
- ❌ **Bad**: `uses: actions/checkout@v4`
- ✅ **Good**: `uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262`

**Why**: Immutable, auditable, prevents attack surface (tag/branch can be reassigned)

### Check 4: Secret Scanning ❌
- Detects patterns: `password`, `secret`, `token`, `api-key`, `connection-string`, etc.
- Allows safe patterns:
  - `secrets.THING` (GitHub Secrets API)
  - `github.token` (built-in)
  - `id-token:` (OIDC federation)
  - `mock-` prefix (test values)
  - `$VAR` or `$(...)` (environment variables, OK if from secrets)
  - `${{ }}` (template expressions)

**Fail example**:
```yaml
  - name: Deploy
    env:
      PASSWORD: super-secret-123  # ❌ Hardcoded!
```

**Pass example**:
```yaml
  - name: Deploy
    env:
      PASSWORD: ${{ secrets.DEPLOY_PASSWORD }}  # ✅ From GitHub Secrets
```

### Check 5: Workflow Structure ✅
- `jobs` must be non-empty object
- Each job must have `runs-on` or `strategy`
- Triggers must be defined

### Check 6: Job Naming 🔔
- Warns about framework-specific job names:
  - `copilot-setup-steps` (required by GitHub Copilot Actions)
  - `copilot-security-review` (Copilot integration)
  - `copilot-code-review` (Copilot integration)

**Why**: Frameworks rely on exact job name matching for discovery

---

## Setup: Pre-Commit Hook (Automatic Validation)

Prevent bad workflows from ever being committed:

```bash
# Create pre-commit hook
mkdir -p .git/hooks
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
# Validate workflows before committing

if git diff --cached --name-only | grep -q '.github/workflows/.*\.yml\|\.yaml'; then
    echo "Validating workflow files..."
    python3 scripts/validate-workflows-local.py
    if [ $? -ne 0 ]; then
        echo ""
        echo "❌ Workflow validation failed. Fix issues above and try again."
        exit 1
    fi
fi
EOF

chmod +x .git/hooks/pre-commit
```

Now workflows are validated on every `git commit`:
```bash
$ git commit -m "Update workflow"
Validating workflow files...
[OK] All checks passed!
[main 1a2b3c4] Update workflow
```

---

## Common Issues & Fixes

### Issue: "Missing trailing newline"
```
[WARNING] .github/workflows/my-workflow.yml: Missing trailing newline
[INFO] .github/workflows/my-workflow.yml: Added trailing newline
```

**Fix**: Validator auto-fixes this. Commit the change.

```bash
git add .github/workflows/my-workflow.yml
git commit -m "fix: add trailing newline"
```

### Issue: "Found unpinned actions"
```
[WARNING] .github/workflows/my-workflow.yml: Found unpinned actions (should use 40-char commit SHA):
  Line 25: actions/checkout@v4
  Line 30: actions/setup-node@v18
```

**Fix**: Pin to commit SHA using GitHub's action pinning tool:
```bash
# Get commit SHA for an action
gh api repos/actions/checkout/git/refs/heads/main --jq '.object.sha'

# Update workflow
sed -i 's/actions\/checkout@v4/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/g' .github/workflows/my-workflow.yml
```

Or use our pinning automation (see scripts/pin-actions.sh if it exists).

### Issue: "Potential hardcoded secrets"
```
[ERROR] .github/workflows/my-workflow.yml: Potential hardcoded secrets found:
  Line 40 (password): password: my-secret-password
```

**Fix**: Use GitHub Secrets instead:

```yaml
# ❌ WRONG
env:
  DB_PASSWORD: prod-password-123

# ✅ RIGHT
env:
  DB_PASSWORD: ${{ secrets.DB_PASSWORD }}
```

Then store the actual value in GitHub:
```bash
gh secret set DB_PASSWORD --body "prod-password-123"
```

### Issue: "Missing 'runs-on'"
```
[WARNING] .github/workflows/my-workflow.yml: Job 'build' missing 'runs-on'
```

**Fix**: Add `runs-on` to every job:
```yaml
jobs:
  build:
    runs-on: ubuntu-latest  # ✅ Add this
    steps: []
```

---

## Integration with GitHub Actions CI

The `validate-workflows.yml` workflow also runs in CI. Local validation ensures it passes:

```bash
# Local
python3 scripts/validate-workflows-local.py

# Will also pass CI validation (faster feedback loop)
# No need to push-wait-fail-fix-push
```

---

## Troubleshooting

### Q: Validator says "No workflow files found"
**A**: Check the path:
```bash
# Should be run from repo root
pwd  # Should output: /path/to/COECheck

python3 scripts/validate-workflows-local.py
```

### Q: "YAML Error: ..."
**A**: Check YAML syntax manually:
```bash
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/my.yml'))"
```

Common YAML issues:
- Indentation (must be spaces, not tabs)
- Unquoted colons in strings
- Mismatched brackets/braces

### Q: Validator passes but CI fails
**A**: GitHub Actions may have stricter validation. Check:
1. File encoding (must be UTF-8)
2. Line endings (must be LF, not CRLF)
3. GitHub Actions schema version

File the issue and include:
- Workflow file
- Local validator output
- CI job log excerpt

---

## Reference: Validation Checks Summary

| Check | Status | Auto-Fix | Impact |
|-------|--------|----------|--------|
| YAML Syntax | ❌ ERROR | No | Workflow won't load |
| Required Keys | ❌ ERROR | No | Workflow won't load |
| Trailing Newline | ⚠️ WARNING | Yes | May fail GitHub validation |
| Action Pinning | ⚠️ WARNING | No | Security risk (unpinned can change) |
| Hardcoded Secrets | ❌ ERROR | No | Security risk (exposed to git logs) |
| Workflow Structure | ⚠️ WARNING | No | May silently skip jobs |
| Job Naming | 🔔 INFO | No | Framework integration may fail |

---

## Next Steps

1. **Now**: Run `python3 scripts/validate-workflows-local.py` to check current state
2. **Fix**: Address any errors or warnings
3. **Automate**: Set up pre-commit hook to validate on every commit
4. **Integrate**: Use in CI pipeline (already done in validate-workflows.yml)
5. **Document**: Share this guide with team

---

## Questions?

If you encounter validation issues not covered here:
1. Check the specific error message
2. Look at similar workflows that pass
3. File a GitHub issue with:
   - Workflow file content
   - Validator output
   - Expected vs actual behavior

## Framework job naming — Copilot Setup Steps (#484)

**File:** `.github/workflows/copilot-setup-steps.yml`  
**Origin:** GitHub Copilot Actions framework (manual restore May 2026, commit `0b30204f`; not BaseCoat-generated).  
**Requirement:** The **job id** must be exactly `copilot-setup-steps`. A display `name:` can differ.

```yaml
jobs:
  copilot-setup-steps:   # required id
    name: Initialize Copilot Setup
    runs-on: ubuntu-latest
```

If the job is named `setup` (or anything else), Copilot reports:

```text
no supported setup-steps job found in your workflow file.
Please ensure you have a job named copilot-setup-steps.
```

**Enforcement:**

- CI: `validate-workflows.yml` → job **Generation Integrity & Framework Jobs**
- Local: `scripts/validate-workflows-local.py` → `_check_job_names` fails when the file is present without that job id

This workflow is `workflow_dispatch` only; it is not part of the fleet `\r\n` corruption set (PRs #469/#470).