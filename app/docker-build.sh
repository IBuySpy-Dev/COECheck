#!/bin/bash

# COECheck Docker Build Script
echo "Building COECheck Docker image..."

# Set build arguments
BUILD_DATE=$(date -u +'%Y-%m-%dT%H:%M:%SZ')
VERSION=$(node -p "require('./package.json').version")

# Build the Docker image
docker build \
  --build-arg BUILD_DATE="$BUILD_DATE" \
  --build-arg VERSION="$VERSION" \
  --tag coecheck:latest \
  --tag coecheck:$VERSION \
  .

if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully!"
    echo "Image tags: coecheck:latest, coecheck:$VERSION"
    
    # Show image details
    docker images coecheck
else
    echo "❌ Docker build failed!"
    exit 1
fi
