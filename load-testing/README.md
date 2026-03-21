# Load Testing

Multi-profile load testing strategy for COECheck using [Azure Load Testing](https://learn.microsoft.com/en-us/azure/load-testing/) with JMeter test plans.

## Test Profiles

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

## Endpoints Covered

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

## Usage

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

## Interpreting Results

### Azure Load Testing Dashboard

After a test run, results are available in the Azure Portal under your Load Testing resource. Key metrics:

- **Response time (p50/p95/p99):** Distribution of request latencies
- **Throughput (req/s):** How many requests the app handles per second
- **Error rate (%):** Percentage of non-2xx responses
- **Concurrent users:** Active virtual users over time

### Pass/Fail Criteria

Each profile defines failure criteria in its `.yaml` config. If any criterion is exceeded, the test fails:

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

## Adding New Endpoints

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

4. **Update the endpoints table** in this README.

## File Structure

```
load-testing/
├── README.md          # This file
├── smoke.yaml         # Azure Load Testing config — smoke profile
├── smoke.jmx          # JMeter test plan — smoke profile
├── load.yaml          # Azure Load Testing config — load profile
├── load.jmx           # JMeter test plan — load profile
├── stress.yaml         # Azure Load Testing config — stress profile
├── stress.jmx         # JMeter test plan — stress profile
├── soak.yaml          # Azure Load Testing config — soak profile
└── soak.jmx           # JMeter test plan — soak profile
```

## Configuration

### Environment Variables

| Variable | Description | Set By |
|----------|-------------|--------|
| `TARGET_URL` | Base URL of the application under test | Azure Load Testing (from workflow) |
| `ASSESSMENT_ID` | Assessment ID for PUT requests (optional) | JMeter property (defaults to `load-test-placeholder`) |

### Secrets Required

| Secret | Description |
|--------|-------------|
| `AZURE_CLIENT_ID` | Azure AD app registration client ID |
| `AZURE_TENANT_ID` | Azure AD tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Azure subscription ID |
| `LOAD_TEST_RESOURCE_NAME` | Azure Load Testing resource name |
| `AZURE_RESOURCE_GROUP` | Azure resource group |
| `CDN_ENDPOINT_URL` | Default target URL (fallback) |
