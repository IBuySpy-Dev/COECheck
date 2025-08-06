#!/bin/bash

# COECheck Docker Run Script
echo "Starting COECheck application..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  No .env file found. Copying from .env.docker template..."
    cp .env.docker .env
    echo "📝 Please edit .env file with your configuration before running again."
    exit 1
fi

# Create logs directory if it doesn't exist
mkdir -p ./logs

# Run the application with docker-compose
docker-compose up -d

if [ $? -eq 0 ]; then
    echo "✅ COECheck application started successfully!"
    echo "🌐 Application running at: http://localhost:${PORT:-3001}"
    echo "📊 Health check: http://localhost:${PORT:-3001}/health"
    echo ""
    echo "Commands:"
    echo "  View logs: docker-compose logs -f"
    echo "  Stop app:  docker-compose down"
    echo "  Restart:   docker-compose restart"
else
    echo "❌ Failed to start COECheck application!"
    exit 1
fi
