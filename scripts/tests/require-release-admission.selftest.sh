#!/usr/bin/env bash
# Self-test for scripts/ci/require-release-admission.sh (#669).
# No network: stubs gh via GH_BIN. Exit 0 = all pass.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT="$ROOT/scripts/ci/require-release-admission.sh"
STUB_DIR="$(mktemp -d "${TMPDIR:-/tmp}/admission-selftest.XXXXXX")"
PASS=0
FAIL=0
FULL_SHA="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"

cleanup() { rm -rf "$STUB_DIR"; }
trap cleanup EXIT

assert_exit() {
  local name="$1"
  local want="$2"
  shift 2
  set +e
  local out code
  out="$("$@" 2>&1)"
  code=$?
  set -e
  if [[ "$code" -eq "$want" ]]; then
    echo "PASS  $name (exit $code)"
    PASS=$((PASS + 1))
  else
    echo "FAIL  $name (want exit $want got $code)"
    echo "$out" | sed 's/^/  | /'
    FAIL=$((FAIL + 1))
  fi
}

# gh stub: map file lines are workflow=id|status|conclusion
write_gh_stub() {
  local path="$1"
  local map_file="$2"
  cat >"$path" <<EOF
#!/usr/bin/env bash
set -euo pipefail
args=("\$@")
wf=""
i=0
while (( i < \${#args[@]} )); do
  if [[ "\${args[i]}" == "--workflow" ]]; then
    wf="\${args[i+1]}"
  fi
  i=\$((i + 1))
done
if [[ -z "\$wf" ]]; then
  echo "stub gh: missing --workflow" >&2
  exit 2
fi
line=\$(grep -E "^\${wf}=" "$map_file" | head -1 | cut -d= -f2- || true)
if [[ -z "\$line" ]]; then
  echo ""
  exit 0
fi
id=\$(echo "\$line" | cut -d'|' -f1)
status=\$(echo "\$line" | cut -d'|' -f2)
conclusion=\$(echo "\$line" | cut -d'|' -f3)
printf '%s\t%s\t%s\n' "\$id" "\$status" "\$conclusion"
exit 0
EOF
  chmod +x "$path"
}

admit() {
  local stub="$1"
  shift
  ADMISSION_POLL_SEC=0 \
  ADMISSION_TIMEOUT_SEC="${ADMISSION_TIMEOUT_SEC:-2}" \
  GH_BIN="$stub" \
  GITHUB_REPOSITORY="${GITHUB_REPOSITORY:-o/r}" \
  bash "$SCRIPT" "$@"
}

map_ok="$STUB_DIR/map-ok.txt"
cat >"$map_ok" <<'EOF'
01-ci.yml=101|completed|success
02-test.yml=102|completed|success
EOF
write_gh_stub "$STUB_DIR/gh-ok" "$map_ok"

map_fail="$STUB_DIR/map-fail.txt"
cat >"$map_fail" <<'EOF'
01-ci.yml=201|completed|success
02-test.yml=202|completed|failure
EOF
write_gh_stub "$STUB_DIR/gh-fail" "$map_fail"

map_skip="$STUB_DIR/map-skip.txt"
cat >"$map_skip" <<'EOF'
01-ci.yml=301|completed|success
02-test.yml=302|completed|skipped
EOF
write_gh_stub "$STUB_DIR/gh-skip" "$map_skip"

map_cancel="$STUB_DIR/map-cancel.txt"
cat >"$map_cancel" <<'EOF'
01-ci.yml=401|completed|cancelled
02-test.yml=402|completed|success
EOF
write_gh_stub "$STUB_DIR/gh-cancel" "$map_cancel"

map_missing="$STUB_DIR/map-missing.txt"
cat >"$map_missing" <<'EOF'
01-ci.yml=501|completed|success
EOF
write_gh_stub "$STUB_DIR/gh-missing" "$map_missing"

assert_exit "success both required" 0 \
  env COMMIT_SHA="$FULL_SHA" bash -c 'admit(){ local stub="$1"; shift; ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC="${ADMISSION_TIMEOUT_SEC:-2}" GH_BIN="$stub" GITHUB_REPOSITORY="${GITHUB_REPOSITORY:-o/r}" bash "'"$SCRIPT"'" "$@"; }; admit "$@"' _ "$STUB_DIR/gh-ok"

# Direct env invocations (clearer)
assert_exit "success both" 0 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" COMMIT_SHA="$FULL_SHA" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "sibling unit-test failure" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-fail" COMMIT_SHA="$FULL_SHA" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "skipped unit tests fail-closed" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-skip" COMMIT_SHA="$FULL_SHA" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "cancelled CI fail-closed" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-cancel" COMMIT_SHA="$FULL_SHA" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "short SHA refused" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" COMMIT_SHA=abc123 GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "non-hex SHA refused" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" COMMIT_SHA=zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "missing unit-test run times out" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=0 GH_BIN="$STUB_DIR/gh-missing" COMMIT_SHA="$FULL_SHA" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "missing sha" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" GITHUB_REPOSITORY=o/r bash "$SCRIPT"
assert_exit "cli flags success" 0 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" bash "$SCRIPT" --sha "$FULL_SHA" --repo o/r
assert_exit "empty workflows refused" 1 env ADMISSION_POLL_SEC=0 ADMISSION_TIMEOUT_SEC=2 GH_BIN="$STUB_DIR/gh-ok" COMMIT_SHA="$FULL_SHA" REQUIRED_WORKFLOWS=, GITHUB_REPOSITORY=o/r bash "$SCRIPT"

echo ""
echo "Results: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
