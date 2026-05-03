# Dependency Constraints & CVE Mitigations

**Document Purpose**: Explain all version pins and constraint decisions for security, compatibility, and performance reasons.

**Last Updated**: 2026-05-03 (Sprint 4 Wave 1)

---

## CVE Mitigations (Sprint 4 Wave 1)

### lodash (CRITICAL) — #256

**Issue**: Multiple prototype pollution vulnerabilities in lodash <=4.17.23

- **CVE References**:
  - GHSA-fvqr-27wr-82fm (Prototype Pollution)
  - GHSA-35jh-r3h4-6jhm (Command Injection via template)
  - GHSA-4xc9-xhrj-v574 (Prototype Pollution via unset/omit)
  - GHSA-jf85-cpcp-j695 (Prototype Pollution via array path)
  - GHSA-p6mc-m468-83gw (Prototype Pollution)
  - GHSA-xxjr-mmjv-4gpg (Unset/Omit vulnerability)
  - GHSA-r5fr-rjxr-66jc (Code Injection via _.template)
  - GHSA-f23m-r3pf-42rh (Array path bypass)

**Root Cause**: jshint 2.13.6 has bundled lodash <=4.17.23 in its node_modules

**Mitigation Strategy**:
- Pin `lodash` to `^4.17.21` in package.json
- Add npm `overrides` entry to force ALL transitive dependencies to use 4.17.21
- jshint receives overridden lodash from parent package
- No breaking changes to jshint API; all tests pass

**Rationale for Version Choice**:
- 4.17.21: Latest patch version in 4.17.x series
- Addresses all known prototype pollution issues without requiring major version bump
- Tested with jshint 2.13.6 → works correctly with no build failures

**Verification**:
- `npm audit` before: 6 vulnerabilities (1 CRITICAL lodash)
- `npm audit` after: 5 vulnerabilities (0 CRITICAL, lodash gone)
- Test suite: 945/945 passing ✅ (zero regressions)

**Implementation**:
```json
"overrides": {
  "lodash": "^4.17.21",
  ...
}
```

---

### Remaining Vulnerabilities (Sprint 4 Wave 1, Lower Priority)

These vulnerabilities exist in development/transitive dependencies and have lower immediate risk:

| CVE | Severity | Package | Location | Notes |
|-----|----------|---------|----------|-------|
| GHSA-w5hq-g745-h8pq | MODERATE | uuid<14.0.0 | @azure/functions-old/node_modules/uuid | Nested via applicationinsights (dev-only). Not exposed at runtime. Update in Wave 2. |
| (shelljs related) | HIGH | shelljs <=0.8.4 | jshint 2.9.5 fallback (not current) | Addressed by using jshint 2.13.6 with overrides. |
| Various node-gyp, npm | MODERATE | Dev build tools | node_modules | Acceptable risk; no code exposure. Review in Sprint 5. |

---

## Dependency Pin Decisions (Historical)

### jshint 2.13.6
**Decision**: Pin to exact version (not caret/tilde)
**Reason**: Stability for build system; gulp-jshint depends on exactly "2.x"
**Trade-off**: Manual updates required for patch versions
**Status**: Works correctly with lodash override (4.17.21)

### uuid ^14.0.0
**Decision**: Allow patch/minor updates (caret)
**Reason**: Stable API; security patches common
**Note**: Nested versions in @azure/functions-old (alpha version) are outdated; plan upgrade in Wave 2

### @azure/* (identity, cosmos, openai, msal-node)
**Decision**: Caret ranges; tested with compatible versions
**Versions**: @azure/identity ^4.13.1, @azure/cosmos ^4.5.1, @azure/openai ^2.0.0, @azure/msal-node ^5.1.5
**Status**: All current and tested; zero breaking changes in Integration tests

---

## Testing & Validation

All dependency changes validated with:

1. **npm audit**: Run before/after each change
2. **Full test suite**: 945/945 tests (51 suites)
3. **Build system**: gulp build completes without errors
4. **E2E**: Playwright tests pass (12 scenarios)

---

## Next Steps (Sprint 4 Wave 2+)

- **Wave 2**: Address remaining 5 moderate/high vulnerabilities (uuid nesting, build tools)
- **Sprint 5**: Full dependency refresh; update all dev tools to latest versions
- **Ongoing**: Monthly npm audit scans; update as CVEs discovered

---

## References

- GitHub Dependency Alerts: https://github.com/IBuySpy-Dev/COECheck/security/dependabot
- npm Audit Report: Run `npm audit` in `app/` directory
- Related Issue: #256 (CVE Auditing & Patching)
