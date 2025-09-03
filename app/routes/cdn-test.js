const express = require('express');
const https = require('https');
const router = express.Router();

// CDN endpoints to test
const cdnUrls = [
  'https://code.jquery.com/jquery-3.7.1.min.js',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js', 
  'https://cdn.jsdelivr.net/npm/dayjs@1.11.10/dayjs.min.js',
  'https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js',
  'https://ajax.googleapis.com/ajax/libs/angularjs/1.8.3/angular.min.js',
  'https://alcdn.msauth.net/browser/2.38.2/js/msal-browser.min.js'
];

router.get('/test', async (req, res) => {
  const results = [];
  
  for (const url of cdnUrls) {
    try {
      const result = await testCdnEndpoint(url);
      results.push({
        url: url,
        status: result.status,
        accessible: result.accessible,
        error: result.error,
        responseTime: result.responseTime
      });
    } catch (error) {
      results.push({
        url: url,
        status: 'ERROR',
        accessible: false,
        error: error.message,
        responseTime: null
      });
    }
  }
  
  res.json({
    timestamp: new Date().toISOString(),
    azureEnvironment: process.env.WEBSITE_SITE_NAME || 'local',
    results: results
  });
});

function testCdnEndpoint(url) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    
    const request = https.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'COECheck-CDN-Tester/1.0'
      }
    }, (response) => {
      const responseTime = Date.now() - startTime;
      resolve({
        status: response.statusCode,
        accessible: response.statusCode >= 200 && response.statusCode < 400,
        responseTime: responseTime,
        error: null
      });
      response.destroy(); // Don't download the full content
    });
    
    request.on('error', (error) => {
      const responseTime = Date.now() - startTime;
      resolve({
        status: 'ERROR',
        accessible: false,
        responseTime: responseTime,
        error: error.message
      });
    });
    
    request.on('timeout', () => {
      request.destroy();
      const responseTime = Date.now() - startTime;
      resolve({
        status: 'TIMEOUT',
        accessible: false,
        responseTime: responseTime,
        error: 'Request timeout after 10 seconds'
      });
    });
  });
}

module.exports = router;
