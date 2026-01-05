#!/bin/bash

# Verify Production Deployment Configuration
# This script checks that Vercel is correctly configured for production deployments

set -e

PROJECT_NAME="ces-event-app"
PRODUCTION_URL="https://go.thecesbible.com"
PRODUCTION_BRANCH="main"

echo "🔍 Verifying Production Deployment Configuration"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check current branch
echo "1️⃣ Checking Git Branch..."
CURRENT_BRANCH=$(git branch --show-current)
if [ "$CURRENT_BRANCH" = "$PRODUCTION_BRANCH" ]; then
    echo "   ✅ Current branch: $CURRENT_BRANCH (correct)"
else
    echo "   ⚠️  Current branch: $CURRENT_BRANCH (expected: $PRODUCTION_BRANCH)"
fi
echo ""

# Check latest production deployment
echo "2️⃣ Checking Latest Production Deployment..."
LATEST_DEPLOYMENT=$(vercel ls --prod 2>&1 | grep "● Ready" | head -1)
if [ -n "$LATEST_DEPLOYMENT" ]; then
    echo "   ✅ Latest production deployment found"
    echo "   $LATEST_DEPLOYMENT"
else
    echo "   ❌ No ready production deployment found"
fi
echo ""

# Check deployment environment
echo "3️⃣ Verifying Deployment Environment..."
DEPLOYMENTS=$(vercel ls --prod 2>&1 | head -5)
if echo "$DEPLOYMENTS" | grep -q "Production"; then
    echo "   ✅ Deployments are marked as Production"
else
    echo "   ⚠️  Warning: Some deployments may not be marked as Production"
fi
echo ""

# Check production domain
echo "4️⃣ Testing Production Domain..."
if curl -s -o /dev/null -w "%{http_code}" "$PRODUCTION_URL/api/calendar/diagnostic" | grep -q "200"; then
    echo "   ✅ Production domain is accessible: $PRODUCTION_URL"
    EVENTS=$(curl -s "$PRODUCTION_URL/api/calendar/diagnostic" | grep -o '"totalEvents":[0-9]*' | cut -d: -f2)
    if [ -n "$EVENTS" ]; then
        echo "   ✅ API is working: $EVENTS events found"
    else
        echo "   ⚠️  API responded but couldn't parse event count"
    fi
else
    echo "   ❌ Production domain is not accessible: $PRODUCTION_URL"
fi
echo ""

# Check environment variables
echo "5️⃣ Checking Production Environment Variables..."
REQUIRED_VARS=(
    "GOOGLE_CALENDAR_ID"
    "GOOGLE_CALENDAR_ID_2"
    "GOOGLE_CALENDAR_SERVICE_ACCOUNT"
    "NEON_DATABASE_URL"
    "JWT_SECRET"
    "JWT_REFRESH_SECRET"
    "GOOGLE_MAPS_API_KEY"
    "GOOGLE_PLACES_API_KEY"
)

MISSING_VARS=()
for VAR in "${REQUIRED_VARS[@]}"; do
    if vercel env ls production 2>&1 | grep -q "$VAR"; then
        echo "   ✅ $VAR is set"
    else
        echo "   ❌ $VAR is missing"
        MISSING_VARS+=("$VAR")
    fi
done

if [ ${#MISSING_VARS[@]} -eq 0 ]; then
    echo "   ✅ All required environment variables are set"
else
    echo "   ⚠️  Missing variables: ${MISSING_VARS[*]}"
fi
echo ""

# Check project configuration
echo "6️⃣ Verifying Project Configuration..."
if [ -f ".vercel/project.json" ]; then
    PROJECT_ID=$(cat .vercel/project.json | grep -o '"projectId":"[^"]*"' | cut -d'"' -f4)
    if [ "$PROJECT_ID" = "prj_D1dtEWmvueWYjzphrIooGaAORwBz" ]; then
        echo "   ✅ Project ID matches: $PROJECT_ID"
    else
        echo "   ⚠️  Project ID mismatch: $PROJECT_ID"
    fi
else
    echo "   ⚠️  .vercel/project.json not found"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Production Branch: $PRODUCTION_BRANCH"
echo "Production URL: $PRODUCTION_URL"
echo "Current Branch: $CURRENT_BRANCH"
echo ""

if [ "$CURRENT_BRANCH" = "$PRODUCTION_BRANCH" ] && [ ${#MISSING_VARS[@]} -eq 0 ]; then
    echo "✅ Production deployment configuration is correct!"
    exit 0
else
    echo "⚠️  Some issues found. Please review the output above."
    exit 1
fi

