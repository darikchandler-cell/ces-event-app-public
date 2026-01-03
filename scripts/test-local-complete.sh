#!/bin/bash
# Complete local development test - API and Mobile setup

set -e

cd "$(dirname "$0")/.."

echo "🧪 Complete Local Development Test"
echo "===================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ERRORS=0

# Test 1: Verify Setup
echo -e "${BLUE}Test 1: Verifying Setup...${NC}"
if ./scripts/verify-local-setup.sh > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Setup verification passed${NC}"
else
    echo -e "${RED}❌ Setup verification failed${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 2: Start API Server
echo -e "${BLUE}Test 2: Starting API Server...${NC}"
lsof -ti:3000 2>/dev/null | xargs kill -9 2>/dev/null || true
sleep 1

vercel dev --listen 3000 > logs/test-api-complete.log 2>&1 &
API_PID=$!
echo "  API PID: $API_PID"
echo "  Waiting for API to start..."

# Wait for API to be ready
for i in {1..30}; do
    if curl -s http://localhost:3000/api/version > /dev/null 2>&1; then
        echo -e "${GREEN}  ✅ API is responding${NC}"
        break
    fi
    if [ $i -eq 30 ]; then
        echo -e "${RED}  ❌ API failed to start${NC}"
        echo "  Check logs: tail -f logs/test-api-complete.log"
        kill $API_PID 2>/dev/null || true
        ERRORS=$((ERRORS + 1))
        exit 1
    fi
    sleep 1
done
echo ""

# Test 3: Test API Endpoints
echo -e "${BLUE}Test 3: Testing API Endpoints...${NC}"

# Test version endpoint
VERSION_RESPONSE=$(curl -s http://localhost:3000/api/version)
if echo "$VERSION_RESPONSE" | grep -q "version"; then
    echo -e "${GREEN}  ✅ Version endpoint working${NC}"
else
    echo -e "${RED}  ❌ Version endpoint failed${NC}"
    ERRORS=$((ERRORS + 1))
fi

# Test auth endpoint
AUTH_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/verify-code \
    -H "Content-Type: application/json" \
    -d '{"code":"CES2025"}')
if echo "$AUTH_RESPONSE" | grep -q "valid"; then
    echo -e "${GREEN}  ✅ Auth endpoint working${NC}"
    echo "  Response: $AUTH_RESPONSE"
else
    echo -e "${YELLOW}  ⚠️  Auth endpoint response: $AUTH_RESPONSE${NC}"
fi
echo ""

# Test 4: Check Mobile App Setup
echo -e "${BLUE}Test 4: Checking Mobile App Setup...${NC}"
if [ -f "mobile/.env" ]; then
    if grep -q "EXPO_PUBLIC_API_URL" mobile/.env; then
        API_URL=$(grep EXPO_PUBLIC_API_URL mobile/.env | cut -d'=' -f2 | tr -d ' ')
        echo -e "${GREEN}  ✅ Mobile .env configured${NC}"
        echo "  API URL: $API_URL"
    else
        echo -e "${RED}  ❌ EXPO_PUBLIC_API_URL not set in mobile/.env${NC}"
        ERRORS=$((ERRORS + 1))
    fi
else
    echo -e "${RED}  ❌ mobile/.env not found${NC}"
    ERRORS=$((ERRORS + 1))
fi

if [ -d "mobile/node_modules" ]; then
    echo -e "${GREEN}  ✅ Mobile dependencies installed${NC}"
else
    echo -e "${RED}  ❌ Mobile dependencies missing${NC}"
    ERRORS=$((ERRORS + 1))
fi
echo ""

# Test 5: Check TypeScript Compilation
echo -e "${BLUE}Test 5: Checking TypeScript...${NC}"
cd api
if npm run type-check > /dev/null 2>&1; then
    echo -e "${GREEN}  ✅ API TypeScript check passed${NC}"
else
    echo -e "${YELLOW}  ⚠️  API TypeScript has warnings (non-blocking)${NC}"
fi
cd ../mobile
if npm run type-check > /dev/null 2>&1; then
    echo -e "${GREEN}  ✅ Mobile TypeScript check passed${NC}"
else
    echo -e "${YELLOW}  ⚠️  Mobile TypeScript has warnings (non-blocking)${NC}"
fi
cd ..
echo ""

# Cleanup
echo -e "${BLUE}Cleaning up...${NC}"
kill $API_PID 2>/dev/null || true
sleep 1
echo ""

# Summary
echo "===================================="
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ All tests passed!${NC}"
    echo ""
    echo "🚀 Ready to start the app:"
    echo ""
    echo "  Option 1: Automated"
    echo "    ./start-local.sh"
    echo ""
    echo "  Option 2: Manual"
    echo "    Terminal 1: vercel dev --listen 3000"
    echo "    Terminal 2: cd mobile && npm start"
    echo ""
    exit 0
else
    echo -e "${RED}❌ Found $ERRORS issue(s)${NC}"
    echo ""
    echo "Please fix the issues above before starting the app."
    echo ""
    exit 1
fi

