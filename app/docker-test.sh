#!/bin/bash

# Docker Test Script
echo "🧪 Testing COECheck Docker setup..."

# Test 1: Dockerfile syntax
echo "1. Testing Dockerfile syntax..."
docker build --dry-run -f Dockerfile . > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Dockerfile syntax is valid"
else
    echo "❌ Dockerfile syntax error"
fi

# Test 2: Check if all required files exist
echo "2. Checking required files..."
REQUIRED_FILES=("package.json" "server.js" ".dockerignore" "docker-compose.yml")
for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file exists"
    else
        echo "❌ $file missing"
    fi
done

# Test 3: Check Node.js version compatibility
echo "3. Checking Node.js compatibility..."
NODE_VERSION=$(node -p "process.version" 2>/dev/null || echo "Not found")
echo "📋 Local Node.js version: $NODE_VERSION"
echo "📋 Dockerfile uses: node:18-alpine"

# Test 4: Validate docker-compose
echo "4. Testing docker-compose configuration..."
docker-compose config > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ docker-compose.yml is valid"
else
    echo "❌ docker-compose.yml has errors"
fi

echo "🎯 Docker setup validation complete!"
