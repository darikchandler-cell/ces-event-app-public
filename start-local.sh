#!/bin/bash
# Start local development servers

echo "🚀 Starting CES Event Navigator locally..."
echo ""

# Check if we're in the right directory
if [ ! -d "api" ] || [ ! -d "mobile" ]; then
    echo "❌ Error: Must run from project root"
    exit 1
fi

# Start API in background
echo "📡 Starting API server..."
cd api
vercel dev --listen 3000 > ../logs/api.log 2>&1 &
API_PID=$!
echo "  ✅ API server starting (PID: $API_PID)"
echo "  📝 Logs: logs/api.log"
cd ..

# Wait a moment for API to start
sleep 3

# Start mobile app
echo ""
echo "📱 Starting mobile app..."
echo "  Press Ctrl+C to stop both servers"
echo ""
cd mobile
npm start

# Cleanup on exit
trap "kill $API_PID 2>/dev/null" EXIT
