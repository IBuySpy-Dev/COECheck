# Load Testing

Load testing for COECheck using two complementary tools:

- **[k6](https://k6.io/)** — JavaScript-based, developer-friendly, runs locally or in CI
- **[Azure Load Testing](https://learn.microsoft.com/en-us/azure/load-testing/)** — JMeter-based, runs in Azure with built-in dashboards

---

## k6 Scripts (Local & CI)

### Prerequisites

Install k6 ([installation guide](https://grafana.com/docs/k6/latest/set-up/install-k6/)):

```bash
# macOS
brew install k6

# Windows (winget)
winget install k6 --source winget

# Windows (Chocolatey)
choco install k6

# Docker (no install needed)
docker run --rm -i grafana/k6 run - <scripts/reader-browsing.js
```

### Scenario Overview

| Script | Role | VUs | Duration | Endpoints |
|--------|------|-----|----------|-----------|
| `reader-browsing.js` | Reader | 10 | ~2.5 min | assessments, types, FAQs, summaries |
| `contributor-assessment.js` | Contributor | 5 | ~2.5 min | instances CRUD, submit |
| `admin-management.js` | Admin | 3 | ~2.5 min | users, teams, groups, seed, config |
| `mixed-load.js` | All (60/30/10) | 50 | ~3.5 min | Combined workload |

### Quick Start

```bash
# Run from the load-testing/ directory
cd load-testing

# Run a single scenario against local dev server
k6 run scripts/reader-browsing.js

# Target a remote environment
k6 run --env K6_BASE_URL=https://staging.example.com scripts/mixed-load.js

# With auth token (production)
k6 run --env K6_BASE_URL=https://app.example.com \
       --env K6_AUTH_TOKEN=eyJ... \
       scripts/mixed-load.js

# Override VU count for mixed scenario
k6 run --env K6_VUS=100 scripts/mixed-load.js

# Quick smoke test (1 VU, 30s)
k6 run --duration 30s --vus 1 scripts/reader-browsing.js
```

### npm Scripts

```bash
cd load-testing
npm run load-test:reader        # Reader browsing scenario
npm run load-test:contributor   # Contributor assessment flow
npm run load-test:admin         # Admin management scenario
npm run load-test:mixed         # Mixed load (60/30/10 split)
npm run load-test:smoke         # Quick smoke (1 VU, 30s)
npm run load-test:stress        # Stress test (100 VUs)
```

### Configuration

All k6 scripts accept configuration via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `K6_BASE_URL` | `http://localhost:3001` | Target application URL |
| `K6_AUTH_TOKEN` | *(empty — mock auth)* | Bearer token for production |
| `K6_VUS` | `50` | Max VUs for mixed-load scenario |

### Thresholds (Pass/Fail)

All scenarios enforce these thresholds:

| Metric | Threshold |
|--------|-----------|
| `http_req_duration` p95 | < 500ms |
| `http_req_failed` rate | < 1% |

The mixed-load scenario adds per-role thresholds:

| Role | p95 Threshold |
|------|---------------|
| Reader | < 400ms |
| Contributor | < 600ms |
| Admin | < 800ms |

### Reading Results

k6 outputs a real-time summary to the terminal. Key metrics to watch:

```
http_req_duration..........: avg=45ms  min=12ms  med=38ms  max=892ms  p(90)=120ms  p(95)=180ms
http_req_failed............: 0.12%   ✓ 3      ✗ 2497
http_reqs..................: 2500    120.5/s
vus........................: 10      min=0    max=50
```

- **p(95)**: 95th percentile response time — should be < 500ms
- **http_req_failed**: Error rate — should be < 1%
- **http_reqs**: Total requests and throughput (req/s)

For detailed output, export to JSON or use Grafana Cloud:

```bash
# JSON output for post-processing
k6 run --out json=results.json scripts/mixed-load.js

# CSV output
k6 run --out csv=results.csv scripts/mixed-load.js
```

### CI Integration (GitHub Actions)

```yaml
# .github/workflows/load-test-k6.yml
name: k6 Load Test
on:
  workflow_dispatch:
    inputs:
      scenario:
        description: 'Scenario to run'
        required: true
        default: 'reader-browsing'
        type: choice
        options:
          - reader-browsing
          - contributor-assessment
          - admin-management
          - mixed-load
      base_url:
        description: 'Target URL'
        required: false
        default: 'http://localhost:3001'

jobs:
  load-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Install k6
        run: |
          sudo gpg -k
          sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
            --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D68
          echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
            | sudo tee /etc/apt/sources.list.d/k6.list
          sudo apt-get update && sudo apt-get install -y k6

      - name: Run k6 test
        working-directory: load-testing
        run: k6 run --env K6_BASE_URL=${{ inputs.base_url }} scripts/${{ inputs.scenario }}.js
```

### k6 Endpoints Covered

| Endpoint | Method | Reader | Contributor | Admin | Mixed |
|----------|--------|--------|-------------|-------|-------|
| `/api/v1/assessments` | GET | ✅ | | | ✅ |
| `/api/v1/assessments/:id` | GET | ✅ | | | ✅ |
| `/api/v1/assessments/:id/summary` | GET | ✅ | | | ✅ |
| `/api/v1/assessment-types/available` | GET | ✅ | ✅ | | ✅ |
| `/api/v1/documentation/faqs` | GET | ✅ | | | ✅ |
| `/api/v1/assessment-instances` | POST | | ✅ | | ✅ |
| `/api/v1/assessment-instances/:id` | PUT | | ✅ | | ✅ |
| `/api/v1/assessment-instances/:id/submit` | POST | | ✅ | | ✅ |
| `/api/v1/admin/users` | GET | | | ✅ | ✅ |
| `/api/v1/admin/teams` | GET | | | ✅ | ✅ |
| `/api/v1/admin/config` | GET | | | ✅ | |
| `/api/v1/admin/database-status` | GET | | | ✅ | |
| `/api/v1/admin/seed/status` | GET | | | ✅ | |
| `/api/v1/admin/seed` | POST | | | ✅ | ✅ |
| `/api/v1/admin/faqs` | GET | | | ✅ | |
| `/api/v1/groups` | GET | | | ✅ | ✅ |

---

## Azure Load Testing (JMeter)

JMeter-based tests for use with Azure Load Testing service.

### Test Profiles

| Profile | Users | Duration | Purpose | CI-Safe |
|---------|-------|----------|---------|---------|
| **smoke** | 1 | ~30s | Quick endpoint validation | ✅ |
| **load** | 10 | 2 min | Standard load with traffic mix | ❌ |
| **stress** | 50 | 5 min | Find breaking points | ❌ |
| **soak** | 5 | 30 min | Memory leak detection | ❌ |

### Smoke (`smoke.yaml` / `smoke.jmx`)

Quick validation that all GET endpoints respond correctly. Designed for CI pipelines and PR checks.

- **Threads:** 1
- **Iterations:** 5 per endpoint
- **Endpoints:** All 7 GET endpoints
- **Pass criteria:** p95 < 2s, 0% errors
- **Runtime:** < 30 seconds

### Load (`load.yaml` / `load.jmx`)

Standard load test simulating realistic traffic patterns with a mix of read and write operations.

- **Threads:** 10 total (7 read + 2 create + 1 update)
- **Duration:** 2 minutes
- **Ramp-up:** 1→10 users over 30 seconds
- **Traffic mix:** 70% reads, 20% creates, 10% updates
- **Pass criteria:** p95 < 3s, error rate < 1%

### Stress (`stress.yaml` / `stress.jmx`)

High-concurrency test to identify performance bottlenecks and breaking points.

- **Threads:** 50 total (35 read + 10 create + 5 update)
- **Duration:** 5 minutes
- **Ramp-up:** 1→50 users over 60 seconds
- **Traffic mix:** 70% reads, 20% creates, 10% updates
- **Pass criteria:** p99 < 10s, error rate < 5%

### Soak (`soak.yaml` / `soak.jmx`)

Long-running test to detect memory leaks, connection pool exhaustion, and performance degradation over time.

- **Threads:** 5 total (4 read + 1 write)
- **Duration:** 30 minutes
- **Ramp-up:** Immediate (10s)
- **Pass criteria:** p95 < 5s, error rate < 0.1%

### JMeter Endpoints Covered

| Endpoint | Method | Smoke | Load | Stress | Soak |
|----------|--------|-------|------|--------|------|
| `/` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/assessments` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/assessment-types` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/user` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/ui` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/schema` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/admin/database-status` | GET | ✅ | ✅ | ✅ | ✅ |
| `/api/v1/assessments` | POST | ❌ | ✅ | ✅ | ✅ |
| `/api/v1/assessments/:id` | PUT | ❌ | ✅ | ✅ | ✅ |

### Run via GitHub Actions

```bash
# Smoke test (default) — fast CI validation
gh workflow run "40 - Run Azure Load Test" -f environment=dev -f profile=smoke

# Standard load test
gh workflow run "40 - Run Azure Load Test" -f environment=dev -f profile=load

# Stress test — find breaking points
gh workflow run "40 - Run Azure Load Test" -f environment=dev -f profile=stress

# Soak test — memory leak detection
gh workflow run "40 - Run Azure Load Test" -f environment=dev -f profile=soak

# Override target URL
gh workflow run "40 - Run Azure Load Test" \
  -f environment=dev \
  -f profile=load \
  -f target_url=https://my-staging-app.azurewebsites.net
```

### PR-Triggered Smoke Test

The smoke profile runs automatically on pull requests when files in `app/` are changed. This can be disabled by setting the `run_on_pr` input to `false`.

### Azure Load Testing Dashboard

After a test run, results are available in the Azure Portal under your Load Testing resource. Key metrics:

- **Response time (p50/p95/p99):** Distribution of request latencies
- **Throughput (req/s):** How many requests the app handles per second
- **Error rate (%):** Percentage of non-2xx responses
- **Concurrent users:** Active virtual users over time

### JMeter Pass/Fail Criteria

| Profile | Response Time | Error Rate |
|---------|--------------|------------|
| Smoke | p95 > 2s ❌ | > 0% ❌ |
| Load | p95 > 3s ❌ | > 1% ❌ |
| Stress | p99 > 10s ❌ | > 5% ❌ |
| Soak | p95 > 5s ❌ | > 0.1% ❌ |

### What to Look For

- **Smoke failures:** Likely a broken endpoint or deployment issue
- **Load failures:** Application can't handle expected traffic — check app scaling, DB connections
- **Stress failures:** Expected under extreme load — document the breaking point for capacity planning
- **Soak failures:** Memory leaks or connection exhaustion — check for unclosed handles, growing memory

---

## Adding New Endpoints

### k6

Add HTTP requests in the appropriate scenario script under `scripts/`. Use `checkResponse()` from `helpers.js` for standard validation.

### JMeter

1. **Add the HTTP Sampler** to each `.jmx` file inside the appropriate thread group:
   - GET endpoints → Read Traffic thread group (inside the `RandomController`)
   - POST endpoints → Create Traffic thread group
   - PUT/PATCH endpoints → Update Traffic thread group

2. **For GET endpoints**, add to the `RandomController` in each JMX file:
   ```xml
   <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy"
     testname="GET /api/v1/new-endpoint" enabled="true">
     <boolProp name="HTTPSampler.postBodyRaw">false</boolProp>
     <elementProp name="HTTPsampler.Arguments" elementType="Arguments"
       guiclass="HTTPArgumentsPanel" testclass="Arguments">
       <collectionProp name="Arguments.arguments"/>
     </elementProp>
     <stringProp name="HTTPSampler.path">/api/v1/new-endpoint</stringProp>
     <stringProp name="HTTPSampler.method">GET</stringProp>
     <boolProp name="HTTPSampler.follow_redirects">true</boolProp>
     <boolProp name="HTTPSampler.use_keepalive">true</boolProp>
   </HTTPSamplerProxy>
   <hashTree/>
   ```

3. **For POST/PUT endpoints**, ensure you add a `HeaderManager` with `Content-Type: application/json` if the thread group doesn't already have one.

4. **Update the endpoints tables** in this README.

## File Structure

```
load-testing/
├── README.md              # This file
├── package.json           # npm scripts for k6 scenarios
├── scripts/               # k6 test scripts
│   ├── helpers.js         # Shared config, auth headers, checks
│   ├── reader-browsing.js # Reader profile — browse & read
│   ├── contributor-assessment.js  # Contributor profile — create & submit
│   ├── admin-management.js        # Admin profile — manage platform
│   └── mixed-load.js     # Combined 60/30/10 scenario
├── smoke.yaml             # Azure Load Testing config — smoke
├── smoke.jmx              # JMeter test plan — smoke
├── load.yaml              # Azure Load Testing config — load
├── load.jmx               # JMeter test plan — load
├── stress.yaml            # Azure Load Testing config — stress
├── stress.jmx             # JMeter test plan — stress
├── soak.yaml              # Azure Load Testing config — soak
└── soak.jmx               # JMeter test plan — soak
```

## Configuration

### Environment Variables (k6)

| Variable | Default | Description |
|----------|---------|-------------|
| `K6_BASE_URL` | `http://localhost:3001` | Target application URL |
| `K6_AUTH_TOKEN` | *(empty)* | Bearer token for production |
| `K6_VUS` | `50` | Max VUs for mixed-load |

### Environment Variables (JMeter / Azure Load Testing)

| Variable | Description | Set By |
|----------|-------------|--------|
| `TARGET_URL` | Base URL of the application under test | Azure Load Testing (from workflow) |
| `ASSESSMENT_ID` | Assessment ID for PUT requests (optional) | JMeter property (defaults to `load-test-placeholder`) |

### Secrets Required (Azure Load Testing)

| Secret | Description |
|--------|-------------|
| `AZURE_CLIENT_ID` | Azure AD app registration client ID |
| `AZURE_TENANT_ID` | Azure AD tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Azure subscription ID |
| `LOAD_TEST_RESOURCE_NAME` | Azure Load Testing resource name |
| `AZURE_RESOURCE_GROUP` | Azure resource group |
| `CDN_ENDPOINT_URL` | Default target URL (fallback) |
