# COECheck Docker Setup

This document provides instructions for running COECheck using Docker containers.

## Quick Start

### Prerequisites

- Docker Desktop installed and running
- Docker Compose (included with Docker Desktop)

### 1. Build the Application

**Windows (PowerShell):**
```powershell
.\docker-build.ps1
```

**Linux/MacOS:**
```bash
chmod +x docker-build.sh
./docker-build.sh
```

**Manual Build:**
```bash
docker build -t coecheck:latest .
```

### 2. Configure Environment

Copy the environment template:
```bash
cp .env.docker .env
```

Edit `.env` file with your Azure configuration:
```bash
# Required: Azure Cosmos DB
COSMOS_DB_ENDPOINT=https://your-cosmos-account.documents.azure.com:443/

# Required: Azure Active Directory
AAD_CLIENT_ID=your-aad-client-id
AAD_CLIENT_SECRET=your-aad-client-secret
AAD_TENANT_ID=your-aad-tenant-id

# Optional: Application Insights
APPINSIGHTS_INSTRUMENTATIONKEY=your-appinsights-key
```

### 3. Run the Application

**Windows (PowerShell):**
```powershell
.\docker-run.ps1
```

**Linux/MacOS:**
```bash
chmod +x docker-run.sh
./docker-run.sh
```

**Manual Run:**
```bash
docker-compose up -d
```

The application will be available at:
- **App**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Docker Commands

### Basic Operations

```bash
# Start the application
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down

# Restart the application
docker-compose restart

# View running containers
docker-compose ps
```

### Development Mode

Run with development settings:
```bash
NODE_ENV=development docker-compose up
```

### Build Commands

```bash
# Build image
docker build -t coecheck:latest .

# Build with specific tag
docker build -t coecheck:v1.0.0 .

# Build with build arguments
docker build --build-arg NODE_ENV=production -t coecheck:latest .
```

### Container Management

```bash
# Run container directly
docker run -d \
  --name coecheck-app \
  -p 3001:3001 \
  --env-file .env \
  coecheck:latest

# Access container shell
docker exec -it coecheck-app sh

# View container logs
docker logs coecheck-app

# Stop and remove container
docker stop coecheck-app && docker rm coecheck-app
```

## Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NODE_ENV` | Environment (development/production) | No |
| `PORT` | Application port | No (default: 3001) |
| `COSMOS_DB_ENDPOINT` | Azure Cosmos DB endpoint | Yes |
| `COSMOS_DB_KEY` | Azure Cosmos DB key | No (MI preferred). Optional for explicit local dev fallback |
| `AAD_CLIENT_ID` | Azure AD client ID | Yes |
| `AAD_CLIENT_SECRET` | Azure AD client secret | Yes |
| `AAD_TENANT_ID` | Azure AD tenant ID | Yes |
| `APPINSIGHTS_INSTRUMENTATIONKEY` | Application Insights key | No |

### Docker Compose Profiles

Run with different profiles:

```bash
# Run with nginx reverse proxy
docker-compose --profile with-proxy up -d

# Run only the main application
docker-compose up -d
```

### Volume Mounts

The application mounts the following volumes:
- `./logs:/app/logs` - Application logs
- Optional SSL certificates for HTTPS

### Health Checks

The container includes health checks:
- **Endpoint**: `/health`
- **Interval**: 30 seconds
- **Timeout**: 10 seconds
- **Retries**: 3

Check health status:
```bash
docker-compose ps
curl http://localhost:3001/health
```

## Production Deployment

### Using Docker Compose

1. Set production environment:
   ```bash
   echo "NODE_ENV=production" >> .env
   ```

2. Configure production secrets:
   ```bash
   # Use secure methods to set sensitive values
   # Optional: for explicit local development only (not for prod)
   # echo "COSMOS_DB_KEY=your-local-dev-key" >> .env
   ```

3. Run with restart policy:
   ```bash
   docker-compose up -d
   ```

### Using Docker Swarm

```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.yml coecheck

# Scale services
docker service scale coecheck_coecheck=3
```

### Using Kubernetes

Create Kubernetes deployment:
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: coecheck
spec:
  replicas: 2
  selector:
    matchLabels:
      app: coecheck
  template:
    metadata:
      labels:
        app: coecheck
    spec:
      containers:
      - name: coecheck
        image: coecheck:latest
        ports:
        - containerPort: 3001
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3001"
        envFrom:
        - secretRef:
            name: coecheck-secrets
```

## Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   # Change port in .env file
   echo "PORT=3002" >> .env
   ```

2. **Permission denied:**
   ```bash
   # Fix script permissions
   chmod +x docker-build.sh docker-run.sh
   ```

3. **Build fails:**
   ```bash
   # Clear Docker cache
   docker system prune -f
   docker build --no-cache -t coecheck:latest .
   ```

4. **Application won't start:**
   ```bash
   # Check logs
   docker-compose logs coecheck
   
   # Check health
   curl http://localhost:3001/health
   ```

### Debug Mode

Run in debug mode:
```bash
# Enable debug logging
echo "LOG_LEVEL=debug" >> .env

# Run with attached console
docker-compose up

# Access container shell for debugging
docker exec -it coecheck-app sh
```

### Performance Monitoring

Monitor container resources:
```bash
# View container stats
docker stats

# View detailed container info
docker inspect coecheck-app

# View health check logs
docker inspect --format='{{json .State.Health}}' coecheck-app
```

## Security Considerations

1. **Use secrets management:**
   - Store sensitive data in Docker secrets
   - Use Azure Key Vault for production

2. **Network security:**
   - Use custom networks
   - Limit exposed ports
   - Configure firewall rules

3. **Image security:**
   - Scan images for vulnerabilities
   - Use non-root user (configured in Dockerfile)
   - Keep base images updated

4. **Environment security:**
   - Never commit .env files
   - Use encrypted environment files
   - Rotate keys regularly
