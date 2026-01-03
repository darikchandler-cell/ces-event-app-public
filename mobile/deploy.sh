#!/bin/bash

# Expo Deployment Script
# Run this script to deploy your app to Expo

set -e

echo "🚀 Starting Expo Deployment..."
echo ""

# Navigate to mobile directory
cd "$(dirname "$0")"

# Step 1: Login
echo "📱 Step 1: Logging in to Expo..."
eas login

# Step 2: Configure project
echo ""
echo "⚙️  Step 2: Configuring project..."
eas build:configure

# Step 3: Publish update
echo ""
echo "📤 Step 3: Publishing update..."
eas update --branch production --message "Launch Figma design"

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Your app is now live on Expo!"



