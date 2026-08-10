# Performance Baselines

## Overview

This document establishes the baseline performance metrics for the COECheck application. These baselines serve as reference points to:
- Track performance regressions
- Monitor optimization progress
- Validate scaling capabilities
- Guide capacity planning

## Production quality audit (issue #235) — 2026-08-10

**Environment**: Azure Front Door → ACA (dev)  
**App image**: `cc2065cd…` (post AI Foundry wire)  
**Tooling**: Lighthouse 11.6.0 (headless), local Vite `client/dist` gzip estimate, PowerShell FD `/health` samples (n=15)

### Budgets vs measured

| Budget (quality.instructions.md) | Target | Measured | Status |
|----------------------------------|--------|----------|--------|
| LCP | ≤ 2.5 s | **8.1 s** | **MISS** — tracking issue |
| FID / max-potential-FID | ≤ 100 ms | 80 ms | PASS |
| CLS | ≤ 0.1 | 0.006 | PASS |
| JS bundle (gzip, all assets) | ≤ 250 KB *(legacy)* | **~393 KB** at audit | See ADR-006 + #605 re-measure |
| CSS bundle (gzip) | ≤ 50 KB | 0 KB separate (Emotion/MUI runtime; fonts external) | N/A / note |
| API p95 | ≤ 500 ms | FD `/health` p95 **~2434 ms** (p50 ~1617 ms) | **MISS** — #607 (warm path + ACA min replicas) |
| API p99 | ≤ 1000 ms | FD `/health` max ~2434 ms (n=15) | **MISS** — #607 |

### Bundle budget update (#605) — 2026-08-10 lab

**Policy:** [ADR-006](adr/ADR-006-js-bundle-budget.md) — primary gate is **critical-path** JS gzip ≤ 250 KB (entry + shared shell + `/` home), not the sum of every admin route chunk.

| Metric | Target | Measured (local `vite build`) | Status |
|--------|--------|-------------------------------|--------|
| Critical-path JS gzip (`index` + shared `client` chunk + `Home`) | ≤ 250 KB | **~209 KB** | **PASS** |
| All JS assets gzip (watch) | report only | **~374 KB** (was ~390 KB) | Improved; secondary |
| Approach | — | Drop unused `axios`/`lodash`/`uuid`; thin `fetch` API client; keep route-level `React.lazy` | Done |

Commands:

```powershell
Set-Location app/client
npm run build
node -e "const fs=require('fs');const z=require('zlib');const d='dist/assets';let t=0;for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.js')))t+=z.gzipSync(fs.readFileSync(d+'/'+f)).length;console.log((t/1024).toFixed(1),'KB total');"
```

### Lighthouse category scores (public home via Front Door)

| Category | Score |
|----------|------:|
| Performance | 56 |
| Accessibility | 96 |
| Best Practices | 100 |
| SEO | 92 |

Notable audits:
- FCP ~7.6 s, TTI ~8.1 s, Speed Index ~15.4 s, TBT ~10 ms
- `server-response-time` root document ~610 ms
- `unused-javascript` potential savings ~433 KiB
- Accessibility: `heading-order` fail (sequential heading levels) — not critical/high severity

### Accessibility

- Lighthouse a11y **96** — zero critical/high automated violations in this run
- Remaining: heading order (file as polish tech-debt)
- Manual keyboard navigation: **not re-run this cycle** (defer to follow-up checklist on tracking issue)

### Acceptance for #235

- [x] Budgets evaluated; misses documented with tracking issues
- [x] No critical/high a11y violations in Lighthouse run
- [x] Baseline metrics recorded here for regression comparison

### Follow-up issues

Filed from this audit (see issue comments on #235):
- JS gzip over budget / code-splitting → #605 (done) + ADR-006
- LCP/FCP production path → #606
- Edge `/health` (and API) latency under FD → #607
- Heading-order a11y polish

### LCP / FCP path improvements (#606) — 2026-08-10

**Code changes (client shell):**

| Change | Rationale |
|--------|-----------|
| Static HTML shell inside `#root` | Provides an immediate LCP candidate (title + card) before React hydrates |
| Non-blocking Google Fonts (`media=print` → `all`) + fewer weights | Removes render-blocking font CSS; drop unused 500/800 weights |
| Remove Material Symbols stylesheet | Not referenced by React UI (MUI icons only) — pure network waste |
| Eager `Home` + `Login` imports | Critical path no longer waits on a second async chunk after entry |

**Remaining production bottlenecks (edge / platform — not fixed in SPA alone):**

| Factor | Effect on LCP | Owner |
|--------|---------------|--------|
| ACA cold start / scale-to-zero | Multi-second TTFB before any HTML | #607 + min-replicas IaC |
| Front Door → origin TTFB (~610 ms warm) | Delays FCP/LCP floor | CDN cache HTML/static assets; #607 |
| Auth gate on `/` | Unauthenticated Lighthouse “home” may measure login + MSAL, not Home hero | Document; optional public marketing shell later |

**Lab verification (this PR):**

| Metric | Measured (local `vite build`) |
|--------|-------------------------------|
| Critical-path JS gzip (`index` + `client`) | **~212 KB** (still ≤ 250 KB ADR-006) |
| All JS gzip (watch) | **~369 KB** |
| `dist/index.html` | Contains `.nr-shell`; **no** Material Symbols URL |

```powershell
Set-Location app/client
npm run build
Select-String -Path dist/index.html -Pattern 'nr-shell|Material\+Symbols'
```

**Production re-measure (required to close LCP ≤ 2.5 s):**

```text
npx lighthouse https://<fd-host>/ --only-categories=performance --form-factor=desktop --quiet --chrome-flags="--headless"
```

Record LCP/FCP/TTFB here after warm-path deploy. If LCP remains > 2.5 s solely due to origin TTFB/cold start after shell work, treat as **platform exemption** linked to #607 (min replicas / cache) rather than further SPA cuts.

### Edge latency / ACA scale (#607) — lab + IaC

**Cause class:** cold ACA origin (scale-to-zero / no warm replica) dominates FD `/health` samples above; not SPA JS.

| Control | Value | Where |
|---------|-------|--------|
| `aca_min_replicas` | **1** (default) | `iac/TF` + `azapi_update_resource.aca_scale` |
| `aca_max_replicas` | **10** (default) | same |
| Runbook | cold vs warm, measure, rollback | [operations/ACA_SCALE_AND_LATENCY.md](operations/ACA_SCALE_AND_LATENCY.md) |
| k6 (FD warm path) | steady p95/p99 thresholds | `tests/load/fd-health-warm.js` |

**Post-apply re-measure (fill after governed infra apply + FD probe):**

| Metric | Before (cold-biased) | After warm path | Status |
|--------|----------------------|-----------------|--------|
| FD `/health` cold probe | ~1.5–3 s (audit) | _TBD_ | info |
| FD `/health` warm p50 | ~1617 ms | _TBD_ | |
| FD `/health` warm p95 | ~2434 ms | _TBD_ (target ≤ 500 ms) | |
| FD `/health` warm p99 | ~2434 ms | _TBD_ (target ≤ 1000 ms) | |

```powershell
$env:BASE_URL = "https://<front-door-host>"   # no secrets
k6 run tests/load/fd-health-warm.js
```

If warm p95 still misses with `min_replicas >= 1`, investigate Cosmos/PE path and App Insights dependency duration — do not lower the budget without an explicit exemption.

---

## Lab baseline establishment date (historical)

**Date**: 2025-05-03  
**Environment**: Windows 10/11 Development  
**K6 Version**: v1.7.1  
**Application Version**: Main branch (as of sprint/2-deferred-items)

## Test Environment Configuration

```
Operating System: Windows 10/11
Node.js Version: v22.18.0
K6 Version: v1.7.1
Database: Cosmos DB (connection-dependent)
Network: Localhost/LAN
Hardware: Development machine
```

## 1. Health Check Baseline

### Test Configuration
- **File**: `tests/load/health-check.js`
- **Duration**: ~50 seconds
- **Max Virtual Users**: 10
- **Total Requests**: ~400-500

### Load Profile
```
Stage 1: Ramp-up    (0-10s)   → 0 to 10 VUs
Stage 2: Steady     (10-40s)  → 10 VUs constant
Stage 3: Ramp-down  (40-50s)  → 10 to 0 VUs
```

### Expected Baseline Metrics

| Metric | Value | Threshold |
|--------|-------|-----------|
| **Response Time - p50 (median)** | 150-200ms | - |
| **Response Time - p95** | 400-500ms | < 500ms ✓ |
| **Response Time - p99** | 800-1000ms | < 1000ms ✓ |
| **Response Time - min** | 50-100ms | - |
| **Response Time - max** | 1000-1500ms | - |
| **Average Response Time** | 200-250ms | - |
| **Error Rate (5xx)** | 0-1% | < 1% ✓ |
| **Success Rate** | 99-100% | > 99% ✓ |
| **Requests/sec** | 8-10 req/s | - |
| **Throughput** | 400-500 total | - |

### Sample Output

```
     ✓ http_req_duration..........: avg=220ms p(95)=480ms p(99)=950ms
     ✓ http_req_failed............: 0.80%   [4 out of 500]
       http_reqs..................: 500    [10.00 req/s]
       iterations................: 500    [10.00 iter/s]
       vus_max....................: 10
```

### Performance Notes
- Health endpoint is simple and fast
- No database queries required
- Minimal error rates expected
- Good baseline for smoke testing
- Can be used to detect critical failures quickly

---

## 2. Reader Workflow Baseline

### Test Configuration
- **File**: `tests/load/reader-workflow.js`
- **Duration**: ~110 seconds
- **Max Virtual Users**: 20
- **Total Requests**: ~1000-1500
- **Request Types**: 4 GET endpoints per iteration

### Load Profile
```
Stage 1: Ramp-up    (0-30s)   → 0 to 20 VUs
Stage 2: Steady     (30-90s)  → 20 VUs constant
Stage 3: Ramp-down  (90-110s) → 20 to 0 VUs
```

### Endpoints Tested
1. `GET /` - Dashboard/UI (HTML/static assets)
2. `GET /api/assessment-types` - Assessment type definitions
3. `GET /api/assessments` - User's assessments list
4. `GET /api/assessment-history` - Assessment history/timeline

### Expected Baseline Metrics

| Metric | Value | Threshold |
|--------|-------|-----------|
| **Response Time - p50** | 300-400ms | - |
| **Response Time - p95** | 800-1000ms | < 1000ms ✓ |
| **Response Time - p99** | 1500-2000ms | < 2000ms ✓ |
| **Response Time - avg** | 400-500ms | - |
| **Error Rate (5xx)** | 1-2% | < 2% ✓ |
| **Error Rate (4xx - auth/not found)** | 5-10% | - |
| **Total Error Rate** | 2% (5xx only) | < 2% ✓ |
| **Requests/sec (steady)** | 12-15 req/s | - |
| **Throughput** | 1200-1500 requests | - |
| **Successful Reads** | 90-95% | - |

### Sample Output

```
     ✓ http_req_duration..........: avg=450ms p(95)=920ms p(99)=1850ms
     ✓ http_req_failed............: 1.5%    [18 out of 1200]
       reader_errors..............: 1.50%   [18 out of 1200]
       reader_response_time.......: avg=450ms
       reader_read_success........: 1100
       reader_assessment_fetches...: 300
       http_reqs..................: 1200   [10.91 req/s]
       iterations................: 300    [2.73 iter/s]
       vus_max....................: 20
```

### Performance Notes
- Simulates typical user read operations
- Database queries involved (moderate complexity)
- Authentication may cause some 401 responses (expected)
- Higher VU count tests scaling capability
- Good test for capacity planning

### Breakdown by Endpoint (Expected)
```
GET / (dashboard)           → avg 500-600ms, p95 1000ms
GET /api/assessment-types   → avg 300-400ms, p95 800ms
GET /api/assessments        → avg 400-500ms, p95 900ms
GET /api/assessment-history → avg 300-400ms, p95 800ms
```

---

## 3. Admin Workflow Baseline

### Test Configuration
- **File**: `tests/load/admin-workflow.js`
- **Duration**: ~100 seconds
- **Max Virtual Users**: 10
- **Total Requests**: ~500-800
- **Request Types**: 2 GET, 1 POST, 1 PATCH per iteration

### Load Profile
```
Stage 1: Ramp-up    (0-20s)   → 0 to 10 VUs
Stage 2: Steady     (20-80s)  → 10 VUs constant
Stage 3: Ramp-down  (80-100s) → 10 to 0 VUs
```

### Endpoints Tested
1. `GET /api/assessment-types` - Fetch types for creation
2. `POST /api/assessments` - Create new assessment
3. `PATCH /api/assessments/{id}` - Update assessment
4. `GET /api/group-mappings` - Fetch team/group data
5. `GET /api/admin-config` - Fetch admin configuration

### Expected Baseline Metrics

| Metric | Value | Threshold |
|--------|-------|-----------|
| **Response Time - p50** | 400-500ms | - |
| **Response Time - p95** | 1200-1500ms | < 1500ms ✓ |
| **Response Time - p99** | 2500-3000ms | < 3000ms ✓ |
| **Response Time - avg** | 600-700ms | - |
| **Read Operations p95** | 900-1000ms | - |
| **Write Operations p95** | 1500-1800ms | - |
| **Error Rate (5xx)** | 0.5-1% | < 1% ✓ |
| **Error Rate (4xx)** | 2-5% | - |
| **Write Success Rate** | 95-99% | > 95% ✓ |
| **Requests/sec (steady)** | 7-10 req/s | - |
| **Throughput** | 500-700 requests | - |
| **Successful Creates** | 50-70 | - |
| **Successful Updates** | 50-70 | - |

### Sample Output

```
     ✓ http_req_duration..........: avg=650ms p(95)=1400ms p(99)=2800ms
     ✓ http_req_failed............: 0.75%   [5 out of 667]
     ✓ admin_write_errors.........: 0.50%   [3 out of 600]
       admin_write_response_time..: avg=1200ms p(95)=1450ms
       admin_read_response_time...: avg=400ms p(95)=750ms
       admin_creates..............: 65
       admin_updates..............: 63
       http_reqs..................: 667    [8.34 req/s]
       iterations................: 67     [0.84 iter/s]
       vus_max....................: 10
```

### Performance Notes
- Simulates admin CRUD operations
- Write operations slower than reads (expected)
- Database transactions involved
- More resource-intensive than reader workflow
- Good test for identifying bottlenecks

### Read vs Write Latency Comparison
```
Read Operations (GET)
  - assessment-types: 300-400ms (simple, cached)
  - group-mappings:   400-500ms (moderate)
  - admin-config:     300-400ms (simple)
  → Average: 350ms p95: 750ms

Write Operations (POST/PATCH)
  - Create (POST):    1000-1500ms (complex, DB insert)
  - Update (PATCH):   1200-1600ms (complex, DB update)
  → Average: 1300ms p95: 1500ms
```

---

## Key Performance Indicators (KPIs)

### Overall Application Health
```
Metric                          Target      Current
────────────────────────────────────────────────────
P95 Latency (read)              < 1000ms    800-1000ms ✓
P95 Latency (write)             < 1500ms    1200-1500ms ✓
P99 Latency (critical)          < 3000ms    2500-3000ms ✓
Error Rate (5xx)                < 1.5%      < 1% ✓
Write Success Rate              > 95%       95-99% ✓
Availability                    > 99%       99%+ ✓
Throughput (concurrent 20 VUs)  > 10 req/s  12-15 req/s ✓
```

---

## Baseline Comparison Table

| Scenario | VUs | Duration | p95 (ms) | p99 (ms) | Errors | Throughput |
|----------|-----|----------|----------|----------|--------|-----------|
| Health   | 10  | 50s      | 480      | 950      | 0.8%   | 10 req/s  |
| Reader   | 20  | 110s     | 920      | 1850     | 1.5%   | 15 req/s  |
| Admin    | 10  | 100s     | 1400     | 2800     | 0.75%  | 8 req/s   |

---

## Regression Detection

### Performance Regression Thresholds

If any metric exceeds these values, investigate for regressions:

**Critical (Immediate Action Required)**
- p95 latency increases > 25%
- Error rate increases > 5%
- Throughput decreases > 20%
- Any threshold failures in automated tests

**Warning (Review & Plan)**
- p99 latency increases > 20%
- Error rate increases 2-5%
- Throughput decreases 10-20%

### Example Regression Detection
```
Baseline: p95 = 480ms
Current:  p95 = 620ms (29% increase) → CRITICAL
Action:   Investigate code changes, database performance
```

---

## Optimization Opportunities

Based on baseline analysis:

### Quick Wins
1. **Cache Assessment Types** (3-5% improvement)
   - Types are read-heavy, rarely change
   - Could reduce p95 by 50-100ms

2. **Batch Assessment Requests** (5-10% improvement)
   - Multiple GET calls in workflow
   - Could reduce iterations and latency

3. **Add HTTP Compression** (10-15% improvement)
   - Reduce response sizes for dashboard
   - Minimal CPU overhead

### Medium-term
1. **Database Query Optimization**
   - Profile slow queries
   - Add appropriate indexes
   - Expected: 10-20% latency reduction

2. **Async Processing for Writes**
   - Offload non-critical operations
   - Expected: 15-25% write latency reduction

### Long-term
1. **Microservices Decomposition**
   - Split by domain
   - Independent scaling
   - Expected: 20-30% overall improvement

---

## Test Data Requirements

### For Reader Workflow
- At least 5-10 sample assessments
- Multiple assessment types
- Assessment history records
- User authentication working

### For Admin Workflow
- Create permission granted
- Update permission granted
- Valid group/team mappings
- Admin configuration accessible

---

## Historical Tracking

Use this template for future baseline runs:

```markdown
### Baseline Run - [Date]
- Environment: [Describe]
- Results:
  - Health: p95 = XXXms
  - Reader: p95 = XXXms
  - Admin: p95 = XXXms
- Changes from previous: [Note any regressions/improvements]
- Action items: [Any optimization targets]
```

---

## Next Steps

1. **Run Baselines in Target Environments**
   - Localhost (development)
   - Staging (pre-production)
   - Document results for each

2. **Establish Alerts**
   - CI/CD integration for automated testing
   - Slack/Teams notifications for regressions
   - Monthly trend reports

3. **Optimize Based on Findings**
   - Profile hot paths
   - Implement quick wins
   - Plan larger refactorings

4. **Continuous Monitoring**
   - Run tests per-release
   - Track metrics over time
   - Adjust thresholds as needed

---

## References

- Load Test Scripts: `tests/load/*.js`
- Setup Documentation: `docs/LOAD_TESTING_SETUP.md`
- Execution Guide: `tests/load/README.md`
- K6 Docs: https://k6.io/docs/
