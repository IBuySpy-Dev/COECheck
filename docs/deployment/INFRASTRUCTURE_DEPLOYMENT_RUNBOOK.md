# Infrastructure Deployment Runbook

Use this runbook for the manual Terraform apply workflows:

- `11 - Infra Apply` for the primary infrastructure in `iac/TF`
- `13 - AI Infra Apply` for the AI infrastructure in `iac/TF-ai`

## Start a Deployment

1. Confirm the plan workflow succeeded for the commit being deployed.
2. Confirm no apply workflow is already running for the target environment.
3. Review the target environment and inputs before dispatching the apply.
4. Monitor the run through Terraform apply and firewall cleanup.

## Cancellation Guardrail

Never cancel an active infrastructure workflow without first completing the
[deployment cancellation pre-flight check](../guardrails/deployment-cancellation.md).

The pre-flight check requires operators to identify active Azure and Terraform
operations, assess destructive work and state-lock risk, inspect dependent
systems, and make an explicit go/no-go decision. Let the deployment finish when
cancellation could leave partial resources or inconsistent Terraform state.

The workflows use `cancel-in-progress: false` so a newer run cannot
automatically stop an active apply. This does not make manual cancellation safe.

## If Cancellation Is Approved

1. Record the reason, operator, affected environment, and pre-flight evidence.
2. Cancel only the reviewed workflow run.
3. Verify Azure deployment state and check for a stale Terraform state lock.
4. Refresh state and run a new Terraform plan before retrying.
5. Confirm the firewall cleanup step removed the temporary runner rule.
6. Escalate partial resources, drift, or destructive operations before another apply.

For detailed commands and remediation paths, follow the full
[deployment cancellation guardrail](../guardrails/deployment-cancellation.md).
