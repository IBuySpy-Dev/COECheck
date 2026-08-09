#!/bin/bash
# Local workflow validation - run BEFORE pushing to catch issues early
# Usage: bash scripts/validate-workflows-local.sh [workflow-file]

set -euo pipefail

WORKFLOWS_DIR=".github/workflows"
ERRORS=0
WARNINGS=0

log_error() {
    echo "❌ ERROR: $1" >&2
    ((ERRORS++))
}

log_warning() {
    echo "⚠️  WARNING: $1" >&2
    ((WARNINGS++))
}

log_success() {
    echo "✅ $1"
}

# Color codes
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "GitHub Actions Workflow Local Validator"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Determine which files to check
if [ $# -gt 0 ]; then
    FILES_TO_CHECK="$@"
else
    FILES_TO_CHECK=$(find "$WORKFLOWS_DIR" -type f \( -name "*.yml" -o -name "*.yaml" \))
fi

echo ""
echo "Validating $(echo "$FILES_TO_CHECK" | wc -w) workflow file(s)..."
echo ""

# Check 1: YAML Syntax & Structure
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "CHECK 1: YAML Syntax & Schema"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for file in $FILES_TO_CHECK; do
    # Validate YAML
    if ! python3 -c "import yaml; yaml.safe_load(open('$file', encoding='utf-8'))" 2>/dev/null; then
        log_error "$file: Invalid YAML syntax"
        continue
    fi
    
    # Check required top-level keys
    if ! python3 -c "
import yaml
data = yaml.safe_load(open('$file', encoding='utf-8'))
required = {'name', 'on', 'jobs'}
missing = required - set(data.keys())
if missing:
    print(f'Missing: {missing}')
    exit(1)
" 2>/dev/null; then
        log_error "$file: Missing required top-level key(s)"
        continue
    fi
    
    log_success "$file: Valid YAML structure"
done

# Check 2: File Format Issues
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "CHECK 2: File Format (trailing newline, line endings)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for file in $FILES_TO_CHECK; do
    # Check trailing newline
    if [ -f "$file" ]; then
        if [ -s "$file" ] && [ "$(tail -c 1 "$file" | wc -l)" -eq 0 ]; then
            log_warning "$file: Missing trailing newline (adds one for you)"
            # Auto-fix
            echo "" >> "$file"
        else
            log_success "$file: Has trailing newline"
        fi
    fi
done

# Check 3: Action Pinning
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "CHECK 3: GitHub Actions Must Be Pinned to Commit SHA"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for file in $FILES_TO_CHECK; do
    # Find unpinned actions (not excluding validate-workflows.yml for now)
    UNPINNED=$(grep -E "^\s+- uses:" "$file" 2>/dev/null | grep -v '@[a-f0-9]{40}' || true)
    if [ -n "$UNPINNED" ]; then
        log_error "$file: Found unpinned actions (use 40-char commit SHA):"
        echo "$UNPINNED" | sed 's/^/  /'
    else
        log_success "$file: All actions properly pinned to commit SHA"
    fi
done

# Check 4: Secret Pattern Scanning
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "CHECK 4: No Hardcoded Secrets"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for file in $FILES_TO_CHECK; do
    PATTERNS='(password|secret|api.?key|token|connectionstring|client.?secret)'
    MATCHES=$(grep -riE "$PATTERNS\s*[=:]" "$file" 2>/dev/null || true)
    
    # Filter out safe patterns
    SECRETS=$(echo "$MATCHES" | \
        grep -v '^\s*#' | \
        grep -v 'secrets\.' | \
        grep -v 'github\.token' | \
        grep -v 'id-token:' | \
        grep -v 'mock-' | \
        grep -v '\${{' | \
        grep -v '\$[A-Z_]' || true)
    
    if [ -n "$SECRETS" ]; then
        log_error "$file: Potential hardcoded secrets found:"
        echo "$SECRETS" | sed 's/^/  /'
    else
        log_success "$file: No hardcoded secrets detected"
    fi
done

# Check 5: Workflow Trigger Configuration
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "CHECK 5: Trigger Configuration"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for file in $FILES_TO_CHECK; do
    if python3 -c "
import yaml
data = yaml.safe_load(open('$file', encoding='utf-8'))
triggers = data.get('on', {})
if not triggers:
    print('ERROR: No triggers defined')
    exit(1)
if isinstance(triggers, str):
    # Single trigger like 'push' is ok
    exit(0)
if isinstance(triggers, dict) and triggers:
    # Multiple triggers ok
    exit(0)
print('ERROR: Malformed triggers')
exit(1)
" 2>/dev/null; then
        log_success "$file: Trigger configuration valid"
    else
        log_error "$file: Invalid trigger configuration"
    fi
done

# Summary
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "VALIDATION SUMMARY"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Errors:   $ERRORS"
echo "Warnings: $WARNINGS"
echo ""

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ All checks passed!${NC}"
    exit 0
else
    echo -e "${RED}❌ Validation failed ($ERRORS error(s))${NC}"
    exit 1
fi
