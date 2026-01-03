#!/bin/bash
# Test local startup process

set -e

echo "🧪 Testing Local Startup..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

cd "$(dirname "$0")/.."

# Test 1: Check if API can start
echo "Test 1: Starting API server..."
cd api

# Kill any existing process on port 3000
lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

# Start API in background
vercel dev --listen 3000 > ../logs/test-api.log 2>&1 &
API_PID=$!
echo "  API PID: $API_PID"

# Wait for API to start
echo "  Waiting for API to start..."
for i in {1..30}; do
    if curl -s http://localhost:3000/api/version > /dev/null 2>&1; then
        echo -e "${GREEN}  ✅ API is responding${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}  ❌ API failed to start after 30 seconds${NC}"
        echo "  Check logs: tail -f logs/test-api.log"
        kill $API_PID 2>/dev/null || true
        exit 1
    fi
    sleep 1
done

# Test API endpoint
echo ""
echo "Test 2: Testing API endpoint..."
RESPONSE=$(curl -s http://localhost:3000/api/version)
if echo "$RESPONSE" | grep -q "version"; then
    echo -e "${GREEN}  ✅ API endpoint working${NC}"
    echo "  Response: $(echo $RESPONSE | head -c 100)..."
else
    echo -e "${RED}  ❌ API endpoint not working${NC}"
    echo "  Response: $RESPONSE"
fi

# Test auth endpoint
echo ""
echo "Test 3: Testing auth endpoint..."
AUTH_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/verify-code \
    -H "Content-Type: application/json" \
    -d '{"code":"CES2025"}')
if echo "$AUTH_RESPONSE" | grep -q "valid"; then
    echo -e "${GREEN}  ✅ Auth endpoint working${NC}"
else
    echo -e "${YELLOW}  ⚠️  Auth endpoint response: $AUTH_RESPONSE${NC}"
fi

# Cleanup
echo ""
echo "Cleaning up..."
kill $API_PID 2>/dev/null || true
sleep 1

echo ""
echo -e "${GREEN}✅ Local startup test complete!${NC}"
echo ""
echo "To start the app:"
echo "  Terminal 1: cd api && vercel dev --listen 3000"
echo "  Terminal 2: cd mobile && npm start"

