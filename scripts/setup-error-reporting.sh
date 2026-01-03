#!/bin/bash

# Setup Error Reporting Environment Variables
# This script helps set up GitHub token and Resend API key for error reporting

set -e

echo "🔧 Error Reporting Setup"
echo "========================"
echo ""

# Check if we're in the api directory
if [ ! -f "package.json" ] || [ ! -d "../api" ]; then
    echo "❌ Please run this script from the project root directory"
    exit 1
fi

cd api

# Check if Vercel is linked
if [ ! -d ".vercel" ]; then
    echo "📦 Linking Vercel project..."
    vercel link --yes
    echo ""
fi

echo "🔑 Setting up GitHub Token..."
echo "Enter your GitHub Personal Access Token (or press Enter to skip):"
read -s GITHUB_TOKEN

if [ -n "$GITHUB_TOKEN" ]; then
    echo "Adding GITHUB_TOKEN to Vercel..."
    echo "$GITHUB_TOKEN" | vercel env add GITHUB_TOKEN production
    echo "$GITHUB_TOKEN" | vercel env add GITHUB_TOKEN preview
    echo "$GITHUB_TOKEN" | vercel env add GITHUB_TOKEN development
    echo "✅ GitHub token added!"
else
    echo "⏭️  Skipping GitHub token setup"
fi

echo ""
echo "📧 Setting up Resend API Key..."
echo "Enter your Resend API Key (or press Enter to skip):"
read -s RESEND_KEY

if [ -n "$RESEND_KEY" ]; then
    echo "Adding RESEND_API_KEY to Vercel..."
    echo "$RESEND_KEY" | vercel env add RESEND_API_KEY production
    echo "$RESEND_KEY" | vercel env add RESEND_API_KEY preview
    echo "$RESEND_KEY" | vercel env add RESEND_API_KEY development
    echo "✅ Resend API key added!"
else
    echo "⏭️  Skipping Resend API key setup"
fi

echo ""
echo "📝 Optional: Set custom email address (defaults to darikchandler@gmail.com)"
echo "Enter email address (or press Enter to use default):"
read ERROR_EMAIL

if [ -n "$ERROR_EMAIL" ]; then
    echo "Adding ERROR_REPORT_EMAIL to Vercel..."
    echo "$ERROR_EMAIL" | vercel env add ERROR_REPORT_EMAIL production
    echo "$ERROR_EMAIL" | vercel env add ERROR_REPORT_EMAIL preview
    echo "$ERROR_EMAIL" | vercel env add ERROR_REPORT_EMAIL development
    echo "✅ Error report email set to: $ERROR_EMAIL"
else
    echo "✅ Using default email: darikchandler@gmail.com"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Deploy to production: cd api && vercel deploy --prod"
echo "2. Test error reporting by triggering an error"
echo ""
echo "For more details, see: ERROR_REPORTING_SETUP.md"







