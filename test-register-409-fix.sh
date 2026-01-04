#!/bin/bash

# Test script to verify 409 conflict fix for registration endpoint
# This tests that existing users are automatically logged in instead of returning 409

API_URL="${API_URL:-https://go.thecesbible.com/api}"
TEST_EMAIL="test-409-fix-$(date +%s)@example.com"
ACCESS_CODE="DARIK202"

echo "🧪 Testing Registration 409 Conflict Fix"
echo "=========================================="
echo ""
echo "📍 API URL: ${API_URL}"
echo "📧 Test Email: ${TEST_EMAIL}"
echo "🔑 Access Code: ${ACCESS_CODE}"
echo ""

# Test 1: Register a new user (should succeed with 201)
echo "Test 1: Registering new user..."
echo "--------------------------------"
RESPONSE1=$(curl -s -w "\n%{http_code}" -X POST "${API_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${TEST_EMAIL}\",\"accessCode\":\"${ACCESS_CODE}\"}")

HTTP_CODE1=$(echo "$RESPONSE1" | tail -n1)
BODY1=$(echo "$RESPONSE1" | sed '$d')

echo "HTTP Status: ${HTTP_CODE1}"
echo "Response:"
echo "$BODY1" | jq '.' 2>/dev/null || echo "$BODY1"
echo ""

if [ "$HTTP_CODE1" != "201" ] && [ "$HTTP_CODE1" != "200" ]; then
  echo "❌ Test 1 FAILED: Expected 201 or 200, got ${HTTP_CODE1}"
  exit 1
fi

# Extract token from first registration
TOKEN1=$(echo "$BODY1" | jq -r '.token' 2>/dev/null)
if [ -z "$TOKEN1" ] || [ "$TOKEN1" = "null" ]; then
  echo "❌ Test 1 FAILED: No token in response"
  exit 1
fi

echo "✅ Test 1 PASSED: User registered successfully"
echo ""

# Wait a moment to ensure database consistency
sleep 1

# Test 2: Try to register the same email again (should auto-login with 200, NOT 409)
echo "Test 2: Registering same email again (should auto-login)..."
echo "------------------------------------------------------------"
RESPONSE2=$(curl -s -w "\n%{http_code}" -X POST "${API_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"${TEST_EMAIL}\",\"accessCode\":\"${ACCESS_CODE}\"}")

HTTP_CODE2=$(echo "$RESPONSE2" | tail -n1)
BODY2=$(echo "$RESPONSE2" | sed '$d')

echo "HTTP Status: ${HTTP_CODE2}"
echo "Response:"
echo "$BODY2" | jq '.' 2>/dev/null || echo "$BODY2"
echo ""

if [ "$HTTP_CODE2" = "409" ]; then
  echo "❌ Test 2 FAILED: Still returning 409 Conflict!"
  echo "   The fix did not work - existing users should be auto-logged in with 200"
  exit 1
fi

if [ "$HTTP_CODE2" != "200" ]; then
  echo "❌ Test 2 FAILED: Expected 200 (auto-login), got ${HTTP_CODE2}"
  exit 1
fi

# Verify response structure
TOKEN2=$(echo "$BODY2" | jq -r '.token' 2>/dev/null)
USER_EMAIL=$(echo "$BODY2" | jq -r '.user.email' 2>/dev/null)

if [ -z "$TOKEN2" ] || [ "$TOKEN2" = "null" ]; then
  echo "❌ Test 2 FAILED: No token in auto-login response"
  exit 1
fi

if [ "$USER_EMAIL" != "$TEST_EMAIL" ]; then
  echo "❌ Test 2 FAILED: Email mismatch in response"
  exit 1
fi

echo "✅ Test 2 PASSED: Existing user auto-logged in (200 OK, no 409)"
echo ""

# Test 3: Verify tokens are different (new session created)
if [ "$TOKEN1" = "$TOKEN2" ]; then
  echo "⚠️  Warning: Tokens are identical (might be expected if sessions are reused)"
else
  echo "✅ Test 3 PASSED: New session created (tokens differ)"
fi
echo ""

echo "=========================================="
echo "✅ ALL TESTS PASSED!"
echo ""
echo "Summary:"
echo "  - New user registration: ✅"
echo "  - Existing user auto-login: ✅ (No 409 error)"
echo "  - Response structure: ✅"
echo ""
echo "The 409 conflict fix is working correctly!"

