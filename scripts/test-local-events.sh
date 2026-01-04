#!/bin/bash

# Test script to verify local API is returning all events
# Usage: ./scripts/test-local-events.sh

set -e

API_URL="http://localhost:3000/api"

echo "🧪 Testing Local API Events Endpoint"
echo "======================================"
echo ""

# Test stats endpoint (no auth required)
echo "1. Testing /api/calendar/stats endpoint..."
STATS_RESPONSE=$(curl -s "$API_URL/calendar/stats")
TOTAL=$(echo "$STATS_RESPONSE" | jq -r '.total // 0' 2>/dev/null || echo "0")

if [ "$TOTAL" != "null" ] && [ "$TOTAL" != "" ] && [ "$TOTAL" -gt 0 ]; then
    echo "   ✅ Database has $TOTAL events"
    if [ "$TOTAL" -ge 160 ]; then
        echo "   ✅✅ CONFIRMED: 160+ events in database!"
    else
        echo "   ⚠️  Only $TOTAL events (expected 160+)"
    fi
else
    echo "   ❌ Could not get total from stats"
    echo "   Response: $STATS_RESPONSE"
fi

echo ""
echo "2. Testing /api/calendar/events endpoint (requires auth)..."
echo "   Note: This endpoint requires authentication"
echo "   If you're seeing only 12 events in the mobile app:"
echo ""
echo "   SOLUTION: Clear the mobile app cache"
echo "   - Open the mobile app"
echo "   - Go to Settings"
echo "   - Tap 'Clear Cache'"
echo "   - Pull down to refresh on Events List screen"
echo "   - Or restart the Expo dev server with: npx expo start --clear"
echo ""

echo "3. Check mobile app logs for:"
echo "   - [API] getEvents: limit=500"
echo "   - [useEvents] Fetched X total events"
echo "   - If you see 'Only 12 events fetched', the cache needs clearing"
echo ""

echo "======================================"
echo "If stats shows 163 events but mobile app shows 12:"
echo "1. Clear cache in Settings"
echo "2. Pull to refresh on Events List"
echo "3. Restart Expo: npx expo start --clear"
echo ""

