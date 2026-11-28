# =============================================================================
# CineMatch - Unified Multi-Stage Production Dockerfile
# =============================================================================

# --- Stage 1: Build React Frontend ---
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# --- Stage 2: Python Backend with Frontend Static Assets ---
FROM python:3.11-slim AS runtime

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY backend/requirements.txt requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY backend/ backend/
COPY database/ database/
COPY dataset/ dataset/
COPY ml/ ml/

# Copy built frontend assets from Stage 1 into frontend/dist
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Expose port (Render automatically sets $PORT)
ENV PORT=5000
ENV FLASK_DEBUG=0
ENV PYTHONUNBUFFERED=1

EXPOSE 5000

# Start Gunicorn WSGI server
CMD ["sh", "-c", "gunicorn --chdir backend run:app --bind 0.0.0.0:${PORT:-5000} --workers 2 --threads 4 --timeout 120"]
