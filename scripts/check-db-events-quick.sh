#!/bin/bash

# Quick script to check database events
# Uses the API's db-check endpoint if server is running, otherwise checks directly

echo "🔍 Checking for events in database..."
echo ""

# Check if API server is running
if lsof -ti:3000 > /dev/null 2>&1; then
    echo "✅ API server is running on port 3000"
    echo "📊 Checking via API endpoint..."
    echo ""
    curl -s "http://localhost:3000/api/db-check" | jq '.events.total // "Error"' 2>/dev/null || echo "Error: Could not get events from API"
else
    echo "⚠️  API server is NOT running"
    echo ""
    echo "To check database directly, run:"
    echo "  cd api && npx tsx ../scripts/check-events-count.ts"
    echo ""
    echo "Or start the API server first:"
    echo "  ./start-api.sh"
    echo ""
    echo "Then check:"
    echo "  curl http://localhost:3000/api/db-check | jq '.events.total'"
fi

echo ""
echo "💡 To sync events from Google Calendar:"
echo "   1. Start API server: ./start-api.sh"
echo "   2. Trigger sync: curl -X GET http://localhost:3000/api/calendar/sync -H 'x-vercel-cron: 1'"
echo "   3. Or wait for automatic sync (every 15 minutes in production)"

