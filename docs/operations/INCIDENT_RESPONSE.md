# Incident response (#464 / AUDIT-022)

## Severity

| Sev | Definition | Example |
|-----|------------|---------|
| 1 | User-facing outage | ACA unhealthy, FD 502, auth down |
| 2 | Major degradation | Elevated 5xx, partial API failure |
| 3 | Minor / non-prod | Dev plan failure, docs |

## Response steps

1. **Detect** — App Insights alerts, health check fail, user report.
2. **Triage** — Sev + blast radius; page per [ON_CALL.md](./ON_CALL.md).
3. **Mitigate** — Rollback ACA image SHA / prior zip; disable bad flag; scale.
4. **Communicate** — Short status on issue/PR; avoid secrets in posts.
5. **Resolve** — Confirm `/health` + smoke path; clear alert.
6. **Review** — File post-incident issue within 48h (template below).

## Evidence to capture

- Correlation ID from deploy observe / App Insights
- Workflow run URL
- Approximate start/end (UTC)
- Mitigations tried

## Post-incident review template

```markdown
## Summary
## Impact (users, duration, sev)
## Timeline (UTC)
## Root cause
## What went well
## What to improve
## Action items (issues)
```

## Related runbooks

- [RUNBOOKS.md](./RUNBOOKS.md)
- [LOGIN_FAILURE_RUNBOOK.md](./LOGIN_FAILURE_RUNBOOK.md)
- [POST_DEPLOY_VALIDATION.md](./POST_DEPLOY_VALIDATION.md)
