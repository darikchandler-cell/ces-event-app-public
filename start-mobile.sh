#!/bin/bash
# Start mobile app only

set -e

cd "$(dirname "$0")/mobile"

echo "🚀 Starting Mobile App..."
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "❌ Error: mobile/.env not found"
    echo "   Create it with: EXPO_PUBLIC_API_URL=http://localhost:3000/api"
    exit 1
fi

# Check if API is running
if ! curl -s http://localhost:3000/api/version > /dev/null 2>&1; then
    echo "⚠️  Warning: API server doesn't appear to be running on port 3000"
    echo "   Start it first with: ./start-api.sh"
    echo "   Or in another terminal: vercel dev --listen 3000"
    echo ""
    read -p "Continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Start Expo
echo "📱 Starting Expo dev server..."
echo "   Press 'i' for iOS simulator"
echo "   Press 'a' for Android emulator"
echo "   Scan QR code with Expo Go app"
echo "   Press Ctrl+C to stop"
echo ""

npm start

