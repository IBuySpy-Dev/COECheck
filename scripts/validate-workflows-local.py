#!/usr/bin/env python3
"""
Local workflow validation script for GitHub Actions workflows.
Catches common issues before pushing to avoid CI failures.

Usage:
    python3 scripts/validate-workflows-local.py                    # Validate all
    python3 scripts/validate-workflows-local.py .github/workflows/01-ci.yml  # Single file
"""

import sys
import re
import os
from pathlib import Path
from typing import List, Tuple, Optional
import yaml

# Color codes for terminal output
class Colors:
    RED = '\033[0;31m'
    YELLOW = '\033[1;33m'
    GREEN = '\033[0;32m'
    BLUE = '\033[0;34m'
    NC = '\033[0m'  # No Color

def print_error(msg: str) -> None:
    print(f"{Colors.RED}[ERROR] {msg}{Colors.NC}")

def print_warning(msg: str) -> None:
    print(f"{Colors.YELLOW}[WARNING] {msg}{Colors.NC}")

def print_success(msg: str) -> None:
    print(f"{Colors.GREEN}[OK] {msg}{Colors.NC}")

def print_info(msg: str) -> None:
    print(f"{Colors.BLUE}[INFO] {msg}{Colors.NC}")

def print_header(msg: str) -> None:
    print()
    print("=" * 80)
    print(msg)
    print("=" * 80)

class WorkflowValidator:
    def __init__(self, fail_on_warning: bool = False):
        self.errors = 0
        self.warnings = 0
        self.fail_on_warning = fail_on_warning
        
    def validate_file(self, filepath: str) -> bool:
        """Validate a single workflow file."""
        if not os.path.exists(filepath):
            print_error(f"{filepath}: File not found")
            self.errors += 1
            return False
        
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Check 1: YAML Syntax
        if not self._check_yaml_syntax(filepath, content):
            return False
        
        # Check 2: File Format (trailing newline)
        if not self._check_file_format(filepath, content):
            pass  # Warnings don't fail validation
        
        # Check 3: Action Pinning
        if not self._check_action_pinning(filepath, content):
            pass  # Warnings don't fail validation
        
        # Check 4: Secrets
        if not self._check_secrets(filepath, content):
            return False
        
        # Check 5: Workflow Structure
        if not self._check_structure(filepath, content):
            return False
        
        # Check 6: Job Names (for framework integration)
        if not self._check_job_names(filepath, content):
            return False

        # Check 7: Embedded escape sequences (fleet generation bug #481)
        if not self._check_embedded_escapes(filepath, content):
            return False
        
        return True
    
    def _check_yaml_syntax(self, filepath: str, content: str) -> bool:
        """Validate YAML syntax and structure."""
        try:
            data = yaml.safe_load(content)
            if not isinstance(data, dict):
                print_error(f"{filepath}: Root must be a YAML object")
                self.errors += 1
                return False
            
            # Check required top-level keys
            # Note: 'on' is a YAML reserved word and gets parsed as boolean True
            required = {'name', 'jobs'}
            has_on = 'on' in data or True in data  # 'on' may be parsed as boolean True
            
            missing = required - set(data.keys())
            if missing:
                print_error(f"{filepath}: Missing required key(s): {', '.join(sorted(missing))}")
                self.errors += 1
                return False
            
            if not has_on:
                print_error(f"{filepath}: Missing required key: 'on' (workflow trigger)")
                self.errors += 1
                return False
            
            print_success(f"{filepath}: Valid YAML structure")
            return True
        
        except yaml.YAMLError as e:
            print_error(f"{filepath}: {e}")
            self.errors += 1
            return False
    
    def _check_file_format(self, filepath: str, content: str) -> bool:
        """Check for trailing newline and line endings."""
        if content and not content.endswith('\n'):
            print_warning(f"{filepath}: Missing trailing newline")
            self.warnings += 1
            # Auto-fix
            with open(filepath, 'a') as f:
                f.write('\n')
            print_info(f"{filepath}: Added trailing newline")
            return False
        
        # Check for CRLF line endings (should be LF)
        if '\r\n' in content:
            print_warning(f"{filepath}: Contains CRLF line endings (should be LF)")
            self.warnings += 1
            return False
        
        print_success(f"{filepath}: File format valid (trailing newline, LF line endings)")
        return True
    
    def _check_action_pinning(self, filepath: str, content: str) -> bool:
        """Verify all actions are pinned to commit SHAs."""
        lines = content.split('\n')
        unpinned = []
        
        for i, line in enumerate(lines, 1):
            # Look for 'uses:' lines
            if 'uses:' in line:
                # Extract action reference
                match = re.search(r'uses:\s*(.+?)(?:\s*(?:#.*)?$)', line)
                if match:
                    action = match.group(1).strip()
                    # Check if pinned to 40-char SHA
                    if not re.match(r'^[a-z0-9_-]+/[a-z0-9_-]+@[a-f0-9]{40}$', action, re.IGNORECASE):
                        # Allow github actions' own actions and special cases
                        if 'actions/' in action and not action.endswith('@' + 'a' * 40):
                            unpinned.append((i, action))
        
        if unpinned:
            print_warning(f"{filepath}: Found unpinned actions (should use 40-char commit SHA):")
            for line_num, action in unpinned:
                print(f"  Line {line_num}: {action}")
            self.warnings += 1
            return False
        
        print_success(f"{filepath}: All actions properly pinned to commit SHA")
        return True
    
    def _check_secrets(self, filepath: str, content: str) -> bool:
        """Scan for hardcoded secrets."""
        secret_patterns = {
            'password': r'password\s*[=:]',
            'api_key': r'api[_-]?key\s*[=:]',
            'token': r'(?:access[_-])?token\s*[=:]',
            'client_secret': r'client[_-]?secret\s*[=:]',
            'connection_string': r'connection[_-]?string\s*[=:]',
        }
        
        safe_patterns = [
            r'secrets\.',
            r'github\.token',
            r'id-token:',
            r'mock-',
            r'\$\{\{',  # Template expressions
            r'\$[A-Z_]',  # Environment variables
            r'\$\{[A-Za-z0-9_]*TOKEN',  # ${GH_TOKEN:-} / ${GITHUB_TOKEN}
            r'\$\{?GH_TOKEN',
            r'\$\{?GITHUB_TOKEN',
            r'env\.GH_TOKEN|env\.GITHUB_TOKEN',
            r'=[[:space:]]*\$',  # shell assigns token=$VAR
        ]
        
        issues = []
        lines = content.split('\n')
        
        for i, line in enumerate(lines, 1):
            # Skip comments
            if line.strip().startswith('#'):
                continue
            
            for pattern_name, pattern in secret_patterns.items():
                if re.search(pattern, line, re.IGNORECASE):
                    # Check if it's a safe pattern
                    is_safe = any(re.search(safe, line) for safe in safe_patterns)
                    if not is_safe:
                        issues.append((i, line.strip(), pattern_name))
        
        if issues:
            print_error(f"{filepath}: Potential hardcoded secrets detected:")
            for line_num, line, pattern in issues:
                print(f"  Line {line_num} ({pattern}): {line}")
            self.errors += 1
            return False
        
        print_success(f"{filepath}: No hardcoded secrets detected")
        return True
    
    def _check_structure(self, filepath: str, content: str) -> bool:
        """Validate workflow structure."""
        try:
            data = yaml.safe_load(content)
            
            # Check that 'on' (parsed as True) has valid triggers
            # Note: YAML parses 'on' as boolean True
            triggers = data.get(True) or data.get('on')  # Handle both cases
            if not triggers:
                # This is a real error - no triggers defined
                print_error(f"{filepath}: No triggers defined")
                self.errors += 1
                return False
            
            # Check that 'jobs' is non-empty
            jobs = data.get('jobs', {})
            if not jobs or not isinstance(jobs, dict):
                print_error(f"{filepath}: 'jobs' must be a non-empty object")
                self.errors += 1
                return False
            
            # Basic job structure checks
            for job_name, job_config in jobs.items():
                if not isinstance(job_config, dict):
                    print_error(f"{filepath}: Job '{job_name}' must be an object")
                    self.errors += 1
                    return False
                
                # Check for 'runs-on' or 'strategy'
                if 'runs-on' not in job_config and 'strategy' not in job_config:
                    print_warning(f"{filepath}: Job '{job_name}' missing 'runs-on'")
                    self.warnings += 1
            
            print_success(f"{filepath}: Workflow structure valid")
            return True
        
        except Exception as e:
            print_error(f"{filepath}: {e}")
            self.errors += 1
            return False
    
    def _check_embedded_escapes(self, filepath: str, content: str) -> bool:
        """Fail if content contains literal \\r\\n escape text (fleet gen bug #481)."""
        # Four-character sequence: backslash, r, backslash, n (not real CRLF)
        if "\\r\\n" in content:
            print_error(
                f"{filepath}: embedded literal \\r\\n escape sequences — "
                "regenerate with real newlines (docs/BASECOAT-GENERATION-LEARNINGS.md)"
            )
            self.errors += 1
            return False

        print_success(f"{filepath}: No embedded escape-sequence corruption")
        return True

    def _check_job_names(self, filepath: str, content: str) -> bool:
        """Enforce framework-specific job naming requirements (#484)."""
        try:
            data = yaml.safe_load(content)
            jobs = data.get('jobs', {}) or {}
            basename = os.path.basename(filepath)

            # copilot-setup-steps.yml MUST define job id copilot-setup-steps
            if basename == 'copilot-setup-steps.yml':
                if 'copilot-setup-steps' not in jobs:
                    print_error(
                        f"{filepath}: GitHub Copilot Actions requires a job named "
                        f"'copilot-setup-steps' (found: {', '.join(jobs.keys()) or 'none'})"
                    )
                    self.errors += 1
                    return False
                print_success(f"{filepath}: Framework job 'copilot-setup-steps' present")
                return True

            framework_checks = {
                'copilot-setup-steps': 'Required for GitHub Copilot Actions framework',
                'copilot-security-review': 'Used by Copilot security dispatch',
                'copilot-code-review': 'Used by Copilot code review dispatch',
            }

            for job_name in jobs.keys():
                if job_name in framework_checks:
                    print_info(f"{filepath}: Found framework-integrated job '{job_name}' ({framework_checks[job_name]})")

            return True

        except Exception as e:
            print_warning(f"{filepath}: job name check skipped ({e})")
            self.warnings += 1
            return True
    
    def validate_all(self, workflows_dir: str = '.github/workflows') -> int:
        """Validate all workflow files in a directory."""
        print_header("GitHub Actions Workflow Validator")
        
        # Use os.listdir for cross-platform compatibility
        if not os.path.exists(workflows_dir):
            print_warning(f"Directory not found: {workflows_dir}")
            return 0
        
        workflow_files = []
        for filename in os.listdir(workflows_dir):
            if filename.endswith(('.yml', '.yaml')):
                workflow_files.append(os.path.join(workflows_dir, filename))
        
        if not workflow_files:
            print_warning(f"No workflow files found in {workflows_dir}")
            return 0
        
        print(f"Found {len(workflow_files)} workflow file(s)\n")
        
        all_valid = True
        for workflow in sorted(workflow_files):
            if not self.validate_file(str(workflow)):
                all_valid = False
            print()
        
        print_header("VALIDATION SUMMARY")
        print(f"Errors:   {self.errors}")
        print(f"Warnings: {self.warnings}")
        print()
        
        if self.errors == 0:
            if self.warnings == 0:
                print_success("All checks passed!")
            else:
                print_success(f"All checks passed ({self.warnings} warning(s))")
            return 0
        else:
            print_error(f"Validation failed ({self.errors} error(s))")
            return 1

def main():
    """Main entry point."""
    validator = WorkflowValidator(fail_on_warning=False)
    
    if len(sys.argv) > 1:
        # Validate specific files
        for filepath in sys.argv[1:]:
            validator.validate_file(filepath)
    else:
        # Validate all workflows
        return validator.validate_all()
    
    # Return non-zero if there are errors
    return 1 if validator.errors > 0 else 0

if __name__ == '__main__':
    sys.exit(main())
