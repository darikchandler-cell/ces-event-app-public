#!/bin/bash

# Build script for CES Event Navigator
set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🏗️  Building CES Event Navigator...${NC}"
echo ""

# Check for platform argument
PLATFORM=${1:-all}

if [ "$PLATFORM" != "all" ] && [ "$PLATFORM" != "ios" ] && [ "$PLATFORM" != "android" ]; then
    echo -e "${RED}❌ Invalid platform: $PLATFORM${NC}"
    echo "Usage: ./scripts/build.sh [ios|android|all]"
    exit 1
fi

# Build API
echo -e "${YELLOW}🔧 Building API...${NC}"
cd api
if [ -f "package.json" ]; then
    echo "  ✓ TypeScript compilation..."
    npx tsc --noEmit
    echo -e "${GREEN}  ✓ API build check passed${NC}"
else
    echo -e "${RED}  ❌ api/package.json not found${NC}"
fi
cd ..

# Build mobile app
echo ""
echo -e "${YELLOW}📱 Building mobile app...${NC}"
cd mobile

if [ ! -f "package.json" ]; then
    echo -e "${RED}  ❌ mobile/package.json not found${NC}"
    exit 1
fi

# Check for EAS CLI
if ! command -v eas &> /dev/null; then
    echo -e "${YELLOW}  ⚠️  EAS CLI not found, installing...${NC}"
    npm install -g eas-cli
fi

# Check if logged in
if ! eas whoami &> /dev/null; then
    echo -e "${YELLOW}  ⚠️  Not logged in to EAS, please run: eas login${NC}"
fi

# Build based on platform
if [ "$PLATFORM" = "ios" ] || [ "$PLATFORM" = "all" ]; then
    echo ""
    echo -e "${BLUE}  📱 Building iOS...${NC}"
    eas build --platform ios --profile production
fi

if [ "$PLATFORM" = "android" ] || [ "$PLATFORM" = "all" ]; then
    echo ""
    echo -e "${BLUE}  🤖 Building Android...${NC}"
    eas build --platform android --profile production
fi

cd ..

echo ""
echo -e "${GREEN}✅ Build complete!${NC}"


