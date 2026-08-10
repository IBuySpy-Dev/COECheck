# Generated artifact locations (#621)

Disposable local and CI outputs belong under **`.temp/`** (for example `.temp/artifacts/`).

`.gitignore` uses **targeted** root dump names and path globs. It does **not** use `**/*REPORT.md`, so durable documents under `docs/` remain visible to Git.

See also: [SENSITIVE_ARTIFACT_DISPOSITION.md](./SENSITIVE_ARTIFACT_DISPOSITION.md), [ROOT_DOC_DISPOSITION.md](./ROOT_DOC_DISPOSITION.md) (after #622 merge).
