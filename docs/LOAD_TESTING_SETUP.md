# Load Testing Setup Guide

## Overview

This document describes the K6 load testing framework setup for COECheck application performance testing and baseline establishment.

## K6 Installation

### Windows (Chocolatey)
```powershell
choco install k6
k6 version
```

### Windows (Direct Download)
If Chocolatey has permission issues, download directly:
```powershell
# Download from GitHub releases
Invoke-WebRequest -Uri "https://github.com/grafana/k6/releases/download/v1.7.1/k6-v1.7.1-windows-amd64.zip" -OutFile k6.zip
Expand-Archive -Path k6.zip -DestinationPath C:\k6
# Add C:\k6 to your system PATH
```

### macOS
```bash
brew install k6
k6 version
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

## Verification

```bash
k6 version
# Output: k6 vX.X.X (commit/...)
```

## Project Structure

```
tests/load/
├── README.md                    # Load test execution guide
├── health-check.js              # Basic health endpoint test
├── reader-workflow.js           # Read-heavy user scenario
└── admin-workflow.js            # Write-heavy admin scenario

docs/
├── LOAD_TESTING_SETUP.md        # This file
└── PERFORMANCE_BASELINES.md     # Baseline metrics and thresholds
```

## K6 Test Structure

Each test script includes:

### 1. **Load Stages**
- Ramp-up: Gradually increase virtual users
- Steady-state: Maintain constant load
- Ramp-down: Gradually decrease virtual users

### 2. **Performance Thresholds**
- Response time percentiles (p95, p99)
- Error rates (HTTP 5xx, total failures)
- Custom metrics for business logic

### 3. **Scenario Documentation**
- Clear description of what's being tested
- Expected baseline values
- Resource utilization patterns

## Running Tests

### Basic Execution
```bash
# Run health check test
k6 run tests/load/health-check.js

# Run reader workflow
k6 run tests/load/reader-workflow.js

# Run admin workflow
k6 run tests/load/admin-workflow.js
```

### Custom Base URL
```bash
# Test against staging environment
k6 run --env BASE_URL=https://staging.example.com tests/load/health-check.js

# Test against production (with caution)
k6 run --env BASE_URL=https://api.example.com tests/load/reader-workflow.js
```

### Output Formats

#### JSON Output (for dashboards/analysis)
```bash
k6 run --out json=results.json tests/load/health-check.js
```

#### Cloud Output (K6 Cloud)
```bash
# Requires K6 account at https://cloud.k6.io
k6 run --out cloud tests/load/health-check.js
```

#### InfluxDB Integration (for Grafana)
```bash
k6 run \
  --out influxdb=http://localhost:8086/k6 \
  tests/load/health-check.js
```

## Performance Expectations

### Health Check Test
- **Duration**: ~50 seconds total
- **Virtual Users**: 0-10 VUs
- **Requests**: ~400-500 requests
- **Expected p95 latency**: < 500ms
- **Expected p99 latency**: < 1000ms
- **Expected error rate**: < 1%

### Reader Workflow Test
- **Duration**: ~110 seconds total
- **Virtual Users**: 0-20 VUs
- **Requests**: ~1000-1500 requests
- **Expected p95 latency**: < 1000ms
- **Expected p99 latency**: < 2000ms
- **Expected error rate**: < 2%
- **Expected throughput**: ~10-15 req/s at steady state

### Admin Workflow Test
- **Duration**: ~100 seconds total
- **Virtual Users**: 0-10 VUs
- **Requests**: ~500-800 requests (includes writes)
- **Expected p95 latency**: < 1500ms (slower due to writes)
- **Expected p99 latency**: < 3000ms
- **Expected error rate**: < 2%
- **Write error rate**: < 1%

## Environment Configuration

### Required Environment Variables
```bash
# Base URL of the application
BASE_URL=http://localhost:3000
```

### Optional Configuration
```bash
# K6 configuration file (k6.config.json)
{
  "vus": 10,
  "duration": "30s",
  "ramp": {
    "startVUs": 0,
    "startTime": "0s"
  }
}
```

## CI/CD Integration

### GitHub Actions Example
```yaml
name: Load Testing

on: [push, pull_request]

jobs:
  load-test:
    runs-on: ubuntu-latest
    services:
      app:
        image: your-app-image
        ports:
          - 3000:3000
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Install K6
        run: |
          sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
          echo "deb https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
          sudo apt-get update
          sudo apt-get install k6
      
      - name: Wait for app to start
        run: |
          for i in {1..30}; do
            curl -f http://localhost:3000/health && break
            sleep 1
          done
      
      - name: Run load tests
        run: |
          k6 run --out json=health-results.json tests/load/health-check.js
          k6 run --out json=reader-results.json tests/load/reader-workflow.js
      
      - name: Upload results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: k6-results
          path: '*-results.json'
```

## Interpreting Results

### Key Metrics

**Response Time Percentiles:**
- `p50`: 50th percentile (median) response time
- `p95`: 95th percentile - target threshold for acceptable performance
- `p99`: 99th percentile - identifies slowest outliers

**Request Statistics:**
```
http_reqs.............: 500      [========] 100%
http_req_duration.....: avg=250ms p(95)=500ms p(99)=1000ms
http_req_failed.......: 0        [========] 0%
```

**Virtual User Lifecycle:**
```
vus...................: 10       [========] 100%
vus_max...............: 20
```

### Threshold Failures

If tests fail, K6 will return a non-zero exit code:
```bash
k6 run tests/load/health-check.js
# Exit code 1 = Thresholds exceeded
# Exit code 0 = All thresholds passed
```

## Troubleshooting

### Connection Refused
**Problem**: `Connection refused` when connecting to app

**Solution**:
1. Verify app is running: `curl http://localhost:3000/health`
2. Check the BASE_URL environment variable
3. Ensure firewall allows localhost connections

### DNS Resolution Failures
**Problem**: `getaddrinfo: nodename nor servname provided`

**Solution**:
1. Verify the hostname/URL is correct
2. Check network connectivity: `ping hostname.com`
3. Try with IP address instead of hostname

### High Error Rates
**Problem**: Threshold exceeded: `http_req_failed {rate<0.02}`

**Solution**:
1. Check app logs for errors
2. Reduce VU count to isolate issues
3. Verify app has sufficient resources (memory, connections)
4. Check database connectivity

### Memory Issues
**Problem**: K6 process consuming excessive memory

**Solution**:
1. Reduce number of VUs
2. Reduce test duration
3. Add `sleep()` calls between requests
4. Check for memory leaks in application code

## Best Practices

1. **Baseline First**: Establish baselines against a stable environment before performance tuning
2. **Isolate Variables**: Run tests one at a time to identify performance regressions
3. **Monitor Resources**: Watch CPU, memory, and disk I/O during tests
4. **Document Environment**: Record app version, OS, hardware specs with baselines
5. **Version Tests**: Keep test scripts in git with clear comments
6. **Regular Runs**: Run load tests regularly (nightly, per-release) to catch regressions
7. **Threshold Management**: Update thresholds based on business requirements, not initial results

## Additional Resources

- [K6 Official Documentation](https://k6.io/docs/)
- [K6 JavaScript API](https://k6.io/docs/javascript-api/)
- [K6 Performance Testing Best Practices](https://k6.io/blog/performance-testing-best-practices/)
- [K6 Cloud Integration](https://k6.io/docs/cloud/)

## Support

For issues or questions about load testing:
1. Check K6 documentation
2. Review test script comments
3. Check logs in `docs/PERFORMANCE_BASELINES.md`
4. Consult the team performance guidelines
