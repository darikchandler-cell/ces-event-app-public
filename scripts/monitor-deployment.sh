#!/bin/bash

# Monitor Vercel deployment and retry until success
# Usage: ./scripts/monitor-deployment.sh

set -e

PROJECT_NAME="ces-event-app"
MAX_ATTEMPTS=10
ATTEMPT=1

echo "🚀 Monitoring Vercel Deployment..."
echo "Project: $PROJECT_NAME"
echo ""

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Installing..."
    npm install -g vercel
fi

# Function to check deployment status
check_deployment() {
    echo "📊 Checking deployment status (Attempt $ATTEMPT/$MAX_ATTEMPTS)..."
    
    # Get latest deployment
    DEPLOYMENT=$(vercel ls --scope makersdarik $PROJECT_NAME --json 2>/dev/null | jq -r '.[0] | select(.name == "'$PROJECT_NAME'")' 2>/dev/null || echo "")
    
    if [ -z "$DEPLOYMENT" ]; then
        echo "⚠️  Could not get deployment info. Trying to deploy..."
        return 1
    fi
    
    STATUS=$(echo "$DEPLOYMENT" | jq -r '.state' 2>/dev/null || echo "unknown")
    URL=$(echo "$DEPLOYMENT" | jq -r '.url' 2>/dev/null || echo "")
    
    echo "   Status: $STATUS"
    echo "   URL: $URL"
    
    if [ "$STATUS" = "READY" ]; then
        echo ""
        echo "✅ Deployment successful!"
        echo "   URL: $URL"
        return 0
    elif [ "$STATUS" = "ERROR" ] || [ "$STATUS" = "CANCELED" ]; then
        echo ""
        echo "❌ Deployment failed with status: $STATUS"
        return 1
    else
        echo "   Deployment in progress..."
        return 2
    fi
}

# Function to trigger deployment
trigger_deployment() {
    echo ""
    echo "🔄 Triggering new deployment..."
    
    # Commit and push if there are changes
    if ! git diff --quiet || ! git diff --cached --quiet; then
        echo "   Committing changes..."
        git add -A
        git commit -m "fix: Fix deployment issues and syntax errors" || true
        git push origin main || true
        echo "   Changes pushed. Waiting for auto-deploy..."
        sleep 5
    else
        echo "   No changes to commit. Triggering manual deploy..."
        cd api
        vercel deploy --prod --yes 2>&1 | head -20
        cd ..
    fi
}

# Main loop
while [ $ATTEMPT -le $MAX_ATTEMPTS ]; do
    check_deployment
    RESULT=$?
    
    if [ $RESULT -eq 0 ]; then
        echo ""
        echo "✅ Deployment successful! Exiting."
        exit 0
    elif [ $RESULT -eq 1 ]; then
        echo ""
        echo "⚠️  Deployment failed or not found. Triggering new deployment..."
        trigger_deployment
        sleep 10
    else
        echo "   Waiting 15 seconds before next check..."
        sleep 15
    fi
    
    ATTEMPT=$((ATTEMPT + 1))
done

echo ""
echo "❌ Max attempts reached. Deployment may still be in progress."
echo "   Check manually: https://vercel.com/makersdarik/$PROJECT_NAME"
exit 1

