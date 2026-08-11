# Load Testing Guide

## Quick Start

```bash
# Install K6 (if not already installed)
choco install k6              # Windows with Chocolatey
# OR
brew install k6              # macOS

# Verify installation
k6 version

# Run a load test
cd tests/load
k6 run health-check.js
```

## Available Tests

### 1. Health Check Test (`health-check.js`)
**Purpose**: Basic endpoint availability and response time baseline

**Load Profile**:
- Ramp-up: 10 seconds to 10 VUs
- Steady: 30 seconds at 10 VUs  
- Ramp-down: 10 seconds to 0 VUs
- **Total Duration**: ~50 seconds

**What It Tests**:
- `/health` endpoint availability
- Response time performance (p95 < 500ms, p99 < 1000ms)
- JSON response validity
- Low error rates (< 1%)

**Use Case**: Quick smoke test before deployments, detect critical failures

```bash
k6 run health-check.js
```

### 1b. Front Door warm-path health (`fd-health-warm.js`) — #607
**Purpose**: Edge SLI against **public Front Door** with cold probe vs steady warm window

**Load profile**:
- Setup: single cold probe (informational)
- Warm-up: 15s → 5 VUs
- Steady: 45s → 10 VUs (thresholds apply here)
- Ramp-down: 10s

**Thresholds** (steady custom metric `health_warm_duration`):
- p95 < 500 ms
- p99 < 1000 ms
- Error rate < 1%

```powershell
$env:BASE_URL = "https://<front-door-host>"
k6 run tests/load/fd-health-warm.js
```

See [docs/operations/ACA_SCALE_AND_LATENCY.md](../../docs/operations/ACA_SCALE_AND_LATENCY.md) for ACA `min_replicas` IaC and cold vs warm interpretation.

### 2. Reader Workflow (`reader-workflow.js`)
**Purpose**: Simulate typical read-heavy user operations

**Load Profile**:
- Ramp-up: 30 seconds to 20 VUs
- Steady: 60 seconds at 20 VUs
- Ramp-down: 20 seconds to 0 VUs
- **Total Duration**: ~110 seconds

**What It Tests**:
- Dashboard/UI loading
- Fetching assessment types
- Fetching assessments list
- Reading assessment history
- Simulates normal user workflow

**Endpoints Tested**:
- `GET /` - Dashboard
- `GET /api/assessment-types` - Assessment types
- `GET /api/assessments` - Assessment list
- `GET /api/assessment-history` - History

**Expected Throughput**: ~10-15 req/s at steady state
**Expected p95 Latency**: < 1000ms

```bash
k6 run reader-workflow.js
```

### 3. Admin Workflow (`admin-workflow.js`)
**Purpose**: Simulate admin operations (create/update/delete)

**Load Profile**:
- Ramp-up: 20 seconds to 10 VUs
- Steady: 60 seconds at 10 VUs
- Ramp-down: 20 seconds to 0 VUs
- **Total Duration**: ~100 seconds

**What It Tests**:
- Creating new assessments (POST)
- Updating assessments (PATCH)
- Fetching group mappings
- Configuration management
- Write-heavy scenarios

**Endpoints Tested**:
- `GET /api/assessment-types` - Fetch types
- `POST /api/assessments` - Create assessment
- `PATCH /api/assessments/{id}` - Update assessment
- `GET /api/group-mappings` - Fetch groups
- `GET /api/admin-config` - Fetch config

**Expected p95 Latency**: < 1500ms (slower than reads)
**Expected Write Success Rate**: > 99%

```bash
k6 run admin-workflow.js
```

## Running Tests

### Local Environment

```bash
# Health check against localhost
k6 run health-check.js

# With custom base URL
BASE_URL=http://myserver:3000 k6 run health-check.js

# Powershell syntax
$env:BASE_URL="http://localhost:3000"; k6 run health-check.js
```

### Staging Environment

```bash
# Test against staging
BASE_URL=https://staging.app.example.com k6 run reader-workflow.js
```

### Parallel Execution

```bash
# Run multiple tests in sequence
k6 run health-check.js && k6 run reader-workflow.js && k6 run admin-workflow.js

# Or with summary
Write-Host "=== Health Check ===" 
k6 run health-check.js
Write-Host "`n=== Reader Workflow ===" 
k6 run reader-workflow.js
Write-Host "`n=== Admin Workflow ===" 
k6 run admin-workflow.js
```

## Interpreting Results

### Console Output Format

```
          /\      |‾‾| /‾‾/‾‾/
     /\  /  \     |  |/  /  /
    /  \/    \    |     (  (
   /          \   |  |\  \ \___
  / _________ \  |__| \__\_____| execution: local
 / /         / /\
/_/    ___  / /  \
   |  /   \/ /    \
   | (     / /      \
   \  \___/ /       /
    \___\_\_\      /
        \_/\_\    /

  execution: local
  script: health-check.js
  output: -

  scenarios: (100.00%) 1 scenario, 10 max VUs, 50s max duration (ready for 50s, active for 50s)

     ✓ http_req_duration..........: avg=250ms p(95)=480ms p(99)=950ms
     ✓ http_req_failed............: 0.50%   [25 out of 5000]
       http_reqs..................: 5000   [100.00 req/s]
       http_req_receiving.........: avg=2ms  min=1ms  med=2ms  max=10ms p(90)=2ms  p(95)=3ms
       http_req_sending...........: avg=0ms  min=0ms  med=0ms  max=1ms  p(90)=0ms  p(95)=0ms
       http_req_tls_handshaking...: avg=0ms  min=0ms  med=0ms  max=0ms  p(90)=0ms  p(95)=0ms
       http_req_waiting...........: avg=248ms min=50ms med=240ms max=5000ms p(90)=350ms p(95)=480ms p(99)=950ms
       iteration_duration.........: avg=1.25s min=1.05s med=1.25s max=6.0s  p(90)=1.35s p(95)=1.36s
       iterations................: 5000   [100.00 iter/s]
       vus_max....................: 10

running (0m50s), 0/10 VUs, 5000 complete and 0 interrupted iterations
```

### Key Metrics to Monitor

| Metric | Description | Threshold |
|--------|-------------|-----------|
| `http_req_duration` | Response time | p95 < 500ms, p99 < 1000ms |
| `http_req_failed` | Failed requests (5xx) | < 1% |
| `http_reqs` | Total requests | Verify it meets expectations |
| `iterations` | Test iterations completed | Shows throughput |
| `vus` | Virtual users running | Should reach target |

### Status Codes
- ✓ (checkmark) = Threshold passed
- ✗ (X) = Threshold failed (will exit with code 1)

## Troubleshooting

### Issue: Connection Refused
```
WARN[0000] Request Failed error="dial: address 127.0.0.1:3000: connect: connection refused"
```

**Solutions**:
1. Verify the app is running
2. Check port number (default 3000)
3. Try `curl http://localhost:3000/health` to test directly
4. Check firewall settings
5. Use correct BASE_URL environment variable

### Issue: High Error Rate
```
✗ http_req_failed: 5.25% (262 out of 5000) 
```

**Solutions**:
1. Check application logs
2. Monitor CPU/Memory during test
3. Reduce number of VUs to isolate issues
4. Verify database connections
5. Check for timeouts in app configuration

### Issue: Timeout Errors
```
WARN[0025] Request Failed error="request timeout"
```

**Solutions**:
1. Increase K6 timeout (check script)
2. Check app performance (may be slow)
3. Reduce concurrent VUs
4. Monitor app resources
5. Check network latency

### Issue: Out of Memory
```
FATAL error: CALL_AND_RETRY_LAST Allocation failed
```

**Solutions**:
1. Reduce number of VUs
2. Reduce test duration
3. Decrease iteration count
4. Add more `sleep()` calls between requests
5. Run on machine with more memory

## Understanding Load Profiles

### Ramp-up
Gradually increases virtual users to reach target. Tests application's ability to handle increasing load smoothly.

### Steady State
Maintains constant user load. Tests application stability under sustained load.

### Ramp-down
Gradually decreases virtual users. Ensures application handles graceful shutdown of connections.

## JSON Output Analysis

Export results for detailed analysis:

```bash
# Export to JSON
k6 run --out json=results.json health-check.js

# View results (Windows)
Get-Content results.json | ConvertFrom-Json | Format-Table

# Analyze with tools
# Python: pandas, matplotlib
# Node: any JSON parser
# Excel: Import JSON as data source
```

## Performance Baselines

Baseline metrics have been established and documented in `docs/PERFORMANCE_BASELINES.md`:

- **Health Check**: p95 < 500ms, error rate < 1%
- **Reader Workflow**: p95 < 1000ms, error rate < 2%
- **Admin Workflow**: p95 < 1500ms, error rate < 2%

## Next Steps

1. **Establish Baselines**: Run tests in your target environment
2. **Document Results**: Save baseline metrics from `docs/PERFORMANCE_BASELINES.md`
3. **Set CI/CD Integration**: Add load tests to CI/CD pipeline
4. **Monitor Over Time**: Track performance metrics across releases
5. **Tune Application**: Use results to identify bottlenecks

## Continuous Monitoring

For ongoing performance monitoring:

1. **Run tests per-release**: Before each deployment
2. **Daily baselines**: Nightly automated runs
3. **Performance alerts**: Set up alerts for threshold breaches
4. **Trend analysis**: Compare metrics over time
5. **Capacity planning**: Use data to plan scaling

## Resources

- [K6 Documentation](https://k6.io/docs/)
- [Test Scripts Comments](./): Each script has detailed comments
- [Performance Baselines](../docs/PERFORMANCE_BASELINES.md)
- [Setup Guide](../docs/LOAD_TESTING_SETUP.md)

## Support & Feedback

For issues or improvements to load tests:
1. Review script comments for known limitations
2. Check K6 documentation
3. Consult `docs/LOAD_TESTING_SETUP.md` troubleshooting section
4. Reach out to the development team

