# Disabled Workflows

This directory contains workflows that have been disabled for security and operational reasons.

## 35-auto-deploy.yml.disabled

**Status**: DISABLED

**Original Purpose**: Automatically triggered deployments after CI success on specific branches (main, master, develop).

**Why Disabled**: 
- Violates principle of controlled deployments
- Deployments should be manual and intentional
- Automatic deployments can lead to unexpected production changes
- Conflicts with CI vs deployment separation requirements

**Alternative**: Use manual dispatch workflows for controlled deployments:
- `30-build-container.yml` - Manual container builds
- `32-release-aca-container.yml` - Manual container app deployments
- `21-release-appservice-zip.yml` - Manual app service deployments

**To Re-enable** (not recommended):
1. Rename file back to `.yml`
2. Update branch conditions as needed
3. Consider adding approval gates for production deployments

## Deployment Process

For controlled deployments, follow this manual process:

1. **Code Changes**: Submit PR → CI validates → Merge after approval
2. **Build Phase**: Manually trigger build workflows as needed
3. **Deploy Phase**: Manually trigger deployment workflows to specific environments
4. **Verification**: Run health checks and monitoring

This ensures deployments are intentional, reviewed, and controlled.