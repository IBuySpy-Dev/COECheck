#!/usr/bin/env node
// Simple endpoint probe for deployed COECheck app
// Usage: node scripts/probe-endpoints.js https://your-app.azurewebsites.net

const base = process.argv[2] || process.env.TARGET_URL || 'http://localhost:3001';
const paths = ['/', '/health', '/api/environment', '/api/assessment-types/available'];

async function probe(url) {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    const ct = res.headers.get('content-type') || '';
    let preview = '';
    try {
      if (ct.includes('application/json')) {
        const json = await res.json();
        preview = JSON.stringify(json).slice(0, 300);
      } else {
        const text = await res.text();
        preview = text.slice(0, 300);
      }
    } catch (_) {}
    console.log(`${res.status}\t${url}`);
    if (preview) console.log(preview.replace(/\n/g, ' ').slice(0, 300));
  } catch (err) {
    console.log(`ERR\t${url}`);
    console.log(err.message);
  }
}

(async () => {
  console.log(`Probing base: ${base}`);
  for (const p of paths) {
    const u = new URL(p, base).toString();
    await probe(u);
  }
})();
