#!/bin/bash
# Start local development servers with port conflict checking

echo "🚀 Starting CES Event Navigator locally..."
echo ""

# Function to find a free port
find_free_port() {
    local start_port=$1
    local port=$start_port
    while lsof -i :$port >/dev/null 2>&1; do
        port=$((port + 1))
        if [ $port -gt $((start_port + 100)) ]; then
            echo "❌ Could not find free port starting from $start_port" >&2
            exit 1
        fi
    done
    echo $port
}

# Check if we're in the right directory
if [ ! -d "api" ] || [ ! -d "mobile" ]; then
    echo "❌ Error: Must run from project root"
    exit 1
fi

# Find free ports
echo "🔍 Checking for free ports..."
API_PORT=$(find_free_port 3000)
EXPO_PORT=$(find_free_port 8081)

echo "  ✅ API will use port: $API_PORT"
echo "  ✅ Expo will use port: $EXPO_PORT"
echo ""

# Kill any existing processes on these ports (optional - uncomment if needed)
# lsof -ti:$API_PORT | xargs kill -9 2>/dev/null
# lsof -ti:$EXPO_PORT | xargs kill -9 2>/dev/null

# Start API in background
echo "📡 Starting API server on port $API_PORT..."
cd api
vercel dev --listen $API_PORT > ../logs/api.log 2>&1 &
API_PID=$!
echo "  ✅ API server starting (PID: $API_PID)"
echo "  📝 Logs: logs/api.log"
cd ..

# Wait a moment for API to start
sleep 3

# Start mobile app
echo ""
echo "📱 Starting mobile app on port $EXPO_PORT..."
echo "  Press Ctrl+C to stop both servers"
echo ""
cd mobile
PORT=$EXPO_PORT npx expo start --port $EXPO_PORT > ../logs/mobile.log 2>&1 &
MOBILE_PID=$!
echo "  ✅ Mobile app starting (PID: $MOBILE_PID)"
echo "  📝 Logs: logs/mobile.log"
cd ..

# Wait a moment
sleep 5

# Display connection info
echo ""
echo "✅ Servers started successfully!"
echo ""
echo "📡 API Server: http://localhost:$API_PORT"
echo "📱 Expo Dev Tools: http://localhost:$EXPO_PORT"
echo ""
echo "💡 To stop servers: kill $API_PID $MOBILE_PID"
echo ""

# Cleanup on exit
trap "kill $API_PID $MOBILE_PID 2>/dev/null" EXIT

# Keep script running
wait






