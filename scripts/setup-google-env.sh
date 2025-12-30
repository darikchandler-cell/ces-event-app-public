#!/bin/bash
# Setup Google Cloud environment variables for Vercel
# Run this script after sharing your calendar with the service account

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SERVICE_ACCOUNT_FILE="$PROJECT_ROOT/config/secrets/ces-calendar-service-account.json"

echo "🔧 Setting up Google Cloud environment variables for Vercel..."
echo ""

# Check if service account file exists
if [ ! -f "$SERVICE_ACCOUNT_FILE" ]; then
    echo "❌ Error: Service account file not found at $SERVICE_ACCOUNT_FILE"
    exit 1
fi

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo "❌ Error: jq is required but not installed. Install with: brew install jq"
    exit 1
fi

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Error: Vercel CLI is required but not installed. Install with: npm i -g vercel"
    exit 1
fi

# Minify service account JSON
SERVICE_ACCOUNT_JSON=$(cat "$SERVICE_ACCOUNT_FILE" | jq -c .)

# API Key
MAPS_API_KEY="REDACTED_GOOGLE_API_KEY"

echo "📋 Ready to set up environment variables:"
echo ""
echo "1. GOOGLE_CALENDAR_SERVICE_ACCOUNT (minified JSON)"
echo "2. GOOGLE_CALENDAR_ID (you'll need to provide this)"
echo "3. GOOGLE_MAPS_API_KEY: $MAPS_API_KEY"
echo "4. GOOGLE_PLACES_API_KEY: $MAPS_API_KEY"
echo ""

read -p "Enter your Google Calendar ID (e.g., your-email@gmail.com or calendar-id@group.calendar.google.com): " CALENDAR_ID

if [ -z "$CALENDAR_ID" ]; then
    echo "❌ Error: Calendar ID is required"
    exit 1
fi

echo ""
echo "🚀 Setting up environment variables for production..."
echo ""

# Set service account
echo "Setting GOOGLE_CALENDAR_SERVICE_ACCOUNT..."
echo "$SERVICE_ACCOUNT_JSON" | vercel env add GOOGLE_CALENDAR_SERVICE_ACCOUNT production

# Set calendar ID
echo "Setting GOOGLE_CALENDAR_ID..."
echo "$CALENDAR_ID" | vercel env add GOOGLE_CALENDAR_ID production

# Set Maps API key
echo "Setting GOOGLE_MAPS_API_KEY..."
echo "$MAPS_API_KEY" | vercel env add GOOGLE_MAPS_API_KEY production

# Set Places API key
echo "Setting GOOGLE_PLACES_API_KEY..."
echo "$MAPS_API_KEY" | vercel env add GOOGLE_PLACES_API_KEY production

echo ""
echo "✅ Environment variables set for production!"
echo ""
echo "💡 To set up for preview/development environments, run:"
echo "   vercel env add GOOGLE_CALENDAR_SERVICE_ACCOUNT preview"
echo "   vercel env add GOOGLE_CALENDAR_ID preview"
echo "   vercel env add GOOGLE_MAPS_API_KEY preview"
echo "   vercel env add GOOGLE_PLACES_API_KEY preview"
echo ""
echo "📝 Don't forget to share your calendar with:"
echo "   ces-calendar-sync@ces-navigator.iam.gserviceaccount.com"
echo ""


