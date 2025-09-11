# Container Deployment Workflow - User Guide

## Overview

The **32 - Release Container App** workflow now includes comprehensive image verification to prevent deployment failures and provide clear guidance when issues occur.

## What's New

✅ **Pre-deployment verification** - Automatically checks if container image exists before attempting deployment  
✅ **Clear error messages** - No more mysterious failures, you'll know exactly what's wrong  
✅ **Actionable guidance** - Step-by-step instructions to resolve issues  
✅ **Fallback options** - Suggests using `:latest` when your specific image isn't available  
✅ **Better success reporting** - Shows exactly what was deployed and where to test it  

## How to Use

### Option 1: Deploy Existing Image (Recommended)
1. Go to [Actions → 32 - Release Container App](https://github.com/ivegamsft/COECheck/actions/workflows/32-release-aca-container.yml)
2. Click "Run workflow"
3. Select environment (e.g., `Production`)
4. Use `latest` as image tag (most reliable)
5. Run workflow

### Option 2: Deploy Specific Commit
1. **First, build the image:**
   - Go to [Actions → 30 - Build Container (ACR)](https://github.com/ivegamsft/COECheck/actions/workflows/30-build-container.yml)
   - Click "Run workflow" 
   - Select environment and set image tag to your commit SHA
   - Wait for build to complete

2. **Then deploy:**
   - Go to [Actions → 32 - Release Container App](https://github.com/ivegamsft/COECheck/actions/workflows/32-release-aca-container.yml)
   - Click "Run workflow"
   - Use the same commit SHA as image tag
   - Run workflow

## Error Resolution

### "Container Image Missing" Error

If you see this error, the workflow will provide:
- 📋 **Explanation** of what went wrong
- 🔧 **Option 1**: Step-by-step instructions to build the missing image
- 📦 **Option 2**: Alternative to use `:latest` tag (if available)  
- 🚀 **Future improvement**: Suggestion to enable auto-deployment

### No Images Available

If no container images exist at all:
1. Run the build workflow first: [30 - Build Container (ACR)](https://github.com/ivegamsft/COECheck/actions/workflows/30-build-container.yml)
2. Wait for completion
3. Then run the deployment workflow

## Automated Deployment (Optional)

For seamless deployments, consider enabling the auto-deployment workflow:
1. Rename `.github/workflows/35-auto-deploy.yml.disabled` to `.github/workflows/35-auto-deploy.yml`
2. This will automatically: Code Push → Build → Deploy → Test
3. No manual coordination needed!

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| Image not found | Container wasn't built | Run build workflow first |
| Multiple container apps | Ambiguous app name | Set `ACA_APP_NAME` secret or provide input |
| ACR access denied | Permissions issue | Check Azure RBAC settings |
| Revision not updating | Image already deployed | Check if new image was actually created |

## Success Indicators

When deployment succeeds, you'll see:
- ✅ **Container App name** that was updated
- 🏷️ **Exact image** that was deployed  
- 🌐 **Application URL** for testing
- 📊 **Revision details** confirming the update

This improved workflow eliminates the guesswork and provides a reliable deployment experience.