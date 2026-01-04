#!/bin/bash

# Test script to verify web app is fetching events correctly
# Usage: ./scripts/test-web-app-events.sh

set -e

echo "🧪 WEB APP EVENTS TEST"
echo "======================"
echo ""

# Check if local API is running
echo "1. Checking local API..."
if curl -s http://localhost:3000/api/calendar/stats > /dev/null 2>&1; then
    TOTAL=$(curl -s http://localhost:3000/api/calendar/stats | jq -r '.total // 0' 2>/dev/null || echo "0")
    echo "   ✅ Local API is running"
    echo "   ✅ Database has $TOTAL events"
    if [ "$TOTAL" -ge 160 ]; then
        echo "   ✅✅ 160+ events confirmed in database"
    else
        echo "   ⚠️  Only $TOTAL events (expected 160+)"
    fi
else
    echo "   ❌ Local API is not running on localhost:3000"
    echo "   Start it with: cd api && npm run dev"
    exit 1
fi

echo ""
echo "2. Web App Status:"
echo "   The web app should:"
echo "   - Fetch events from API when user is authenticated"
echo "   - Show warning if using mock events (12)"
echo "   - Display all 163 events when API fetch succeeds"
echo ""

echo "3. To test the web app:"
echo "   a) Start the web app:"
echo "      cd figma-export && npm run dev"
echo ""
echo "   b) Open browser to http://localhost:5173 (or the port shown)"
echo ""
echo "   c) Log in with access code and email"
echo ""
echo "   d) Check browser console for:"
echo "      - '[App] Fetching events from API...'"
echo "      - '[App] Fetched X events from API'"
echo "      - If you see 'Using mock events', check for API errors"
echo ""
echo "   e) You should see:"
echo "      - '163 events' (not '12 events')"
echo "      - No warning banner about mock data"
echo ""

echo "4. Common Issues:"
echo "   - If you see '12 events' and a warning banner:"
echo "     → Check if you're logged in (auth token in localStorage)"
echo "     → Check browser console for API errors"
echo "     → Verify API is running on localhost:3000"
echo ""
echo "   - If API fetch fails:"
echo "     → Check CORS settings"
echo "     → Verify auth token is valid"
echo "     → Check API logs for errors"
echo ""

echo "======================"
echo "✅ Test script complete"
echo ""

