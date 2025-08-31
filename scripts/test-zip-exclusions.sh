#!/bin/bash
# Simple test script to validate zip exclusion patterns
# This script tests the functionality of the shared zip-exclude.txt file

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$SCRIPT_DIR/../app"

echo "🧪 Testing zip exclusion patterns..."

cd "$APP_DIR"

# Create test zip
echo "📦 Creating test zip with exclusion patterns..."
zip -r test-exclusions.zip . -x@zip-exclude.txt >/dev/null

# Check that excluded patterns are not in the zip
echo "🔍 Verifying exclusions..."

# Check for tests directory
if unzip -l test-exclusions.zip | grep -q "tests/"; then
    echo "❌ FAIL: tests/ directory found in zip"
    exit 1
else
    echo "✅ PASS: tests/ directory excluded"
fi

# Check for .map files
if unzip -l test-exclusions.zip | grep -q "\.map"; then
    echo "❌ FAIL: .map files found in zip"
    exit 1
else
    echo "✅ PASS: .map files excluded"
fi

# Check for node_modules/.cache/
if unzip -l test-exclusions.zip | grep -q "node_modules/.cache/"; then
    echo "❌ FAIL: node_modules/.cache/ found in zip"
    exit 1
else
    echo "✅ PASS: node_modules/.cache/ excluded"
fi

# Verify that important files are included
if unzip -l test-exclusions.zip | grep -q "package.json"; then
    echo "✅ PASS: package.json included"
else
    echo "❌ FAIL: package.json not found in zip"
    exit 1
fi

if unzip -l test-exclusions.zip | grep -q "server.js"; then
    echo "✅ PASS: server.js included"
else
    echo "❌ FAIL: server.js not found in zip"
    exit 1
fi

# Clean up
rm test-exclusions.zip

echo "🎉 All tests passed! Zip exclusion patterns work correctly."
echo ""
echo "📄 Exclusion patterns used:"
cat zip-exclude.txt