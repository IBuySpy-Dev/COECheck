# BaseCoat Workflow Generation Learnings

**Date:** 2026-08-08  
**Root Cause:** Fleet agents (Phase 1-4) generated workflow YAML with embedded escape sequences

---

## Issue Summary

When fleet agents generated the BaseCoat Phase 1-4 workflows (40 files across PRs #469-#470), the resulting YAML files contained **literal `\r\n` escape sequences** instead of actual newline characters. This caused GitHub Actions to fail parsing the workflows.

### Affected Workflows (11 files)

- `50-metrics-sprint.yml`
- `51-metrics-workflow.yml`
- `52-metrics-audit.yml`
- `53-hotfix-fast-lane.yml`
- `54-release-dispatch.yml`
- `action-pinning-audit.yml`
- `agent-code-review.yml`
- `agent-security-review.yml`
- `agent-sprint-planning.yml`
- `issue-lifecycle.yml`
- `validate-workflows.yml`

---

## Root Causes Identified

### 1. **YAML String Serialization Issue**
- **Problem:** Agent code generation libraries (likely Python `yaml.dump()` or similar) were escaping newlines as `\r\n` literals
- **Evidence:** Files stored in git had correct newlines, but when viewed as raw strings in memory, contained literal escape sequences
- **Why It Happened:** Improper handling of line ending normalization or double-escaping during template rendering

### 2. **No Pre-Commit YAML Validation**
- **Problem:** Workflows were committed without running `yamllint` or GitHub's workflow validation
- **Missing Guard:** No CI/CD check to validate workflow files before merge
- **Impact:** Invalid workflows reached master and were pushed to remote

### 3. **Fleet Agent Context Isolation**
- **Problem:** Fleet agents operating in parallel may not have shared validation context
- **Risk:** Each agent wrote workflows independently without centralized quality gate
- **Why It Matters:** 40 workflow files across multiple agents, no single point of validation

### 4. **Template Escaping Mismatch**
- **Problem:** If workflow templates used `%r` or raw string interpolation, newlines may have been over-escaped
- **Example:**
  ```python
  # WRONG ❌
  workflow_content = f"name: Test\r\nsteps:\r\n  - run: echo hello"
  
  # CORRECT ✅
  workflow_content = "name: Test\nsteps:\n  - run: echo hello"
  ```

---

## Remediation Applied

### Short-Term (This Session)
1. ✅ Closed PRs #469 and #470 (corrupted workflows)
2. ✅ Deleted feature branches (chore/basecoat-upgrade, chore/solo-dev-policies)
3. ✅ Disabled 10 broken workflows in GitHub Actions registry
4. ✅ Fixed CI workflow (Node 22 hardcoding) to allow new workflows to be tested
5. ✅ Documented root cause in this file

### Verification gate (implemented — issue #481)

| Gate | Location | Behavior |
|------|----------|----------|
| YAML `safe_load` | `validate-workflows.yml` → YAML Syntax | Fail on unparseable workflow |
| Literal `\r\n` text | `validate-workflows.yml` → Generation Integrity | Fail if four-char `\r\n` appears in YAML |
| Local parity | `scripts/validate-workflows-local.py` → `_check_embedded_escapes` | Same check before push |
| Actionlint / pin / secrets | existing validate-workflows jobs | Defense in depth |

**Author rule:** After any fleet/agent generates workflows, run:

```bash
python3 scripts/validate-workflows-local.py
```

Do not open a PR until exit code is 0.

### Long-Term (For BaseCoat Framework)

#### A. Pre-Generation Validation
```yaml
# Add to BaseCoat agent generation pipeline
validate_generated_yaml:
  - Run yamllint on each generated file
  - Parse with python yaml.safe_load()
  - Check for embedded escape sequences: `\r`, `\n`, `\t`
  - Fail fast if validation errors found
```

#### B. Post-Generation Testing
```yaml
# Test harness before committing workflows
test_workflow_generation:
  - Generate workflow file
  - Validate YAML syntax
  - Mock-run with GitHub Actions CLI (act or actionlint)
  - Verify no parse errors
  - Check for security issues (unpinned actions, secrets patterns)
```

#### C. Line Ending Normalization
```yaml
# Ensure consistent line handling
file_generation_standards:
  - Always use `\n` (LF) for internal line endings, not `\r\n` (CRLF)
  - Use native Python string handling (no double-escaping)
  - Test on both Windows and Unix-like systems
  - Add .gitattributes rule: `*.yml text eol=lf`
```

#### D. Centralized Workflow Template Library
```yaml
# Instead of generating from templates, use validated base templates
basecoat_workflow_templates:
  - Location: `.github/basecoat-templates/`
  - Each template validated once, reused many times
  - No agent generation of YAML structure — only parameter injection
  - Example: `agent-review.yml.template` with ${AGENT_TYPE} substitution only
```

#### E. CI/CD Guard for Workflow Changes
```yaml
# New workflow to block invalid workflows before merge
validate-workflow-changes.yml:
  trigger: pull_request (on .github/workflows/*)
  steps:
    - yamllint all .github/workflows/*.yml
    - actionlint all .github/workflows/*.yml
    - Check for unpinned actions
    - Scan for hardcoded secrets
    - Fail if any validation fails
```

---

## Best Practices for BaseCoat Agents

### ✅ DO
- Use established YAML libraries (PyYAML, js-yaml) with native string handling
- Validate generated output immediately before commit
- Use templates with parameter injection, not code generation
- Test generated workflows with mock runners before committing
- Document line ending handling in coding standards

### ❌ DON'T
- Generate workflow YAML as plain string concatenation
- Manually escape newlines (`\r\n`) in generated code
- Skip YAML validation "because it looks right"
- Generate 40 workflows without a central quality gate
- Assume workflows are valid until GitHub Actions runs them

---

## Prevention Checklist for Future BaseCoat Releases

- [ ] All workflow generation code includes YAML validation
- [ ] Pre-commit hook or CI check validates `.github/workflows/*.yml` syntax
- [ ] Mock-run workflows with `act` or `actionlint` before merging
- [ ] Documentation includes "Line Endings" section with examples
- [ ] Templates library created; agents use injection not generation
- [ ] Test suite covers Windows + Unix line ending handling
- [ ] PR review checklist includes: "Workflows validated with yamllint?"

---

## References

- **Prior Session RCA:** Escape sequences embedded as literals in workflow files
- **Affected PRs:** #469 (chore/basecoat-upgrade), #470 (chore/solo-dev-policies)
- **Deleted Branches:** chore/basecoat-upgrade, chore/solo-dev-policies
- **Commits Lost:** 279c9740, 252b7198 (recoverable from git reflog/history)

