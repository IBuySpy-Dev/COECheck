# On-call rotation and escalation (#463 / AUDIT-021)

## Scope

Platform / environment operations for NextRung (ACA, edge, CI/CD). Product feature on-call is out of scope unless it pages the same owners.

## Solo-dev / small-team default

| Role | Who | Notes |
|------|-----|-------|
| Primary | Repository admin / platform owner | GitHub Environment `prod` required reviewers |
| Secondary | Backup admin (if designated) | Same break-glass path |
| Escalation | Engineering manager / subscription Owner | Azure RBAC + billing |

Until a formal pager rotation exists, **GitHub Environment protection on `prod`** is the human gate.

## Escalation triggers

| Severity | Trigger | First response target |
|----------|---------|------------------------|
| SEV-1 | Prod down / auth totally broken | 30 min — primary |
| SEV-2 | Degraded (partial feature, elevated errors) | 2 business hours |
| SEV-3 | Non-prod or cosmetic | Next business day |

## Contacts

Maintain live contacts outside git (Teams/email). Do not commit personal phone numbers here.

## RACI (platform)

| Activity | Primary | Secondary | Consulted |
|----------|---------|-----------|-----------|
| Prod deploy approve | Platform owner | Backup admin | — |
| Infra apply | Platform owner | — | Security |
| Secret rotation | Platform owner | — | — |
| Incident commander | Primary on-call | Secondary | EM |

## Related

- [RUNBOOKS.md](./RUNBOOKS.md)
- [INCIDENT_RESPONSE.md](./INCIDENT_RESPONSE.md)
