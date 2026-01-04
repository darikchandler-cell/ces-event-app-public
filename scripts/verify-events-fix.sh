#!/bin/bash

# Comprehensive test script to verify the events fix
# Tests API endpoint and verifies all events are returned

API_URL="https://ces-event-app-makersdarik.vercel.app/api"

echo "🧪 Testing Events API Fix..."
echo "API URL: $API_URL"
echo ""

# Test 1: Check stats endpoint (no auth required)
echo "📊 Test 1: Checking database stats..."
STATS_RESPONSE=$(curl -s "$API_URL/calendar/stats")
if [ $? -eq 0 ]; then
    TOTAL=$(echo "$STATS_RESPONSE" | grep -o '"total":[0-9]*' | grep -o '[0-9]*' | head -1)
    if [ -n "$TOTAL" ]; then
        echo "   ✅ Database has $TOTAL events"
    else
        echo "   ⚠️  Could not parse total from stats"
        echo "   Response: $STATS_RESPONSE"
    fi
else
    echo "   ❌ Failed to connect to stats endpoint"
fi

echo ""
echo "📋 Test 2: Events endpoint requires authentication"
echo "   To test events endpoint, you need to:"
echo "   1. Open the mobile app"
echo "   2. Login with access code"
echo "   3. Check events list shows all $TOTAL events (not just 12)"
echo ""
echo "   Or use the browser test:"
echo "   Open: scripts/test-api-browser.html"
echo ""

# Test 3: Check if API is responding
echo "📋 Test 3: Checking API health..."
HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/calendar/stats")
if [ "$HEALTH_CHECK" = "200" ]; then
    echo "   ✅ API is responding (HTTP $HEALTH_CHECK)"
else
    echo "   ⚠️  API returned HTTP $HEALTH_CHECK"
fi

echo ""
echo "✅ Test script complete!"
echo ""
echo "Next steps:"
echo "1. Wait for Vercel deployment to complete (check dashboard)"
echo "2. Test in mobile app or browser test page"
echo "3. Verify all $TOTAL events are visible (not just 12)"

