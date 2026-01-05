#!/bin/bash

# Pre-deployment validation script
# Checks function count, vercel.json structure, and cron job paths
# Run before deploying to Vercel

set -e

echo "🔍 Running pre-deployment checks..."
echo ""

# Check if we're in the right directory
if [ ! -f "vercel.json" ]; then
  echo "❌ ERROR: vercel.json not found. Run this script from the project root."
  exit 1
fi

# Check function count
echo "📊 Checking serverless function count..."
cd api
if command -v tsx &> /dev/null; then
  npx tsx ../scripts/validate-vercel-limits.ts
else
  echo "⚠️  tsx not found, skipping function count validation"
  echo "   Install with: npm install -g tsx"
fi
cd ..

# Check vercel.json structure
echo ""
echo "📋 Validating vercel.json structure..."
if ! grep -q '"version": 2' vercel.json; then
  echo "⚠️  WARNING: vercel.json version not found or incorrect"
fi

# Check cron jobs
echo ""
echo "⏰ Validating cron job paths..."
CRON_COUNT=$(grep -c '"path":' vercel.json || echo "0")
echo "   Found $CRON_COUNT cron job(s)"

# Check for detect-changes cron path (should work with new consolidated endpoint)
if grep -q '/api/events/detect-changes' vercel.json; then
  echo "   ✅ detect-changes cron path found (will work with consolidated endpoint)"
fi

if grep -q '/api/calendar/sync' vercel.json; then
  echo "   ✅ calendar/sync cron path found"
fi

echo ""
echo "✅ Pre-deployment checks complete!"
echo ""

