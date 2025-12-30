#!/bin/bash

# Start script for CES Event Navigator
set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting CES Event Navigator...${NC}"
echo ""

# Check for .env files
if [ ! -f "mobile/.env" ] && [ ! -f "mobile/.env.local" ]; then
    echo -e "${YELLOW}⚠️  Warning: mobile/.env not found${NC}"
    echo "   Create mobile/.env with required environment variables"
fi

if [ ! -f "api/.env" ] && [ ! -f "api/.env.local" ]; then
    echo -e "${YELLOW}⚠️  Warning: api/.env not found${NC}"
    echo "   Create api/.env with required environment variables"
fi

echo ""
echo -e "${GREEN}Starting services...${NC}"
echo ""

# Start API in background
echo -e "${BLUE}📡 Starting API server...${NC}"
cd api
if [ -f "package.json" ]; then
    npm run dev > ../logs/api.log 2>&1 &
    API_PID=$!
    echo "  ✓ API server starting (PID: $API_PID)"
    echo "  📝 Logs: logs/api.log"
else
    echo -e "${YELLOW}  ⚠️  API not found, skipping...${NC}"
fi
cd ..

# Wait a bit for API to start
sleep 2

# Start mobile app
echo ""
echo -e "${BLUE}📱 Starting mobile app...${NC}"
cd mobile
if [ -f "package.json" ]; then
    echo "  ✓ Starting Expo..."
    npm start
else
    echo -e "${YELLOW}  ⚠️  Mobile app not found${NC}"
fi

# Cleanup on exit
trap "kill $API_PID 2>/dev/null" EXIT


