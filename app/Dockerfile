# NextRung Application Dockerfile
# Multi-stage build for production optimization

# Stage 1: Build React frontend
FROM node:22-alpine AS react-build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: Build legacy AngularJS assets (gulp)
FROM node:22-alpine AS server-build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY gulpfile.js ./
COPY public/ ./public/
RUN npx gulp

# Stage 3: Production stage
FROM node:22-alpine AS production

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextrung -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev && npm cache clean --force

# Copy application files
COPY . .

# Copy React build output from stage 1
COPY --from=react-build /app/client/dist ./client/dist

# Copy gulp-built assets from stage 2
COPY --from=server-build /app/public/lib ./public/lib

# Remove unnecessary files from the production image
RUN rm -rf client/src/ client/tests/ client/public/ \
    client/package*.json client/tsconfig* client/vite.config* \
    client/eslint* client/index.html client/*.tsbuildinfo \
    tests/ *.md .env.example jest.config.js gulpfile.js \
    deploy.cmd diagnostic.js docker-*.ps1 docker-compose.yml \
    playwright*.js playwright*.config.* run-e2e-manual.ps1 \
    start-server.bat start-server.ps1 zip-exclude.txt \
    .ci-trigger .deployment web.config nginx.conf coverage/

# Create necessary directories and set permissions
RUN mkdir -p /app/logs && \
    chown -R nextrung:nodejs /app

# Switch to non-root user
USER nextrung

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
