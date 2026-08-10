# Generated artifact locations (#621 / #623)

Disposable local and CI outputs belong under **`.temp/`** (for example `.temp/artifacts/`) or GitHub Actions artifacts (retention: #455).

`.gitignore` uses **targeted** root dump names and path globs. It does **not** use `**/*REPORT.md`, so durable documents under `docs/` remain visible to Git.

Do not commit zip packages, eslint/npm-audit dumps, or local server test captures.

See also: [SENSITIVE_ARTIFACT_DISPOSITION.md](./SENSITIVE_ARTIFACT_DISPOSITION.md), [ROOT_DOC_DISPOSITION.md](./ROOT_DOC_DISPOSITION.md).

## Retired tracked evidence (#623)

Removed from Git (reproducible / CI-local only):

- `git-cleanup-report.txt`, `iac/TF/plan-output.txt`
- `app/app.zip`, `app/app-zip.zip`
- `app/e2e-results.txt`, `app/eslint-report.json`, `app/npm-audit-full.json`
- `app/test_output.txt`, `app/server-test-err.txt`, `app/server-test-out.txt`

Hosted retention policy remains owned by #455.
