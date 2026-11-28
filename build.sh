#!/usr/bin/env bash
set -e

echo "=================================================="
echo " CineMatch Unified Build Pipeline"
echo "=================================================="

echo ">>> Step 1: Upgrading pip and installing backend dependencies..."
python -m pip install --upgrade pip
pip install -r backend/requirements.txt

echo ">>> Step 2: Checking frontend build environment..."
if command -v node > /dev/null 2>&1 && command -v npm > /dev/null 2>&1; then
    echo "Node $(node -v) and npm $(npm -v) detected. Building frontend assets..."
    cd frontend
    npm install
    npm run build
    cd ..
elif [ -f "frontend/dist/index.html" ]; then
    echo "Pre-built production frontend detected at frontend/dist/index.html."
    echo "Serving pre-built static bundle directly."
else
    echo "Node.js not found. Downloading portable Node.js 20 to compile frontend..."
    NODE_VERSION="20.18.0"
    curl -fsSL https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz -o node-bin.tar.xz
    tar -xf node-bin.tar.xz
    export PATH="$(pwd)/node-v${NODE_VERSION}-linux-x64/bin:$PATH"
    echo "Portable Node.js activated: $(node -v)"
    cd frontend
    npm install
    npm run build
    cd ..
    rm -rf node-bin.tar.xz node-v${NODE_VERSION}-linux-x64
fi

echo ">>> Step 3: Verifying unified distribution assets..."
if [ ! -f "frontend/dist/index.html" ]; then
    echo "ERROR: frontend/dist/index.html is missing!"
    exit 1
fi

echo ">>> SUCCESS: CineMatch unified single-URL build completed successfully."
