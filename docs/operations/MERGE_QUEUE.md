# Merge queue (master) — #507

## Live configuration

Ruleset **`master-merge-queue`** (id `20669829`) is **active** on `refs/heads/master`.

| Parameter | Value |
|-----------|--------|
| merge_method | SQUASH |
| grouping_strategy | ALLGREEN |
| max_entries_to_build | 5 |
| min_entries_to_merge | 1 |
| max_entries_to_merge | 5 |
| min_entries_to_merge_wait_minutes | 5 |
| check_response_timeout_minutes | 60 |

Created via REST: `POST /repos/{owner}/{repo}/rulesets` with rule type `merge_queue`.

## How merges work now

1. Open PR targeting `master` with required checks green.
2. Merge action enqueues the PR into the **merge queue** (sequential, always-green).
3. Queue builds a temporary merge group; when checks pass, squash-merges to `master`.

Workflows that should run on queue builds need:

```yaml
on:
  merge_group:
```

(in addition to `pull_request` / `push` as appropriate).

## Solo-dev notes

- Required status checks remain on classic branch protection (ESLint, Dep/Sec, Secret Scan, React Build).
- Existing label-based helper: `.github/workflows/00-auto-merge-queue.yml` (`auto-merge` label) — optional; ruleset queue is the platform path.
- To temporarily bypass, use a ruleset bypass actor (org admin) or set enforcement to `evaluate` / `disabled` via API.

## Verify

```powershell
gh api repos/IBuySpy-Dev/COECheck/rulesets/20669829 --jq '{name,enforcement,rules:[.rules[].type]}'
```

## Related

- #505, #506 (solo-dev profile)
- `docs/github-configuration-baseline.md`
