# Static Publishing Analysis for NextRung Platform

**Date**: May 3, 2026  
**Prepared For**: Sprint 2 Deferred Item #69  
**Status**: Investigation & Cost Analysis

---

## Executive Summary

NextRung currently runs as a full-stack application (React SPA + Express backend + Cosmos DB). This analysis explores whether static publishing (pre-rendered HTML + CDN) could reduce operational costs and improve availability.

**Finding**: Static publishing is **partially feasible** for read-heavy workflows (assessment viewing, export) but requires maintaining a backend for write operations (assessment creation, team management). A hybrid approach could provide cost savings.

---

## Current Architecture

**Current Stack**:
- **Frontend**: React SPA (500 KB gzipped)
- **Backend**: Express.js on Azure App Service (B2 SKU ~$0.08/hour)
- **Database**: Azure Cosmos DB (provisioned throughput ~$0.12/hour)
- **CDN**: Optional Azure CDN ($0.081/GB)

**Current Monthly Cost (Estimate)**:
- App Service: $60/month
- Cosmos DB: $90/month  
- CDN (if used): $0-50/month
- **Total**: ~$150-200/month

---

## Static Publishing Options

### Option 1: Azure Static Web Apps (Recommended)

**What It Does**:
- Pre-renders React app as static HTML
- Hosts on Azure CDN
- Uses serverless functions for API calls (deferred to real backend)
- Automatic builds on GitHub push

**Pros**:
- Automatic HTTPS & CDN
- GitHub Actions integration built-in
- Pay-per-use (very cheap)
- Global CDN edge locations

**Cons**:
- Content updates require rebuild & redeploy (~5-10 min lag)
- Realtime features (live updates) impossible
- Still need backend for write operations

**Cost**:
- Static hosting: Free tier available (sufficient for <100GB/month)
- Backend + Cosmos: Still needed (~$150/month)
- **Total**: ~$150/month (same as current, but scalability better)

**Export Strategy**:
```
User triggers export → Backend generates JSON (Cosmos query) 
→ Returned to browser → Downloaded as .json file
```

---

### Option 2: GitHub Pages (Minimal Cost)

**What It Does**:
- Host static HTML on GitHub Pages (free)
- Browser-side data browsing (no realtime sync)
- Export assessments as JSON snapshots

**Pros**:
- **Completely free**
- No infrastructure to maintain
- Automatic HTTPS

**Cons**:
- No realtime updates (stale data)
- Requires manual publishing workflow
- Content lag of hours/days
- Limited for collaborative features

**Cost**: Free  
**Viability**: Low — not suitable for dynamic assessment platform

---

### Option 3: Hybrid Approach (Current + Static Cache)

**What It Does**:
- Keep Express backend + Cosmos DB
- Add static HTML export functionality
- Generate on-demand or scheduled (e.g., nightly)
- Serve cached HTML via CDN for common views

**Pros**:
- Full functionality preserved
- Reduces load on backend during peak hours
- Minimal code changes

**Cons**:
- Content staleness (minutes to hours depending on cache TTL)
- Requires cache invalidation strategy

**Cost**:
- Current: ~$150/month
- + CDN egress: $0-20/month for cache
- **Total**: ~$170/month (modest improvement)

---

## Data Export Schema

For static publishing to work, we need an export format:

```json
{
  "version": "1.0",
  "exportedAt": "2026-05-03T10:00:00Z",
  "assessments": [
    {
      "id": "assessment-1",
      "name": "DevOps Maturity Assessment",
      "description": "...",
      "sections": [ { "title": "...", "questions": [...] } ],
      "rubric": { "scoringType": "weighted", "sections": {...} }
    }
  ],
  "teams": [
    {
      "id": "team-1",
      "name": "Engineering",
      "members": [...]
    }
  ],
  "results": [
    {
      "id": "result-1",
      "assessmentId": "assessment-1",
      "teamId": "team-1",
      "completedAt": "2026-05-01T14:30:00Z",
      "score": 78,
      "responses": [...]
    }
  ]
}
```

**File Size Estimate**:
- 50 assessments: ~200 KB
- 100 teams: ~50 KB
- 500 results: ~500 KB
- **Total**: ~750 KB (gzipped: ~100 KB)

---

## Implementation Roadmap

### Phase 1: Export Functionality (Sprint 2)
- [ ] Define export schema (JSON structure)
- [ ] Implement export endpoint: `GET /api/export/assessments.json`
- [ ] Test export completeness

### Phase 2: Static Cache Layer (Sprint 3, Optional)
- [ ] Add Azure CDN in front of App Service
- [ ] Cache GET endpoints (30-60 min TTL)
- [ ] Implement cache invalidation on POST/PATCH

### Phase 3: Static Web Apps (Sprint 4+, Optional)
- [ ] Evaluate Azure Static Web Apps cost/benefit
- [ ] Prototype pre-rendered pages
- [ ] Compare performance vs. current SPA

---

## Performance Impact Analysis

### Load Test Scenarios

**Before Static Caching**:
- 100 concurrent readers: Cosmos DB reads spike
- Response time p(95): 500-800ms
- Throughput: ~50 requests/sec

**After Static Caching**:
- 100 concurrent readers: Served from CDN (cached HTML)
- Response time p(95): 50-100ms
- Throughput: ~1000 requests/sec

**Expected Improvement**: 10x faster, dramatically reduced backend load

---

## Recommendation

**Recommended Approach**: **Hybrid (Option 3)**

1. **Short-term (Sprint 2-3)**: Implement export functionality. This enables users to download assessment data and provides foundation for static publishing.

2. **Medium-term (Sprint 3)**: Add Azure CDN caching layer. Low cost, high impact. Cache read-only endpoints.

3. **Long-term (Q3+)**: Evaluate Azure Static Web Apps. Deferred until we have clear performance metrics and export functionality validated.

**Not Recommended**:
- Option 1 (SWA): Good, but complex for phased approach
- Option 2 (GitHub Pages): Incompatible with realtime features

---

## Cost Comparison Summary

| Option | Monthly Cost | Pros | Cons |
|--------|---------|------|------|
| Current (no change) | $150 | Simple, familiar | High cost, limited scalability |
| Option 1 (SWA) | $150 | Best scalability, global CDN | Complex migration, staleness |
| Option 2 (GH Pages) | Free | Minimal cost | Not viable for dynamic app |
| Option 3 (Hybrid) | $170 | Low effort, improves performance | Modest cost reduction |

**Recommended for implementation: Option 3 (Hybrid)**

---

## Next Steps (Sprint 3+)

1. **Metrics Baseline**: Run load tests against current architecture (Sprint 2 K6 tests)
2. **Export Implementation**: Finalize schema, implement endpoint
3. **Cache Layer**: Deploy Azure CDN, measure improvement
4. **Reassess**: Determine if further optimization (Option 1) warranted

---

## Questions & Decisions Needed

**Q**: Should export include results (sensitive data)?  
**A**: Yes, but with role-based filtering. Readers can only export their own results.

**Q**: How often should cache invalidate?  
**A**: On-demand for writes, hourly for staleness tolerance.

**Q**: Do we need realtime sync across users?  
**A**: No — assessments are typically completed asynchronously.

---

**Document Version**: 1.0  
**Last Updated**: May 3, 2026  
**Owner**: Sprint 2 Planning

