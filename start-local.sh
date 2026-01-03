#!/bin/bash
# Start local development servers

echo "🚀 Starting CES Event Navigator locally..."
echo ""
echo "This will start both API and Mobile app."
echo "For better control, use separate scripts:"
echo "  Terminal 1: ./start-api.sh"
echo "  Terminal 2: ./start-mobile.sh"
echo ""
read -p "Continue with automated start? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Cancelled. Use ./start-api.sh and ./start-mobile.sh instead."
    exit 0
fi

# Check if we're in the right directory
if [ ! -d "api" ] || [ ! -d "mobile" ]; then
    echo "❌ Error: Must run from project root"
    exit 1
fi

# Check prerequisites
if [ ! -f "api/.env.local" ]; then
    echo "❌ Error: api/.env.local not found"
    echo "   Run: cd api && vercel env pull .env.local"
    exit 1
fi

if [ ! -f "mobile/.env" ]; then
    echo "❌ Error: mobile/.env not found"
    echo "   Create it with EXPO_PUBLIC_API_URL=http://localhost:3000/api"
    exit 1
fi

# Kill any existing process on port 3000
if lsof -ti:3000 > /dev/null 2>&1; then
    echo "⚠️  Port 3000 is in use. Killing existing process..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null || true
    sleep 1
fi

# Start API in background
echo ""
echo "📡 Starting API server..."
cd "$(dirname "$0")"

vercel dev --listen 3000 --yes > logs/api.log 2>&1 &
API_PID=$!
echo "  ✅ API server starting (PID: $API_PID)"
echo "  📝 Logs: logs/api.log"
echo "  🌐 API URL: http://localhost:3000/api"

# Wait for API to be ready
echo "  Waiting for API to be ready (this may take 10-20 seconds)..."
for i in {1..60}; do
    if curl -s http://localhost:3000/api/version > /dev/null 2>&1; then
        echo "  ✅ API is ready!"
        break
    fi
    if [ $i -eq 60 ]; then
        echo "  ❌ API failed to start after 60 seconds"
        echo "  Check logs: tail -f logs/api.log"
        echo ""
        echo "  Last 30 lines of log:"
        tail -30 logs/api.log
        kill $API_PID 2>/dev/null || true
        exit 1
    fi
    if [ $((i % 5)) -eq 0 ]; then
        echo "  Still waiting... ($i/60)"
    fi
    sleep 1
done

# Start mobile app
echo ""
echo "📱 Starting mobile app..."
echo "  Press Ctrl+C to stop both servers"
echo ""
cd mobile
npm start

# Cleanup on exit
trap "kill $API_PID 2>/dev/null" EXIT
