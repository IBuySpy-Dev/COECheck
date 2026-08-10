# Container image scanning (#456 / AUDIT-014)

## Enforcement

| Control | Implementation |
|---------|----------------|
| Scan on build | `.github/workflows/30-build-container.yml` after ACR push |
| Scanner | Trivy (`aquasecurity/trivy-action` pinned) |
| Fail-closed | **CRITICAL** CVEs with `exit-code: 1` (unfixed only) |
| Advisory | HIGH/CRITICAL table report (non-blocking) |
| Code Scanning | SARIF upload (`security-events: write`) |
| Tag policy | SHA-only tags; floating tags rejected (#444) |

## Operator notes

1. CRITICAL findings block the image build job — fix base image or app deps before promote.
2. HIGH remains advisory until the base image is cleaned; then flip HIGH into the fail gate.
3. Optional Azure: enable Microsoft Defender for Containers on the subscription / ACR for continuous registry scanning (portal/policy; not required for this gate).
4. Untagged image cleanup: prefer ACR purge task when storage cost warrants (follow-up).

## Related

- [container-image-tags](../guardrails/container-image-tags.md)
- [ARTIFACT_RETENTION.md](./ARTIFACT_RETENTION.md)
