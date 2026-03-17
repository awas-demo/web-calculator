# Multi-stage Docker build for Web Calculator
# Stage 1: Build React frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app/client
COPY client/package*.json ./

# Install dependencies - handle package-lock sync issues
RUN npm install

COPY client/ ./
RUN npm run build

# Stage 2: Build backend and final image
FROM node:18-alpine AS production

# Install nginx for serving frontend
RUN apk add --no-cache nginx curl

# Set up nginx configuration
RUN cat > /etc/nginx/nginx.conf << 'EOF'
events { worker_connections 1024; }
http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    upstream backend {
        server 127.0.0.1:5000;
    }
    
    server {
        listen 80;
        root /usr/share/nginx/html;
        index index.html;
        
        # Health check endpoint
        location /health {
            return 200 'healthy';
            add_header Content-Type text/plain;
        }
        
        # API routes - proxy to backend
        location /api/ {
            proxy_pass http://backend;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }
        
        # Frontend routes - serve React app
        location / {
            try_files $uri $uri/ /index.html;
            add_header Cache-Control "public, max-age=300";
        }
        
        # Static assets with longer cache
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, max-age=31536000, immutable";
        }
    }
}
EOF

# Set up backend
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --only=production

COPY server/ ./

# Copy built frontend to nginx directory
COPY --from=frontend-builder /app/client/build /usr/share/nginx/html

# Create nginx directories and set permissions
RUN mkdir -p /var/log/nginx /var/cache/nginx /run/nginx && \
    chown -R nginx:nginx /var/log/nginx /var/cache/nginx /run/nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

# Expose port 80 for the combined service
EXPOSE 80

# Create startup script
RUN cat > /app/start.sh << 'EOF'
#!/bin/sh
set -e

echo "Starting Web Calculator..."

# Start nginx in background
nginx -g "daemon off;" &
NGINX_PID=$!

# Start backend server
cd /app/server
PORT=5000 node index.js &
BACKEND_PID=$!

echo "Services started - Frontend (nginx) and Backend (node) running"

# Function to handle shutdown
shutdown() {
    echo "Shutting down services..."
    kill $NGINX_PID $BACKEND_PID 2>/dev/null || true
    wait $NGINX_PID $BACKEND_PID 2>/dev/null || true
    exit 0
}

# Set up signal handlers
trap shutdown TERM INT

# Wait for any process to exit
wait $NGINX_PID $BACKEND_PID
EOF

RUN chmod +x /app/start.sh

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:80/health || exit 1

CMD ["/app/start.sh"]