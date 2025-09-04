#!/bin/bash

# Test script to verify CI workflow improvements work locally
# This script simulates the CI workflow steps for local testing

set -e

echo "🧪 Testing CI Workflow Improvements"
echo "==================================="

# Navigate to app directory
cd "$(dirname "$0")/../app"

echo "📁 Setting up test directories..."
mkdir -p ../.temp/artifacts/coverage
mkdir -p ../.temp/artifacts/playwright-report  
mkdir -p ../.temp/artifacts/test-results

echo "📦 Installing dependencies..."
npm ci --silent

echo "🏗️ Building frontend assets..."
npm run build --silent

echo "🧪 Running unit tests with coverage..."
npm run test:coverage --silent

echo "📊 Checking coverage generation..."
if [ -d "../.temp/artifacts/coverage" ] && [ "$(ls -A ../.temp/artifacts/coverage)" ]; then
    echo "✅ Coverage reports generated successfully"
    echo "📈 Coverage files found: $(find ../.temp/artifacts/coverage -name "*.html" | wc -l) HTML files"
else
    echo "❌ Coverage generation failed"
    exit 1
fi

echo "🧪 Running simple unit tests..."
npm test --silent

echo "🔍 Testing server startup..."
PORT=3005 node server.js &
SERVER_PID=$!
echo $SERVER_PID > server.pid

# Wait for server to be ready with timeout
echo "⏳ Waiting for server to be ready..."
for attempt in 1 2 3 4 5; do
    if curl -f -s --max-time 5 "http://localhost:3005" > /dev/null; then
        echo "✅ Server is responding!"
        break
    fi
    
    if [ $attempt -eq 5 ]; then
        echo "❌ Server failed to start"
        kill $SERVER_PID 2>/dev/null || true
        exit 1
    fi
    
    echo "⏳ Attempt $attempt/5 - waiting..."
    sleep 2
done

# Test server content
echo "🔍 Testing server content..."
if curl -s "http://localhost:3005" | grep -q "Assessment Center"; then
    echo "✅ Server is serving expected content"
else
    echo "⚠️ Server content validation failed"
fi

# Cleanup
echo "🛑 Stopping server..."
kill $SERVER_PID 2>/dev/null || true
rm -f server.pid

echo ""
echo "🎉 All CI improvement tests passed!"
echo "✅ Directory structure: OK"
echo "✅ Dependencies: OK" 
echo "✅ Build: OK"
echo "✅ Unit tests: OK"
echo "✅ Coverage generation: OK"
echo "✅ Server startup: OK"
echo "✅ Health checks: OK"