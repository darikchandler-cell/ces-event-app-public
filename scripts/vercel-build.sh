#!/bin/bash
set -e

# Vercel build script
# This script is called by vercel.json buildCommand

echo "🔨 Starting Vercel build..."

# Build API (type check)
echo "📦 Installing API dependencies..."
cd api && npm install && npx tsc --noEmit --skipLibCheck
cd ..

# Build frontend
echo "📦 Installing frontend dependencies..."
cd figma-export && npm install && npm run build
cd ..

# Copy build output to public directory
echo "📁 Copying build output..."
mkdir -p public
cp -r figma-export/dist/* public/

# Copy favicon and logo files (try from public first, then dist)
cp -f figma-export/public/favicon*.png figma-export/public/favicon*.ico figma-export/public/favicon*.svg figma-export/public/logo.png figma-export/public/manifest.json public/ 2>/dev/null || \
cp -f figma-export/dist/favicon*.png figma-export/dist/favicon*.ico figma-export/dist/favicon*.svg figma-export/dist/logo.png figma-export/dist/manifest.json public/ 2>/dev/null || true

echo "✅ Build complete!"

