#!/bin/bash
echo "Testing access code: DARIK202"
echo ""
echo "1. Testing verify-code endpoint:"
curl -s -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"code":"DARIK202"}' | jq '.'

echo ""
echo "2. Testing register endpoint:"
curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"debug-test@example.com","accessCode":"DARIK202"}' | jq '.'

echo ""
echo "3. Checking config file:"
cat api/config/access-codes.json | jq '.activeCodes'
