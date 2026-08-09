# Infrastructure Deployment Runbook

## Deployment Cancellation Guardrail

Never cancel in-progress infrastructure deployment workflows without completing the pre-flight check in [docs/guardrails/deployment-cancellation.md](../guardrails/deployment-cancellation.md).

The pre-flight check is required before stopping any active apply run because cancellation can leave Terraform state, Azure resource updates, or firewall cleanup in a partially applied state.

## Operator Checklist Before Cancellation

1. Identify the active workflow run and confirm target environment.
2. Review current Terraform step status and any in-flight Azure operations.
3. Confirm rollback or recovery path documented in the issue or incident thread.
4. Complete the pre-flight steps in [docs/guardrails/deployment-cancellation.md](../guardrails/deployment-cancellation.md).
5. Only then decide whether cancellation is still required.
