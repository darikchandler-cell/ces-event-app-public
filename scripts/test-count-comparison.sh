#!/bin/bash

# Test script to compare database vs Google Calendar event counts
# This helps identify if there's a sync issue

API_URL="https://ces-event-app-makersdarik.vercel.app/api"

echo "🔍 Testing Event Count Comparison..."
echo "API URL: $API_URL"
echo ""

echo "📊 Calling comparison endpoint..."
RESPONSE=$(curl -s "$API_URL/calendar/compare-counts")

if [ $? -ne 0 ]; then
    echo "❌ Failed to connect to API"
    exit 1
fi

# Check if response is JSON
if echo "$RESPONSE" | grep -q "error"; then
    echo "❌ API Error:"
    echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
    exit 1
fi

# Parse and display results
DB_COUNT=$(echo "$RESPONSE" | jq -r '.database.count' 2>/dev/null)
GOOGLE_COUNT=$(echo "$RESPONSE" | jq -r '.googleCalendar.count' 2>/dev/null)
DIFFERENCE=$(echo "$RESPONSE" | jq -r '.comparison.difference' 2>/dev/null)
STATUS=$(echo "$RESPONSE" | jq -r '.comparison.status' 2>/dev/null)

echo "📊 Results:"
echo "   Database count: $DB_COUNT"
echo "   Google Calendar count: $GOOGLE_COUNT"
echo "   Difference: $DIFFERENCE"
echo "   Status: $STATUS"
echo ""

if [ "$DIFFERENCE" != "0" ] && [ "$DIFFERENCE" != "null" ]; then
    echo "⚠️  DISCREPANCY DETECTED!"
    echo ""
    echo "Full comparison details:"
    echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
    echo ""
    echo "Recommendations:"
    echo "$RESPONSE" | jq -r '.recommendations[]' 2>/dev/null
else
    echo "✅ Counts match - no issues detected"
fi

