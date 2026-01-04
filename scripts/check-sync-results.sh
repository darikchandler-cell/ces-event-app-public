#!/bin/bash

# Script to check sync results and coordinate status
# This verifies that events have been properly geocoded

API_URL="https://ces-event-app-makersdarik.vercel.app/api"

echo "🔍 Checking Sync Results..."
echo "API URL: $API_URL"
echo ""

# Get stats
echo "📊 Database Statistics:"
STATS=$(curl -s "$API_URL/calendar/stats")
echo "$STATS" | python3 -m json.tool
echo ""

# Extract key metrics
TOTAL=$(echo "$STATS" | grep -o '"total":[0-9]*' | grep -o '[0-9]*' | head -1)
MISSING_COORDS=$(echo "$STATS" | grep -o '"coordinates":[0-9]*' | grep -o '[0-9]*' | head -1)
FUTURE_EVENTS=$(echo "$STATS" | grep -o '"next_7_days":[0-9]*' | grep -o '[0-9]*' | head -1)

echo "✅ Summary:"
echo "   Total events: $TOTAL"
echo "   Future events (next 7 days): $FUTURE_EVENTS"
echo "   Events missing coordinates: $MISSING_COORDS"
echo ""

if [ "$MISSING_COORDS" = "0" ]; then
    echo "✅ All events have coordinates!"
else
    echo "⚠️  $MISSING_COORDS events are missing coordinates"
fi

echo ""
echo "🔄 Last Sync Time:"
LAST_SYNC=$(echo "$STATS" | grep -o '"newestUpdate":"[^"]*"' | grep -o '"[^"]*"' | head -1 | tr -d '"')
if [ -n "$LAST_SYNC" ]; then
    echo "   $LAST_SYNC"
fi

echo ""
echo "📍 Events by Zone:"
echo "$STATS" | grep -A 20 '"byZone"' | grep -E '"zone"|"count"' | paste - - | sed 's/.*"zone": "\([^"]*\)".*"count": \([0-9]*\).*/   \1: \2/'

echo ""
echo "✅ Check complete!"

