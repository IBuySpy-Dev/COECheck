# Repository cleanup tool (#624)

## Owned command

```powershell
# Dry-run (default) — prints a deterministic plan, no mutations
.\scripts\repo-cleanup.ps1

# Apply — deletes allowlisted generated paths only
.\scripts\repo-cleanup.ps1 -Apply
```

## What it may delete

Only paths classified as disposable generated evidence in the #619 hygiene wave
(see [GENERATED_ARTIFACTS.md](./GENERATED_ARTIFACTS.md)):

| Path / pattern | Notes |
|---|---|
| `.temp/artifacts/`, `.temp/logs/` | Local disposable dirs |
| `app-logs/` | Hosted log dumps (not committed) |
| `git-cleanup-report.txt`, `iac/TF/plan-output.txt`, `iac/TF/*.tfplan` | Local TF/plan dumps |
| `app/app.zip`, `app/app-zip.zip` | Local package copies (CI uses Actions artifacts) |
| `app/e2e-results.txt`, `app/*eslint-report*.json`, `app/*npm-audit*.json` | Local scan dumps |
| `app/test_output.txt`, `app/server-test-*.txt` | Local server captures |

Hosted artifact **retention policy** remains [#455](https://github.com/IBuySpy-Dev/COECheck/issues/455).

## Safety guards

- **Dry-run default** — `-Apply` required for deletion.
- **Allowlist only** — no extension-wide or name-fragment recursive deletes.
- **Repo root bound** — path traversal / absolute paths rejected.
- **Dirty fail-closed** — if an allowlisted path has dirty or untracked git state, apply exits `3` unless `-AllowDirty`.
- **Multi-worktree refuse** — more than one `git worktree` exits `2` (tests may pass `-SkipWorktreeCheck`).
- **No content dump** — plan prints path, kind, size only.

## Exclusions (never deleted by this tool)

- Source under `app/client/`, `app/routes/`, tests, Terraform modules
- Durable docs under `docs/`
- `.env*`, `terraform.tfvars`, `backend.hcl`, keys/certs
- Active branch tip content outside the allowlist

## Recovery

Deleted paths are disposable. Recreate via normal workflows:

- App zip → `20-build-zip.yml` / local build
- Plan output → `terraform plan` in `iac/TF`
- Lint/audit dumps → local `npx eslint` / `npm audit`

Git history is not rewritten.

## Retired scripts

These are removed in favor of `repo-cleanup.ps1`:

- `scripts/quick-cleanup.ps1`
- `scripts/cleanup-codebase.ps1`
- `scripts/cleanup-additional.ps1`

They defaulted to interactive apply, mutated broad test/debug HTML/JS lists, and could edit `.gitignore` without a reviewed contract.

## Tests

```powershell
powershell -NoProfile -File .\scripts\tests\repo-cleanup.selftest.ps1
```
