# Load Testing for NextRung Platform

This directory contains K6 load test scripts for the NextRung platform.

## Setup

### 1. Install K6

**On Windows (via Chocolatey)**:
```powershell
choco install k6
```

**On macOS (via Homebrew)**:
```bash
brew install k6
```

**Or download**: https://k6.io/docs/getting-started/installation/

### 2. Verify Installation

```bash
k6 version
```

## Test Scenarios

### Reader Scenario (`reader.js`)

Simulates typical user behavior:
- List assessments
- View assessment details
- Export assessment results

**Run locally**:
```bash
k6 run tests/load/reader.js
```

**With custom settings**:
```bash
k6 run --vus 10 --duration 30s tests/load/reader.js
```

**Against staging**:
```bash
BASE_URL=https://app-nextrung-dev.azurewebsites.net k6 run tests/load/reader.js
```

### Admin Scenario (`admin.js`)

Simulates admin operations:
- Create assessment types
- List assessments
- View assessment details
- Publish assessments
- List groups

**Run locally**:
```bash
k6 run tests/load/admin.js
```

**With custom settings**:
```bash
k6 run --vus 5 --duration 30s tests/load/admin.js
```

## Performance Targets

### Reader Scenario
- Response time p(95): <500ms
- Response time p(99): <1000ms
- Error rate: <10%

### Admin Scenario
- Response time p(95): <1000ms (admin ops are slower)
- Response time p(99): <2000ms
- Error rate: <10%

## Output

K6 produces a summary at the end of each test run:

```
Summary
├─ http_reqs......................: 250 ok, 0 failed
├─ http_req_duration..............: avg=245ms, p(95)=480ms, p(99)=950ms
├─ http_req_failed................: 0.00%
└─ Iterations.....................: 25 ok, 0 failed
```

## Baseline Metrics

When you run the tests for the first time, capture the baseline:

```bash
k6 run tests/load/reader.js > baseline-reader.txt
k6 run tests/load/admin.js > baseline-admin.txt
```

Compare future runs against these baselines to detect regressions.

## CloudWatch / Application Insights Integration (Future)

To send K6 metrics to Application Insights:

```bash
k6 run \
  --out cloudwatch \
  --execution-segment-enabled=true \
  --execution-segment="1/1" \
  tests/load/reader.js
```

(Requires K6 Cloud or InfluxDB + Grafana setup)

## Troubleshooting

### Connection Refused
- Ensure NextRung server is running on `localhost:3001` (or set `BASE_URL`)
- Check firewall rules

### High Error Rate
- Verify test data exists (assessments created beforehand)
- Check server logs for errors
- Reduce VU count and re-run

### Timeout Errors
- Increase `--duration` if ramp-up is too aggressive
- Check server resource usage

## Next Steps

### Sprint 3 Execution
- Run baseline tests against staging environment
- Compare performance before/after Cloud Agent fixes (#271-274)
- Document bottlenecks and optimization targets
- Plan Sprint 4 performance optimization work

### CI/CD Integration
- Add load tests to GitHub Actions workflow (triggered on demand)
- Archive results in Azure Blob Storage
- Generate trend reports monthly

