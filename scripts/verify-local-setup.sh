#!/bin/bash
# Verify local development setup for CES Event Navigator

set -e

echo "🔍 Verifying Local Development Setup..."
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Track errors
ERRORS=0

# Function to check and report
check() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅${NC} $1"
    else
        echo -e "${RED}❌${NC} $1"
        ERRORS=$((ERRORS + 1))
    fi
}

# Check Node.js
echo "📦 Checking Prerequisites..."
NODE_VERSION=$(node --version 2>/dev/null || echo "")
if [ -n "$NODE_VERSION" ]; then
    echo -e "${GREEN}✅${NC} Node.js: $NODE_VERSION"
else
    echo -e "${RED}❌${NC} Node.js not found"
    ERRORS=$((ERRORS + 1))
fi

# Check Vercel CLI
if command -v vercel &> /dev/null; then
    VERCEL_VERSION=$(vercel --version 2>/dev/null || echo "installed")
    echo -e "${GREEN}✅${NC} Vercel CLI: $VERCEL_VERSION"
else
    echo -e "${RED}❌${NC} Vercel CLI not found. Install with: npm i -g vercel"
    ERRORS=$((ERRORS + 1))
fi

# Check if we're in the right directory
if [ ! -d "api" ] || [ ! -d "mobile" ]; then
    echo -e "${RED}❌${NC} Must run from project root directory"
    exit 1
fi

echo ""
echo "📁 Checking Project Structure..."

# Check API dependencies
if [ -d "api/node_modules" ]; then
    echo -e "${GREEN}✅${NC} API dependencies installed"
else
    echo -e "${RED}❌${NC} API dependencies missing. Run: cd api && npm install"
    ERRORS=$((ERRORS + 1))
fi

# Check Mobile dependencies
if [ -d "mobile/node_modules" ]; then
    echo -e "${GREEN}✅${NC} Mobile dependencies installed"
else
    echo -e "${RED}❌${NC} Mobile dependencies missing. Run: cd mobile && npm install"
    ERRORS=$((ERRORS + 1))
fi

# Check Vercel project link
if [ -d ".vercel" ]; then
    echo -e "${GREEN}✅${NC} Vercel project linked"
else
    echo -e "${YELLOW}⚠️${NC}  Vercel project not linked. Run: vercel link"
fi

echo ""
echo "🔐 Checking Environment Variables..."

# Check API .env.local
if [ -f "api/.env.local" ]; then
    echo -e "${GREEN}✅${NC} API .env.local exists"
    
    # Check for required variables (without exposing values)
    if grep -q "NEON_DATABASE_URL" api/.env.local && [ -n "$(grep NEON_DATABASE_URL api/.env.local | cut -d'=' -f2 | tr -d ' ')" ]; then
        echo -e "${GREEN}✅${NC} NEON_DATABASE_URL is set"
    else
        echo -e "${RED}❌${NC} NEON_DATABASE_URL is missing or empty"
        ERRORS=$((ERRORS + 1))
    fi
    
    if grep -q "JWT_SECRET" api/.env.local && [ -n "$(grep JWT_SECRET api/.env.local | cut -d'=' -f2 | tr -d ' ')" ]; then
        echo -e "${GREEN}✅${NC} JWT_SECRET is set"
    else
        echo -e "${RED}❌${NC} JWT_SECRET is missing or empty"
        ERRORS=$((ERRORS + 1))
    fi
    
    if grep -q "GOOGLE_MAPS_API_KEY" api/.env.local && [ -n "$(grep GOOGLE_MAPS_API_KEY api/.env.local | cut -d'=' -f2 | tr -d ' ')" ]; then
        echo -e "${GREEN}✅${NC} GOOGLE_MAPS_API_KEY is set"
    else
        echo -e "${YELLOW}⚠️${NC}  GOOGLE_MAPS_API_KEY is missing (optional for some features)"
    fi
else
    echo -e "${RED}❌${NC} API .env.local missing"
    echo "   Create it by running: cd api && vercel env pull .env.local"
    ERRORS=$((ERRORS + 1))
fi

# Check Mobile .env
if [ -f "mobile/.env" ]; then
    echo -e "${GREEN}✅${NC} Mobile .env exists"
    
    if grep -q "EXPO_PUBLIC_API_URL" mobile/.env && [ -n "$(grep EXPO_PUBLIC_API_URL mobile/.env | cut -d'=' -f2 | tr -d ' ')" ]; then
        API_URL=$(grep EXPO_PUBLIC_API_URL mobile/.env | cut -d'=' -f2 | tr -d ' ')
        echo -e "${GREEN}✅${NC} EXPO_PUBLIC_API_URL is set: $API_URL"
    else
        echo -e "${RED}❌${NC} EXPO_PUBLIC_API_URL is missing or empty"
        ERRORS=$((ERRORS + 1))
    fi
else
    echo -e "${RED}❌${NC} Mobile .env missing"
    ERRORS=$((ERRORS + 1))
fi

echo ""
echo "🧪 Testing Setup..."

# Test if API can start (quick check)
echo "Testing API setup..."
cd api
if node -e "require('./utils/db.ts')" 2>/dev/null; then
    echo -e "${GREEN}✅${NC} API code structure is valid"
else
    # TypeScript files need compilation, so just check if files exist
    if [ -f "utils/db.ts" ]; then
        echo -e "${GREEN}✅${NC} API files exist"
    else
        echo -e "${RED}❌${NC} API files missing"
        ERRORS=$((ERRORS + 1))
    fi
fi
cd ..

# Test if Mobile can start (check package.json)
if [ -f "mobile/package.json" ] && [ -f "mobile/App.tsx" ]; then
    echo -e "${GREEN}✅${NC} Mobile app files exist"
else
    echo -e "${RED}❌${NC} Mobile app files missing"
    ERRORS=$((ERRORS + 1))
fi

# Check if port 3000 is available
if lsof -ti:3000 > /dev/null 2>&1; then
    echo -e "${YELLOW}⚠️${NC}  Port 3000 is in use. You may need to stop the existing process."
    echo "   Kill it with: lsof -ti:3000 | xargs kill -9"
else
    echo -e "${GREEN}✅${NC} Port 3000 is available"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ Setup verification complete!${NC}"
    echo ""
    echo "🚀 To start the app locally:"
    echo ""
    echo "Option 1: Use the start script"
    echo "  ./start-local.sh"
    echo ""
    echo "Option 2: Manual start (two terminals)"
    echo "  Terminal 1: cd api && vercel dev --listen 3000"
    echo "  Terminal 2: cd mobile && npm start"
    echo ""
    exit 0
else
    echo -e "${RED}❌ Found $ERRORS issue(s) that need to be fixed${NC}"
    echo ""
    echo "Please fix the issues above before running the app."
    echo ""
    exit 1
fi

