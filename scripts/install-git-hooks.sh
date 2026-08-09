#!/usr/bin/env bash
# install-git-hooks.sh - Enable repository-managed Git hooks for this checkout.
#
# Usage: ./scripts/install-git-hooks.sh
# Safe to run repeatedly. Configures only the current repository.

set -euo pipefail

if ! command -v git >/dev/null 2>&1; then
  echo "Git is required to install repository hooks." >&2
  exit 1
fi

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repository_root="$(git -C "$script_dir" rev-parse --show-toplevel 2>/dev/null)" || {
  echo "The installer must be run from a Git checkout." >&2
  exit 1
}

hook_path="$repository_root/.githooks/commit-msg"
if [[ ! -f "$hook_path" ]]; then
  echo "Required hook not found: $hook_path" >&2
  exit 1
fi

chmod +x "$hook_path"
git -C "$repository_root" config --local core.hooksPath .githooks
echo "Configured local Git hooks path: .githooks"
