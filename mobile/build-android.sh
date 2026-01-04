#!/bin/bash

# Android Production Build Script
# This script will build the Android app with the Google Maps API key fix

cd "$(dirname "$0")"

echo "🚀 Starting Android production build..."
echo "📱 This will generate a new keystore if one doesn't exist"
echo ""

# Run the build command
# When prompted about keystore, it will use the default (generate new)
eas build --platform android --profile production

echo ""
echo "✅ Build process completed!"
echo "📥 Check the EAS dashboard for the download link"

