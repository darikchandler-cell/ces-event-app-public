#!/bin/bash

# Test script for the create event endpoint
# This requires a valid JWT token from a logged-in user

echo "🧪 Testing Create Event Endpoint"
echo ""

# Get API URL from environment or use default
API_URL="${VITE_API_URL:-http://localhost:3000/api}"
ENDPOINT="${API_URL}/calendar/create"

echo "📍 Endpoint: ${ENDPOINT}"
echo ""

# Check if token is provided
if [ -z "$1" ]; then
    echo "❌ Error: JWT token required"
    echo ""
    echo "Usage: ./test-create-event.sh <JWT_TOKEN>"
    echo ""
    echo "To get a token:"
    echo "1. Register a user:"
    echo "   curl -X POST ${API_URL}/auth/register \\"
    echo "     -H 'Content-Type: application/json' \\"
    echo "     -d '{\"email\":\"test@example.com\",\"accessCode\":\"CES2025\"}'"
    echo ""
    echo "2. Use the 'token' from the response"
    exit 1
fi

TOKEN=$1

# Test data - event starting 1 hour from now
START_TIME=$(date -u -v+1H +"%Y-%m-%dT%H:00:00Z" 2>/dev/null || date -u -d "+1 hour" +"%Y-%m-%dT%H:00:00Z" 2>/dev/null || python3 -c "from datetime import datetime, timedelta; print((datetime.utcnow() + timedelta(hours=1)).strftime('%Y-%m-%dT%H:00:00Z'))")
END_TIME=$(date -u -v+2H +"%Y-%m-%dT%H:00:00Z" 2>/dev/null || date -u -d "+2 hours" +"%Y-%m-%dT%H:00:00Z" 2>/dev/null || python3 -c "from datetime import datetime, timedelta; print((datetime.utcnow() + timedelta(hours=2)).strftime('%Y-%m-%dT%H:00:00Z'))")

echo "📅 Start Time: ${START_TIME}"
echo "📅 End Time: ${END_TIME}"
echo ""

# Create test event
echo "🚀 Creating test event..."
echo ""

RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "${ENDPOINT}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"title\": \"Test Event - $(date +%H:%M:%S)\",
    \"location\": \"Las Vegas Convention Center\",
    \"startTime\": \"${START_TIME}\",
    \"endTime\": \"${END_TIME}\",
    \"description\": \"This is a test event created by the test script\"
  }")

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

echo "📊 Response:"
echo "HTTP Status: ${HTTP_CODE}"
echo ""

if [ "$HTTP_CODE" -eq 201 ]; then
    echo "✅ Success! Event created:"
    echo "$BODY" | python3 -m json.tool 2>/dev/null || echo "$BODY"
else
    echo "❌ Error creating event:"
    echo "$BODY" | python3 -m json.tool 2>/dev/null || echo "$BODY"
    exit 1
fi


