# COECheck Application Dockerfile
# Multi-stage build for production optimization

# Stage 1: Build stage
FROM node:20-alpine AS build

# Set working directory
WORKDIR /app

# Copy package files first for better layer caching
COPY package*.json ./

# Install dependencies (including dev dependencies for build)
RUN npm ci --only=production && npm cache clean --force

# Stage 2: Production stage
FROM node:20-alpine AS production

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S coecheck -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy application files from build stage
COPY --from=build /app/node_modules ./node_modules
COPY . .

# Create necessary directories and set permissions
RUN mkdir -p /app/logs && \
    chown -R coecheck:nodejs /app

# Remove unnecessary files for production
RUN rm -rf tests/ \
    *.md \
    .env.example \
    jest.config.js \
    gulpfile.js \
    deploy.cmd \
    diagnostic.js

# Switch to non-root user
USER coecheck

# Expose the port (configurable via environment)
EXPOSE 3001

# Health check to ensure the app is running
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:${PORT:-3001}/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) }).on('error', () => { process.exit(1) })"

# Set environment variables with defaults
ENV NODE_ENV=production \
    PORT=3001 \
    NPM_CONFIG_LOGLEVEL=warn

# Start the application
CMD ["npm", "start"]
