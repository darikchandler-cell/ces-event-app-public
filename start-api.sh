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
    echo "   Run: cd api && vercel env pull .env.local"
    exit 1
fi

# Start vercel dev
echo "📡 Starting Vercel dev server..."
echo "   API will be available at: http://localhost:3000/api"
echo "   Press Ctrl+C to stop"
echo ""

vercel dev --listen 3000 --yes

