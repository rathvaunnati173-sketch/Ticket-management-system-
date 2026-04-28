# Deployment Guide - Ticket Management System

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Local Development Setup](#local-development-setup)
4. [Production Deployment](#production-deployment)
5. [Security Checklist](#security-checklist)
6. [Performance Optimization](#performance-optimization)
7. [Monitoring & Logging](#monitoring--logging)

---

## Prerequisites

### Required Software
- Node.js (v18 or higher)
- MongoDB (v6.0 or higher)
- Git
- PM2 (for production process management)
- Nginx (for production reverse proxy)

### Cloud Services (Optional but Recommended)
- MongoDB Atlas (managed MongoDB)
- AWS S3 or Cloudinary (for file storage in production)
- Redis (for session management and caching)

---

## Environment Configuration

### Backend Environment Variables (.env)

```bash
# Server Configuration
NODE_ENV=production
PORT=5000

# Database
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/ticket_management?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-min-32-characters
JWT_EXPIRES_IN=7d

# Frontend URL (for CORS)
FRONTEND_URL=https://yourdomain.com

# File Upload Configuration
MAX_FILE_SIZE=10485760  # 10MB in bytes
UPLOAD_DIR=uploads/proofs

# Optional: AWS S3 Configuration (for production file storage)
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=your-bucket-name
AWS_S3_REGION=us-east-1

# Optional: Redis Configuration (for rate limiting & sessions)
REDIS_URL=redis://localhost:6379

# Optional: Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Optional: Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log
```

### Frontend Environment Variables (.env)

```bash
# API Base URL
VITE_API_URL=https://api.yourdomain.com/api/v1

# App Configuration
VITE_APP_NAME="Ticket Management System"
VITE_APP_VERSION=1.0.0

# Optional: Analytics
VITE_GOOGLE_ANALYTICS_ID=your-ga-id
```

---

## Local Development Setup

### 1. Clone and Install Dependencies

```bash
# Clone repository
git clone <repository-url>
cd ticket_management_system

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Setup MongoDB Locally

```bash
# Start MongoDB service (Windows)
net start MongoDB

# Or using MongoDB Compass / mongosh
mongosh

# Create database
use ticket_management

# Create indexes (optional but recommended)
db.tickets.createIndex({ user: 1, createdAt: -1 })
db.tickets.createIndex({ assignedTo: 1, status: 1 })
db.users.createIndex({ email: 1 })
db.notifications.createIndex({ user: 1, isRead: 1 })
```

### 3. Configure Environment

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your local settings

# Frontend
cd ../frontend
cp .env.example .env
# Edit .env with your local settings
```

### 4. Run Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

---

## Production Deployment

### Option 1: VPS Deployment (DigitalOcean, AWS EC2, Linode)

#### Step 1: Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y

# Install MongoDB (or use MongoDB Atlas)
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt update
sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

#### Step 2: Application Deployment

```bash
# Create app directory
sudo mkdir -p /var/www/ticket-management
cd /var/www/ticket-management

# Clone repository
sudo git clone <repository-url> .

# Setup backend
cd backend
sudo npm install --production
sudo cp .env.production .env

# Setup frontend
cd ../frontend
sudo npm install
sudo npm run build

# Copy build to nginx directory
sudo cp -r dist /var/www/html/
```

#### Step 3: PM2 Configuration (ecosystem.config.js)

```javascript
module.exports = {
  apps: [
    {
      name: 'ticket-management-api',
      cwd: '/var/www/ticket-management/backend',
      script: 'server.js',
      instances: 'max',  // Use all CPU cores
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 5000
      },
      error_file: '/var/log/pm2/ticket-management-error.log',
      out_file: '/var/log/pm2/ticket-management-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '500M',
      restart_delay: 3000,
      max_restarts: 5,
      min_uptime: '10s'
    }
  ]
};
```

```bash
# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd
```

#### Step 4: Nginx Configuration

```nginx
# /etc/nginx/sites-available/ticket-management

# Frontend
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Certificates (from Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Frontend - Static files
    location / {
        root /var/www/html/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # File uploads
    location /uploads/ {
        alias /var/www/ticket-management/uploads/;
        try_files $uri =404;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/ticket-management /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### Step 5: SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal test
sudo certbot renew --dry-run
```

---

### Option 2: Docker Deployment

#### Dockerfile (Backend)

```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy app
COPY . .

# Create uploads directory
RUN mkdir -p uploads/proofs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start app
CMD ["node", "server.js"]
```

#### Dockerfile (Frontend)

```dockerfile
# frontend/Dockerfile
FROM node:18-alpine as builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

#### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: ticket-management-db
    restart: always
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: your-password
    volumes:
      - mongodb_data:/data/db
    ports:
      - "27017:27017"
    networks:
      - ticket-network

  backend:
    build: ./backend
    container_name: ticket-management-api
    restart: always
    environment:
      NODE_ENV: production
      PORT: 5000
      MONGO_URI: mongodb://admin:your-password@mongodb:27017/ticket_management?authSource=admin
      JWT_SECRET: your-super-secret-key
    volumes:
      - ./uploads:/app/uploads
    ports:
      - "5000:5000"
    depends_on:
      - mongodb
    networks:
      - ticket-network

  frontend:
    build: ./frontend
    container_name: ticket-management-web
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend
    networks:
      - ticket-network

volumes:
  mongodb_data:

networks:
  ticket-network:
    driver: bridge
```

```bash
# Deploy with Docker Compose
docker-compose up -d --build

# View logs
docker-compose logs -f

# Scale backend
docker-compose up -d --scale backend=3
```

---

### Option 3: Serverless Deployment (Vercel + MongoDB Atlas)

#### Vercel Configuration (vercel.json)

```json
{
  "version": 2,
  "builds": [
    {
      "src": "backend/server.js",
      "use": "@vercel/node"
    },
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "backend/server.js"
    },
    {
      "src": "/(.*)",
      "dest": "frontend/dist/$1"
    }
  ],
  "env": {
    "NODE_ENV": "production",
    "MONGO_URI": "@mongo-uri",
    "JWT_SECRET": "@jwt-secret"
  }
}
```

---

## Security Checklist

### Backend Security

- [ ] Use strong JWT secret (min 32 characters)
- [ ] Enable HTTPS in production
- [ ] Set secure cookie flags (httpOnly, secure, sameSite)
- [ ] Implement rate limiting
- [ ] Use Helmet for security headers
- [ ] Sanitize MongoDB queries (express-mongo-sanitize)
- [ ] Validate all user inputs
- [ ] Implement CORS properly
- [ ] Use environment variables for secrets
- [ ] Regular dependency updates

### Frontend Security

- [ ] Sanitize user inputs before display
- [ ] Implement CSRF protection
- [ ] Use HTTPS for API calls
- [ ] Store tokens securely (httpOnly cookies preferred)
- [ ] Implement proper logout

### Database Security

- [ ] Use MongoDB authentication
- [ ] Restrict network access (IP whitelist)
- [ ] Enable encryption at rest
- [ ] Regular backups
- [ ] Use least privilege principle

---

## Performance Optimization

### Backend Optimizations

1. **Database Indexing**
   ```javascript
   // Already implemented in models
   ticketSchema.index({ user: 1, createdAt: -1 });
   ticketSchema.index({ assignedTo: 1, status: 1 });
   ```

2. **Response Compression**
   ```bash
   npm install compression
   ```
   ```javascript
   import compression from 'compression';
   app.use(compression());
   ```

3. **Caching with Redis**
   ```bash
   npm install redis
   ```

4. **Query Optimization**
   - Use `.select()` to limit fields
   - Use `.lean()` for read-only queries
   - Implement pagination

### Frontend Optimizations

1. **Code Splitting**
   ```javascript
   // Lazy load routes
   const EngineerDashboard = lazy(() => import('./pages/Engineer/EngineerDashboard'));
   ```

2. **Image Optimization**
   - Use WebP format
   - Implement lazy loading
   - Use appropriate sizes

3. **State Management**
   - Use selectors to prevent unnecessary re-renders
   - Implement virtualization for long lists

---

## Monitoring & Logging

### Application Logging

```bash
# Install winston
npm install winston
```

```javascript
// utils/logger.js
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

export default logger;
```

### Health Check Endpoint

```javascript
// Already implemented in server.js
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});
```

### Monitoring Tools

- **PM2**: Process monitoring
- **MongoDB Atlas**: Database monitoring
- **New Relic / Datadog**: APM (optional)
- **UptimeRobot**: External uptime monitoring

---

## Backup Strategy

### MongoDB Backup

```bash
# Daily backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGO_URI" --out=/backups/$DATE
tar -czf /backups/$DATE.tar.gz /backups/$DATE
rm -rf /backups/$DATE

# Keep only last 7 days
find /backups -name "*.tar.gz" -mtime +7 -delete
```

### File Backup

```bash
# Backup uploads directory
rsync -avz /var/www/ticket-management/uploads/ backup-server:/backups/uploads/
```

---

## Troubleshooting

### Common Issues

1. **CORS Errors**
   - Check FRONTEND_URL in backend .env
   - Verify CORS middleware configuration

2. **File Upload Failures**
   - Check upload directory permissions
   - Verify MAX_FILE_SIZE setting
   - Check Nginx client_max_body_size

3. **Database Connection Issues**
   - Verify MONGO_URI
   - Check network connectivity
   - Verify MongoDB is running

4. **JWT Errors**
   - Verify JWT_SECRET is set
   - Check token expiration
   - Verify cookie settings

### Debug Commands

```bash
# Check PM2 logs
pm2 logs ticket-management-api

# Check Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log

# Test API health
curl https://yourdomain.com/health

# Check disk space
df -h

# Check memory usage
free -m
```

---

## Maintenance Tasks

### Daily
- Check error logs
- Monitor disk space
- Verify backups

### Weekly
- Update dependencies
- Review security alerts
- Analyze performance metrics

### Monthly
- Database optimization
- Log rotation
- SSL certificate renewal check
