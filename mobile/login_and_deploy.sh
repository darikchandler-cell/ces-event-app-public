#!/bin/bash

# Automated Expo Login and Deployment
# This script will login and deploy your app

set -e

cd "$(dirname "$0")"

echo "🚀 Starting Expo Deployment..."
echo ""

# Login with provided credentials
echo "📱 Logging in to Expo..."
echo "makersdarik" | eas login --username makersdarik 2>&1 || {
    echo "⚠️  Interactive login required. Please run manually:"
    echo "   eas login"
    echo "   (Username: makersdarik)"
    echo "   (Email: darikchandler@gmail.com)"
    exit 1
}

# Configure project
echo ""
echo "⚙️  Configuring project..."
eas build:configure

# Publish update
echo ""
echo "📤 Publishing update..."
eas update --branch production --message "Launch Figma design"

echo ""
echo "✅ Deployment complete!"



