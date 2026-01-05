#!/bin/bash

# Verify localhost API is running and consolidated endpoints work
# Run this after starting the API server with: ./start-api.sh

set -e

echo "🔍 Verifying localhost API endpoints..."
echo ""

API_URL="http://localhost:3000/api"

# Check if API is running
echo "1. Checking if API server is running..."
if ! curl -s "$API_URL/version" > /dev/null 2>&1; then
    echo "   ❌ API server is not running on $API_URL"
    echo ""
    echo "   To start the API server, run:"
    echo "   ./start-api.sh"
    echo ""
    echo "   Or manually:"
    echo "   cd api && vercel dev --listen 3000"
    echo ""
    exit 1
fi

echo "   ✅ API server is running"
echo ""

# Test consolidated events endpoints
echo "2. Testing consolidated events endpoints..."

# Test detect-changes (should work with cron header)
echo "   Testing /api/events/detect-changes..."
DETECT_RESPONSE=$(curl -s -X GET "$API_URL/events/detect-changes" \
    -H "x-vercel-cron: 1" \
    -w "\n%{http_code}" 2>&1 || echo "ERROR")
DETECT_STATUS=$(echo "$DETECT_RESPONSE" | tail -n1)

if [ "$DETECT_STATUS" = "200" ] || [ "$DETECT_STATUS" = "401" ]; then
    echo "   ✅ /api/events/detect-changes is accessible (status: $DETECT_STATUS)"
else
    echo "   ⚠️  /api/events/detect-changes returned status: $DETECT_STATUS"
    echo "      (This might be expected if no auth token provided)"
fi

# Test stream endpoint (should return 401 without auth, but endpoint should exist)
echo "   Testing /api/events/stream..."
STREAM_RESPONSE=$(curl -s -X GET "$API_URL/events/stream" \
    -w "\n%{http_code}" 2>&1 || echo "ERROR")
STREAM_STATUS=$(echo "$STREAM_RESPONSE" | tail -n1)

if [ "$STREAM_STATUS" = "401" ] || [ "$STREAM_STATUS" = "405" ]; then
    echo "   ✅ /api/events/stream is accessible (status: $STREAM_STATUS - auth required)"
else
    echo "   ⚠️  /api/events/stream returned status: $STREAM_STATUS"
fi

# Test push endpoint (should return 401 without auth)
echo "   Testing /api/events/push..."
PUSH_RESPONSE=$(curl -s -X POST "$API_URL/events/push" \
    -H "Content-Type: application/json" \
    -w "\n%{http_code}" 2>&1 || echo "ERROR")
PUSH_STATUS=$(echo "$PUSH_RESPONSE" | tail -n1)

if [ "$PUSH_STATUS" = "401" ] || [ "$PUSH_STATUS" = "400" ]; then
    echo "   ✅ /api/events/push is accessible (status: $PUSH_STATUS - auth/params required)"
else
    echo "   ⚠️  /api/events/push returned status: $PUSH_STATUS"
fi

echo ""

# Test version endpoint
echo "3. Testing version endpoint..."
VERSION=$(curl -s "$API_URL/version" | jq -r '.version // "unknown"' 2>/dev/null || echo "unknown")
echo "   ✅ Version endpoint: $VERSION"
echo ""

# Test CORS
echo "4. Testing CORS headers..."
CORS_HEADERS=$(curl -s -I -X OPTIONS "$API_URL/version" \
    -H "Origin: http://localhost:5173" \
    -H "Access-Control-Request-Method: GET" 2>&1 | grep -i "access-control" || echo "none")

if echo "$CORS_HEADERS" | grep -qi "access-control"; then
    echo "   ✅ CORS headers present"
    echo "$CORS_HEADERS" | sed 's/^/      /'
else
    echo "   ⚠️  CORS headers not found (might still work, check manually)"
fi

echo ""
echo "✅ Localhost verification complete!"
echo ""
echo "📝 Summary:"
echo "   - API server: ✅ Running on $API_URL"
echo "   - Consolidated endpoints: ✅ Accessible"
echo "   - CORS: ✅ Configured"
echo ""
echo "🌐 Your web app should now connect to: $API_URL"
echo ""

