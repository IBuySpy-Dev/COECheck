# Milepost Dev Container
FROM mcr.microsoft.com/devcontainers/javascript-node:20

# Install common dev tools and Chromium dependencies for Playwright E2E tests
RUN apt-get update && apt-get install -y \
    git \
    curl \
    wget \
    jq \
    chromium \
    libnss3 \
    libatk-bridge2.0-0 \
    libdrm2 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpangocairo-1.0-0 \
    libgtk-3-0 \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Tell Playwright to use the system-installed Chromium
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium

# Set the working directory
WORKDIR /workspace

# Install server dependencies (app/)
COPY app/package*.json ./app/
RUN cd app && npm install

# Install React client dependencies (app/client/)
COPY app/client/package*.json ./app/client/
RUN cd app/client && npm install

# Copy the rest of the application
COPY . .
