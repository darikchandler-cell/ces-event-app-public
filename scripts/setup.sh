#!/bin/bash

# Setup script for CES Event Navigator
set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔧 Setting up CES Event Navigator...${NC}"
echo ""

# Check Node.js version
echo -e "${YELLOW}Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js 18+ required. Current: $(node -v)${NC}"
    exit 1
fi
echo -e "${GREEN}  ✓ Node.js $(node -v)${NC}"

# Check for required tools
echo ""
echo -e "${YELLOW}Checking required tools...${NC}"

# Check Expo CLI
if ! command -v expo &> /dev/null; then
    echo -e "${YELLOW}  ⚠️  Expo CLI not found, installing...${NC}"
    npm install -g expo-cli
fi
echo -e "${GREEN}  ✓ Expo CLI installed${NC}"

# Check Vercel CLI
if ! command -v vercel &> /dev/null; then
    echo -e "${YELLOW}  ⚠️  Vercel CLI not found${NC}"
    echo "     Install with: npm install -g vercel"
else
    echo -e "${GREEN}  ✓ Vercel CLI installed${NC}"
fi

# Check Neon CLI
if ! command -v neon &> /dev/null; then
    echo -e "${YELLOW}  ⚠️  Neon CLI not found${NC}"
    echo "     Install with: brew install neon (macOS) or npm install -g neon-cli"
else
    echo -e "${GREEN}  ✓ Neon CLI installed${NC}"
fi

# Install mobile dependencies
echo ""
echo -e "${YELLOW}📱 Installing mobile dependencies...${NC}"
cd mobile
if [ -f "package.json" ]; then
    npm install
    echo -e "${GREEN}  ✓ Mobile dependencies installed${NC}"
else
    echo -e "${RED}  ❌ mobile/package.json not found${NC}"
fi
cd ..

# Install API dependencies
echo ""
echo -e "${YELLOW}🔧 Installing API dependencies...${NC}"
cd api
if [ -f "package.json" ]; then
    npm install
    echo -e "${GREEN}  ✓ API dependencies installed${NC}"
else
    echo -e "${RED}  ❌ api/package.json not found${NC}"
fi
cd ..

# Create logs directory
mkdir -p logs

# Create .env.example files if they don't exist
echo ""
echo -e "${YELLOW}📝 Creating .env.example files...${NC}"

if [ ! -f "mobile/.env.example" ]; then
    cat > mobile/.env.example << EOF
EXPO_PUBLIC_API_URL=http://localhost:3000/api
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_google_places_api_key
EXPO_PUBLIC_GOOGLE_ANALYTICS_ID=your_google_analytics_id
EOF
    echo -e "${GREEN}  ✓ Created mobile/.env.example${NC}"
fi

if [ ! -f "api/.env.example" ]; then
    cat > api/.env.example << EOF
NEON_DATABASE_URL=postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requireser:password@host/database
JWT_SECRET=your_jwt_secret_key
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
GOOGLE_CALENDAR_SERVICE_ACCOUNT={"type":"service_account",...}
GOOGLE_CALENDAR_ID=your_calendar_id@group.calendar.google.com
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_PLACES_API_KEY=your_google_places_api_key
EOF
    echo -e "${GREEN}  ✓ Created api/.env.example${NC}"
fi

echo ""
echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Copy .env.example files to .env and fill in your values"
echo "  2. Set up Neon database: neon auth && neon projects create"
echo "  3. Run database migrations: neon migrations apply database/migrations/001_initial_schema.sql"
echo "  4. Start development: ./scripts/start.sh"


