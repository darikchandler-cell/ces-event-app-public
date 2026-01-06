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

# Ensure favicon and logo files are copied (they should be in dist, but verify)
echo "📋 Verifying favicon files..."
if [ -d "figma-export/dist" ]; then
  # Copy all favicon files explicitly
  cp -f figma-export/dist/favicon*.png public/ 2>/dev/null || true
  cp -f figma-export/dist/favicon*.ico public/ 2>/dev/null || true
  cp -f figma-export/dist/favicon*.svg public/ 2>/dev/null || true
  cp -f figma-export/dist/logo.png public/ 2>/dev/null || true
  cp -f figma-export/dist/manifest.json public/ 2>/dev/null || true
fi

# Also try from public directory if dist doesn't have them
if [ -d "figma-export/public" ]; then
  cp -f figma-export/public/favicon*.png public/ 2>/dev/null || true
  cp -f figma-export/public/favicon*.ico public/ 2>/dev/null || true
  cp -f figma-export/public/favicon*.svg public/ 2>/dev/null || true
  cp -f figma-export/public/logo.png public/ 2>/dev/null || true
  cp -f figma-export/public/manifest.json public/ 2>/dev/null || true
fi

# Verify favicon files exist
echo "✅ Favicon files in public/:"
ls -la public/favicon* public/logo.png public/manifest.json 2>/dev/null || echo "⚠️  Some favicon files may be missing"

echo "✅ Build complete!"

