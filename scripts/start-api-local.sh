#!/bin/bash
# Start API server locally using Vercel dev
# This script runs vercel dev from the root to properly detect API functions

set -e

cd "$(dirname "$0")/.."

echo "🚀 Starting API server locally..."
echo ""

# Kill any existing process on port 3000
if lsof -ti:3000 > /dev/null 2>&1; then
    echo "⚠️  Port 3000 is in use. Killing existing process..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

# Check if .env.local exists in api directory
if [ ! -f "api/.env.local" ]; then
    echo "❌ Error: api/.env.local not found"
    echo "   Run: cd api && vercel env pull .env.local"
    exit 1
fi

# Start Vercel dev from root (it will detect api/ functions automatically)
echo "📡 Starting Vercel dev server..."
echo "   API will be available at: http://localhost:3000/api"
echo "   Press Ctrl+C to stop"
echo ""

# Run vercel dev from root - it automatically detects api/ directory as functions
vercel dev --listen 3000

