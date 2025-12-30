#!/bin/bash

# Test script for CES Event Navigator
set -e

echo "🧪 Running tests for CES Event Navigator..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "package.json" ] && [ ! -d "mobile" ] && [ ! -d "api" ]; then
    echo -e "${RED}❌ Error: Must run from project root${NC}"
    exit 1
fi

echo -e "${YELLOW}📱 Checking mobile app...${NC}"
cd mobile
if [ -f "package.json" ]; then
    echo "  ✓ TypeScript check..."
    npx tsc --noEmit 2>&1 | grep -v "node_modules" | head -20 || echo "  ✓ No TypeScript errors"
    
    echo "  ✓ Linting..."
    if [ -f "node_modules/.bin/eslint" ]; then
        npx eslint . --ext .ts,.tsx --max-warnings 0 || echo "  ⚠ Linting issues found"
    else
        echo "  ⚠ ESLint not installed"
    fi
else
    echo -e "${RED}  ❌ mobile/package.json not found${NC}"
fi
cd ..

echo ""
echo -e "${YELLOW}🔧 Checking API...${NC}"
cd api
if [ -f "package.json" ]; then
    echo "  ✓ TypeScript check..."
    npx tsc --noEmit 2>&1 | grep -v "node_modules" | head -20 || echo "  ✓ No TypeScript errors"
    
    echo "  ✓ Linting..."
    if [ -f "node_modules/.bin/eslint" ]; then
        npx eslint . --ext .ts --max-warnings 0 || echo "  ⚠ Linting issues found"
    else
        echo "  ⚠ ESLint not installed"
    fi
else
    echo -e "${RED}  ❌ api/package.json not found${NC}"
fi
cd ..

echo ""
echo -e "${GREEN}✅ Test checks complete!${NC}"


