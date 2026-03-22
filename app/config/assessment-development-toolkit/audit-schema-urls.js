#!/usr/bin/env node
/**
 * URL Audit Script for NextRung Assessment Schemas
 * 
 * Scans all assessment schema.json files and checks every URL for validity.
 * Generates a report with broken, redirected, and valid URLs.
 * 
 * Usage:
 *   node audit-schema-urls.js              # Check all schemas
 *   node audit-schema-urls.js --fix        # Generate fix suggestions
 *   node audit-schema-urls.js --json       # Output JSON report
 *   node audit-schema-urls.js --schema coecheck  # Check specific schema
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const ASSESSMENT_TYPES_DIR = path.join(__dirname, '..', 'assessment-types');
const TIMEOUT_MS = 10000;
const CONCURRENT_LIMIT = 5;
const RETRY_COUNT = 2;

// Parse CLI args
const args = process.argv.slice(2);
const flags = {
  fix: args.includes('--fix'),
  json: args.includes('--json'),
  schema: args.includes('--schema') ? args[args.indexOf('--schema') + 1] : null,
  verbose: args.includes('--verbose') || args.includes('-v'),
};

/**
 * Extract all URLs from a schema object, with their location path
 */
function extractUrls(obj, currentPath = '') {
  const urls = [];

  if (typeof obj === 'string' && /^https?:\/\//.test(obj)) {
    urls.push({ url: obj, path: currentPath });
  } else if (Array.isArray(obj)) {
    obj.forEach((item, i) => {
      urls.push(...extractUrls(item, `${currentPath}[${i}]`));
    });
  } else if (obj && typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      urls.push(...extractUrls(value, currentPath ? `${currentPath}.${key}` : key));
    }
  }

  return urls;
}

/**
 * Check a single URL, returning status info
 */
function checkUrl(url) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const protocol = url.startsWith('https') ? https : http;

    const makeRequest = (attemptUrl, redirectCount = 0) => {
      if (redirectCount > 5) {
        resolve({ url, status: 'error', code: 0, message: 'Too many redirects', ms: Date.now() - startTime });
        return;
      }

      try {
        const req = protocol.get(attemptUrl, { timeout: TIMEOUT_MS, headers: { 'User-Agent': 'NextRung-URL-Audit/1.0' } }, (res) => {
          // Consume response body to free up socket
          res.resume();

          const ms = Date.now() - startTime;

          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            const redirectUrl = res.headers.location.startsWith('http')
              ? res.headers.location
              : new URL(res.headers.location, attemptUrl).href;
            resolve({ url, status: 'redirect', code: res.statusCode, redirectUrl, ms });
          } else if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ url, status: 'ok', code: res.statusCode, ms });
          } else {
            resolve({ url, status: 'error', code: res.statusCode, message: `HTTP ${res.statusCode}`, ms });
          }
        });

        req.on('timeout', () => {
          req.destroy();
          resolve({ url, status: 'timeout', code: 0, message: `Timeout after ${TIMEOUT_MS}ms`, ms: Date.now() - startTime });
        });

        req.on('error', (err) => {
          resolve({ url, status: 'error', code: 0, message: err.message, ms: Date.now() - startTime });
        });
      } catch (err) {
        resolve({ url, status: 'error', code: 0, message: err.message, ms: Date.now() - startTime });
      }
    };

    makeRequest(url);
  });
}

/**
 * Run URL checks with concurrency limit
 */
async function checkUrlsWithLimit(urlEntries, limit) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < urlEntries.length) {
      const entry = urlEntries[index++];
      if (!flags.json) {
        process.stdout.write(`  Checking (${index}/${urlEntries.length}): ${entry.url.substring(0, 60)}...\r`);
      }

      let result = await checkUrl(entry.url);
      
      // Retry on timeout/error
      if (result.status !== 'ok' && result.status !== 'redirect') {
        for (let retry = 0; retry < RETRY_COUNT; retry++) {
          result = await checkUrl(entry.url);
          if (result.status === 'ok' || result.status === 'redirect') break;
        }
      }

      results.push({ ...result, schemaPath: entry.path, assessmentType: entry.assessmentType });
    }
  }

  const workers = Array.from({ length: Math.min(limit, urlEntries.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * Main audit function
 */
async function audit() {
  const startTime = Date.now();
  
  // Find all schema files
  const assessmentDirs = fs.readdirSync(ASSESSMENT_TYPES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .filter(d => !flags.schema || d.name === flags.schema)
    .map(d => d.name);

  if (flags.schema && assessmentDirs.length === 0) {
    console.error(`❌ Assessment type '${flags.schema}' not found.`);
    console.error(`Available: ${fs.readdirSync(ASSESSMENT_TYPES_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).join(', ')}`);
    process.exit(1);
  }

  if (!flags.json) {
    console.log('🔍 NextRung Assessment Schema URL Audit');
    console.log('='.repeat(50));
    console.log(`Scanning ${assessmentDirs.length} assessment type(s)...\n`);
  }

  // Collect all URLs
  const allUrlEntries = [];
  const schemaStats = {};

  for (const dir of assessmentDirs) {
    const schemaPath = path.join(ASSESSMENT_TYPES_DIR, dir, 'schemas', 'schema.json');
    if (!fs.existsSync(schemaPath)) {
      if (!flags.json) console.log(`⚠️  ${dir}: No schema.json found`);
      continue;
    }

    try {
      const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
      const urls = extractUrls(schema);
      const uniqueUrls = [...new Map(urls.map(u => [u.url, u])).values()];

      schemaStats[dir] = {
        totalUrls: urls.length,
        uniqueUrls: uniqueUrls.length,
        scoringType: schema.scoring?.type || 'unknown',
        version: schema.version || 'unknown',
      };

      uniqueUrls.forEach(entry => {
        allUrlEntries.push({ ...entry, assessmentType: dir });
      });

      if (!flags.json) {
        console.log(`📋 ${dir}: ${uniqueUrls.length} unique URLs (${urls.length} total, ${schema.scoring?.type} scoring)`);
      }
    } catch (err) {
      if (!flags.json) console.log(`❌ ${dir}: Error parsing schema.json: ${err.message}`);
    }
  }

  // Deduplicate across all schemas
  const uniqueGlobalUrls = [...new Map(allUrlEntries.map(u => [u.url, u])).values()];

  if (!flags.json) {
    console.log(`\n🌐 Checking ${uniqueGlobalUrls.length} unique URLs across all schemas...\n`);
  }

  // Check all URLs
  const results = await checkUrlsWithLimit(uniqueGlobalUrls, CONCURRENT_LIMIT);

  // Categorize results
  const ok = results.filter(r => r.status === 'ok');
  const redirects = results.filter(r => r.status === 'redirect');
  const errors = results.filter(r => r.status === 'error');
  const timeouts = results.filter(r => r.status === 'timeout');

  if (flags.json) {
    // JSON output
    console.log(JSON.stringify({
      summary: {
        totalUrls: uniqueGlobalUrls.length,
        ok: ok.length,
        redirects: redirects.length,
        errors: errors.length,
        timeouts: timeouts.length,
        durationMs: Date.now() - startTime,
      },
      schemaStats,
      results: results.sort((a, b) => a.status.localeCompare(b.status)),
    }, null, 2));
    return;
  }

  // Print report
  console.log('\n' + '='.repeat(50));
  console.log('📊 AUDIT REPORT');
  console.log('='.repeat(50));

  console.log(`\n✅ OK:        ${ok.length}`);
  console.log(`↪️  Redirects: ${redirects.length}`);
  console.log(`❌ Errors:    ${errors.length}`);
  console.log(`⏱️  Timeouts:  ${timeouts.length}`);
  console.log(`📊 Total:     ${uniqueGlobalUrls.length}`);

  if (errors.length > 0) {
    console.log('\n' + '-'.repeat(50));
    console.log('❌ BROKEN URLS:');
    console.log('-'.repeat(50));
    errors.forEach(r => {
      console.log(`\n  Assessment: ${r.assessmentType}`);
      console.log(`  URL:        ${r.url}`);
      console.log(`  Error:      ${r.message} (HTTP ${r.code})`);
      console.log(`  Location:   ${r.schemaPath}`);
    });
  }

  if (timeouts.length > 0) {
    console.log('\n' + '-'.repeat(50));
    console.log('⏱️  TIMED OUT URLS:');
    console.log('-'.repeat(50));
    timeouts.forEach(r => {
      console.log(`  ${r.assessmentType}: ${r.url}`);
    });
  }

  if (redirects.length > 0 && flags.fix) {
    console.log('\n' + '-'.repeat(50));
    console.log('↪️  REDIRECT SUGGESTIONS (update to final URLs):');
    console.log('-'.repeat(50));
    redirects.forEach(r => {
      console.log(`\n  Assessment: ${r.assessmentType}`);
      console.log(`  Current:    ${r.url}`);
      console.log(`  Redirect:   ${r.redirectUrl}`);
    });
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n⏱️  Completed in ${elapsed}s`);

  if (errors.length > 0 || timeouts.length > 0) {
    console.log('\n💡 Next steps:');
    console.log('  1. Fix broken URLs in the schema.json files');
    console.log('  2. Run with --fix flag to see redirect suggestions');
    console.log('  3. See RUBRIC_REVIEW_BRIEF.md for content review guidelines');
    process.exit(1);
  } else {
    console.log('\n🎉 All URLs are valid!');
  }
}

audit().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
