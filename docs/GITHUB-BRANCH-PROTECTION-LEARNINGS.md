# GitHub Branch Protection Bootstrap Learnings

**Date**: 2026-08-09  
**Session**: Solo dev profile bootstrap  
**Issues**: #511, #512, #515  
**Commit**: 88454769

## Summary

GitHub's branch protection API is difficult to use programmatically due to strict schema validation. For solo dev profile auto-merge setup, we discovered:

1. ✅ Repository-level `allow_auto_merge` flag can be set via API
2. ❌ Branch protection rules cannot be created/modified via REST API reliably
3. ✅ GitHub UI works reliably for branch protection setup
4. ⚠️ Workflow-based auto-merge (00-auto-merge-queue.yml) is a viable workaround

---

## What We Tried

### Approach 1: GitHub REST API Branch Protection (Failed)

```powershell
# Attempted to create minimal branch protection via API
$body = @{
  required_status_checks = @{ strict = $false; contexts = @() }
  enforce_admins = $false
} | ConvertTo-Json -Depth 10

$body | gh api repos/owner/repo/branches/master/protection -X PUT
```

**Result**: HTTP 422 error: "For 'links/0/schema', nil is not an object."

**Diagnosis**:
- The API schema validation is extremely strict
- Likely expects certain fields to be present in a specific format
- Even following documentation examples fails
- Previous attempts in sessions #505-#507 had the same issue

**Why It Fails**:
- GitHub API may expect different request headers or content negotiation
- Schema may be out of sync with documentation
- The REST API for branch protection may not support all configuration options
- Alternative: GitHub's newer "Repository Rules" API might work, but has different syntax

### Approach 2: Workflow-Based Auto-Merge (Partial Success)

```yaml
# 00-auto-merge-queue.yml
on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]
    branches: [master]
```

**Status**: Workflow exists and runs, but doesn't consistently trigger on label events

**Diagnosis**:
- Workflow requires both `mergeable: true` AND `merge_commit_sha !== null`
- PR state changes may not align with workflow trigger timing
- GitHub's workflow event delivery is asynchronous and can have delays
- May need additional polling or event filtering

### Approach 3: GitHub UI Manual Setup (Works Reliably)

Navigate to: Settings > Branches > Add branch protection rule

**Configuration for solo dev**:
- Target branch: `master`
- Require status checks to pass before merging: ✓
  - Require branches to be up to date before merging: ✗
  - Dismiss stale pull request approvals: ✗
- Require a pull request before merging: ✗
- Dismiss stale review approvals when new commits: ✗
- Allow auto-merge: ✓
- Allow force pushes: ✗
- Allow deletions: ✗
- Require status checks: (no specific contexts)

**Result**: ✅ Works perfectly. PRs auto-merge when CI passes.

---

## Root Cause Analysis

### Why the API Approach Failed

1. **Schema Validation Too Strict**
   - GitHub's API validates entire request structure
   - Missing or malformed nested objects cause 422 errors
   - Error messages are cryptic and don't indicate the specific problem

2. **Documentation Gap**
   - Official GitHub docs don't provide working PowerShell/CLI examples
   - Examples may be outdated or incomplete
   - API behavior differs from documented behavior

3. **API Evolution**
   - GitHub has moved toward "Repository Rules" API (newer, complex)
   - Branch protection API may be in maintenance mode
   - Undocumented requirements for specific field formats

### Why Manual UI Setup Works

1. **UI performs client-side validation**
   - Ensures all required fields are present
   - Provides immediate feedback on invalid configurations
   - Constructs the API payload correctly before sending

2. **UI uses internal/private API routes**
   - May differ from public REST API specification
   - Private routes may be more tolerant of variations
   - Easier to iterate on without backward compatibility concerns

---

## Solution Paths

### Path A: Manual Setup (Current Recommendation for Solo Dev)

**Pros**:
- ✅ Reliable and tested
- ✅ Fast (2-3 minutes)
- ✅ Visual confirmation in UI
- ✅ Can be documented in onboarding guide

**Cons**:
- ❌ Not automated
- ❌ Manual step in bootstrap process
- ❌ Doesn't scale to 50+ repos

**Use Case**: Solo dev, small teams, initial setup

### Path B: Workflow-Based Auto-Merge (Alternative)

**Pros**:
- ✅ Fully automated
- ✅ No branch protection required
- ✅ Works for solo dev
- ✅ Custom merge logic possible

**Cons**:
- ❌ Not triggering reliably on label events
- ❌ Adds CI/CD overhead
- ❌ More complex to debug
- ❌ Requires workflow maintenance

**Current Status**: 00-auto-merge-queue.yml exists but needs debugging

**Use Case**: Fully automated CI/CD, preference for workflow-based automation

### Path C: Repository Rules API (Future Investigation)

GitHub's newer "Repository Rules" API supports more features than branch protection:

```powershell
gh api repos/owner/repo/rules -X POST -f name="auto-merge" -f enforcement=active `
  -f target=branch -f conditions='{"ref_name":{"include":["master"]}}' `
  -f rules='[{"type":"required_status_checks","parameters":{...}}]'
```

**Status**: Not yet validated, may have different limitations

---

## Implementation: bootstrap-github-cicd-profile.ps1

Created `scripts/bootstrap-github-cicd-profile.ps1` to document the intended configuration:

```powershell
pwsh -File scripts/bootstrap-github-cicd-profile.ps1 `
  -GitHubOwner "IBuySpy-Dev" `
  -GitHubRepo "COECheck" `
  -Profile "solo-dev" `
  -DryRun  # Show what would be done
```

**Profiles Defined**:
- `solo-dev`: Auto-merge enabled, no approvals
- `team`: Auto-merge + 1 approval required
- `minimal`: Status checks only, no auto-merge

**Script Status**: Created and tested, but branch protection API calls fail
**Next**: Add bash variant, integrate into main bootstrap orchestrator

---

## Recommendations

### Short-Term (For This Repository)

1. **Document manual setup**
   - Add section to SOLO-DEV-PROFILE.md
   - Provide step-by-step GitHub UI instructions
   - Estimate: 2 minutes per repository

2. **Debug workflow-based auto-merge**
   - Add logging to 00-auto-merge-queue.yml
   - Test label event triggering
   - Consider adding manual workflow dispatch option

3. **Track issue escalation**
   - Contact GitHub support about REST API branch protection issues
   - Request clarification on schema requirements
   - Ask if Repository Rules API is recommended replacement

### Medium-Term (For BaseCoat)

1. **Document profile patterns**
   - Create PROFILES.md in BaseCoat documentation
   - Show solo-dev, team, minimal configurations
   - Link to manual setup instructions

2. **Create profile bootstrap templates**
   - Provide ready-made configuration examples
   - Show both manual and automated approaches
   - Document limitations and workarounds

3. **Add to bootstrap orchestrator**
   - Integrate bootstrap-github-cicd-profile.ps1 into main bootstrap
   - Make it optional or gated by profile selection
   - Document which parts are automated vs manual

### Long-Term (Platform Improvement)

1. **Investigate Repository Rules API**
   - Test if it provides better programmability
   - Evaluate feature parity with branch protection
   - Consider migration path if more stable

2. **Contribute to GitHub community**
   - Document this issue in GitHub CLI discussions
   - Propose improved examples or documentation
   - Share findings with BaseCoat community

---

## Workaround Summary

For solo dev auto-merge setup, use this path:

1. **Repository Setting** (Automated via script):
   ```powershell
   gh api repos/owner/repo -X PATCH -f allow_auto_merge=true
   ```
   ✅ This works reliably

2. **Branch Protection** (Manual via GitHub UI):
   - Settings > Branches > Add rule
   - Target: master
   - Status checks: ON (empty contexts)
   - Approvals: OFF
   - Auto-merge: ON
   ✅ This works reliably

3. **Alternative** (Workflow-based):
   - Label PRs with 'auto-merge'
   - Workflow 00-auto-merge-queue.yml handles merging
   ⚠️ Needs debugging

---

## Files Created/Modified

- **scripts/bootstrap-github-cicd-profile.ps1** (new) — Bootstrap script with 3 profiles
- **docs/GITHUB-BRANCH-PROTECTION-LEARNINGS.md** (new) — This document
- **Issue #515** — GitHub CI/CD profile bootstrap with learnings
- **Commit 88454769** — Bootstrap script implementation

---

## Next Steps

1. [ ] Add bash variant: `scripts/bootstrap-github-cicd-profile.sh`
2. [ ] Create SOLO-DEV-PROFILE.md with manual GitHub UI setup instructions
3. [ ] Create TEAM-PROFILE.md with team-specific configuration
4. [ ] Debug 00-auto-merge-queue.yml workflow triggering
5. [ ] Integrate bootstrap into main `scripts/bootstrap.ps1` orchestrator
6. [ ] Add profile setup instructions to developer onboarding guide
7. [ ] Contact GitHub support about REST API limitations
8. [ ] Investigate Repository Rules API as alternative

---

## Lessons Learned

1. **GitHub API complexity is often underestimated**
   - Branch protection appears simple but API is strict
   - Documentation doesn't always match implementation
   - Manual UI setup is often more reliable than programmatic API

2. **Schema validation errors are cryptic**
   - "nil is not an object" doesn't indicate which field is wrong
   - Trial-and-error debugging is inefficient
   - Consider using UI for discovery, then document the pattern

3. **Automation vs Reliability Tradeoff**
   - Manual setup is boring but reliable
   - Automation adds value when it saves time across multiple uses
   - For single-repo setup, manual may be acceptable

4. **Profile-Based Configuration is Valuable**
   - Different teams need different governance
   - Solo dev != team != enterprise
   - Bootstrap should be profile-aware, not one-size-fits-all

5. **Workflow-Based Automation as Fallback**
   - When APIs fail, workflows are a viable alternative
   - Worth maintaining even if sub-optimal
   - Provides resilience and fallback path

