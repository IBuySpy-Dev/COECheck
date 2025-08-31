#!/bin/bash

# Fix Azure AD App Registration for MSAL.js SPA
# This script converts a Web Application to Single-Page Application configuration

set -euo pipefail

# Configuration
APP_NAME="COECheck"
PRODUCTION_URL="https://aca-REDACTED.REDACTED-ACA-ENV.swedencentral.azurecontainerapps.io"
DEV_URL="http://localhost:3004"

echo "🔧 Fixing Azure AD App Registration for MSAL.js SPA..."

# Get the application ID
echo "📋 Finding Azure AD App Registration '$APP_NAME'..."
APP_ID=$(az ad app list --display-name "$APP_NAME" --query "[0].appId" -o tsv)

if [ -z "$APP_ID" ]; then
    echo "❌ App registration '$APP_NAME' not found!"
    echo "Available apps:"
    az ad app list --query "[].{Name:displayName, AppId:appId}" -o table
    exit 1
fi

echo "✅ Found app registration: $APP_ID"

# Get current configuration
echo "📋 Current app registration configuration:"
az ad app show --id "$APP_ID" --query "{Name:displayName, AppId:appId, SignInAudience:signInAudience}" -o table

# Update to SPA configuration
echo "🔄 Updating to Single-Page Application configuration..."

# Create SPA redirect URIs configuration
SPA_REDIRECT_URIS="[\"$PRODUCTION_URL\", \"$DEV_URL\"]"

# Update the app registration
az ad app update --id "$APP_ID" --spa-redirect-uris "$PRODUCTION_URL" "$DEV_URL"

echo "✅ Updated redirect URIs for SPA:"
echo "   - Production: $PRODUCTION_URL"
echo "   - Development: $DEV_URL"

# Verify the update
echo "📋 Verifying configuration..."
az ad app show --id "$APP_ID" --query "{Name:displayName, AppId:appId, SpaRedirectUris:spa.redirectUris}" -o json

echo ""
echo "🎉 Azure AD App Registration fixed!"
echo "🔄 The production site should now authenticate correctly."
echo "🌐 Test at: $PRODUCTION_URL"
