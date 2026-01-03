#!/bin/bash
echo "🧪 Testing Access Code Locally"
echo ""
echo "1. Testing API server:"
curl -s http://localhost:3000/api/version | jq -r '.version' && echo "✅ API server OK" || echo "❌ API server not running"

echo ""
echo "2. Testing access code DARIK202:"
RESULT=$(curl -s -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code":"DARIK202"}')
echo "$RESULT" | jq '.'
if echo "$RESULT" | jq -e '.valid == true' > /dev/null; then
  echo "✅ Access code is VALID"
else
  echo "❌ Access code validation failed"
fi

echo ""
echo "3. Testing from mobile app perspective:"
echo "   Expected API URL: http://localhost:3000/api/auth/verify-code"
echo "   Check browser console when entering code in app"
