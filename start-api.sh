#!/bin/bash
# Start API server only

set -e

cd "$(dirname "$0")"

echo "🚀 Starting API Server..."
echo ""

# Kill any existing process on port 3000
if lsof -ti:3000 > /dev/null 2>&1; then
    echo "⚠️  Port 3000 is in use. Killing existing process..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

# Check if .env.local exists
if [ ! -f "api/.env.local" ]; then
    echo "❌ Error: api/.env.local not found"
    echo ""
    echo "   To fix this, run:"
    echo "   cd api && vercel env pull .env.local"
    echo ""
    echo "   Or if you haven't set up Vercel yet:"
    echo "   cd api && vercel login"
    echo "   cd api && vercel link"
    echo "   cd api && vercel env pull .env.local"
    exit 1
fi

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Error: Vercel CLI is not installed"
    echo ""
    echo "   To fix this, run:"
    echo "   npm install -g vercel"
    echo ""
    exit 1
fi

# Temporarily move public directory to prevent it from intercepting API routes
PUBLIC_BACKUP=""
if [ -d "public" ]; then
    echo "📦 Temporarily moving public/ directory to prevent API route interception..."
    PUBLIC_BACKUP="public.localhost-backup-$(date +%s)"
    mv public "$PUBLIC_BACKUP"
    echo "   Moved public/ to $PUBLIC_BACKUP"
    echo ""
fi

# Function to restore public directory on exit
cleanup() {
    if [ -n "$PUBLIC_BACKUP" ] && [ -d "$PUBLIC_BACKUP" ]; then
        echo ""
        echo "📦 Restoring public/ directory..."
        mv "$PUBLIC_BACKUP" public
        echo "   Restored public/ directory"
    fi
}

# Set trap to restore on exit
trap cleanup EXIT INT TERM

# Start vercel dev
echo "📡 Starting Vercel dev server..."
echo "   API will be available at: http://localhost:3000/api"
echo "   CORS is configured for: http://localhost:5173 (Vite dev server)"
echo ""
echo "   Press Ctrl+C to stop"
echo ""
echo "   ⚠️  If you see connection errors in the browser:"
echo "      - Make sure this server is running"
echo "      - Check that port 3000 is not blocked"
echo "      - Verify CORS headers are being sent (check Network tab)"
echo ""

# Start vercel dev and catch errors
# Use --listen to specify port and skip port detection
# Add --yes to skip prompts
# Set VERCEL_DEV_PORT to avoid port detection timeout
export VERCEL_DEV_PORT=3000
if ! vercel dev --listen 3000 --yes; then
    echo ""
    echo "❌ Failed to start API server"
    echo ""
    echo "   Common issues:"
    echo "   - Port 3000 may be in use by another application"
    echo "   - Vercel CLI may need to be updated: npm install -g vercel@latest"
    echo "   - Check api/.env.local exists and has required environment variables"
    echo ""
    # Restore public directory before exiting
    cleanup
    exit 1
fi

