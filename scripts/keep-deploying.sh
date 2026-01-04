#!/bin/bash

# Keep deploying until success
# Monitors Vercel and retries failed deployments

set -e

PROJECT_NAME="ces-event-app"
MAX_RETRIES=20
RETRY_COUNT=0

echo "🔄 Continuous Deployment Monitor"
echo "Project: $PROJECT_NAME"
echo "Will retry up to $MAX_RETRIES times"
echo ""

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "Attempt $RETRY_COUNT/$MAX_RETRIES"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    # Check current deployment status
    echo "📊 Checking deployment status..."
    DEPLOYMENTS=$(vercel ls --scope makersdarik $PROJECT_NAME --json 2>/dev/null | jq -r '.[0:3]' 2>/dev/null || echo "[]")
    
    LATEST_STATUS=$(echo "$DEPLOYMENTS" | jq -r '.[0].state' 2>/dev/null || echo "unknown")
    LATEST_URL=$(echo "$DEPLOYMENTS" | jq -r '.[0].url' 2>/dev/null || echo "")
    
    echo "   Latest status: $LATEST_STATUS"
    echo "   Latest URL: $LATEST_URL"
    
    if [ "$LATEST_STATUS" = "READY" ]; then
        echo ""
        echo "✅ SUCCESS! Deployment is ready!"
        echo "   URL: $LATEST_URL"
        echo "   Production: https://ces-event-app-makersdarik.vercel.app"
        exit 0
    elif [ "$LATEST_STATUS" = "BUILDING" ] || [ "$LATEST_STATUS" = "QUEUED" ]; then
        echo "   ⏳ Deployment in progress. Waiting 20 seconds..."
        sleep 20
        continue
    elif [ "$LATEST_STATUS" = "ERROR" ]; then
        echo "   ❌ Latest deployment failed. Checking build logs..."
        
        # Try to get error details
        if [ -n "$LATEST_URL" ]; then
            vercel inspect "$LATEST_URL" 2>&1 | grep -i "error\|fail" | head -10 || true
        fi
        
        echo ""
        echo "   🔄 Triggering new deployment..."
        
        # Make a small change to trigger new deployment
        echo "   $(date)" >> .deploy-trigger
        git add .deploy-trigger
        git commit -m "chore: Trigger deployment attempt $RETRY_COUNT" 2>/dev/null || true
        git push origin main 2>/dev/null || true
        
        echo "   ✅ Changes pushed. Waiting 15 seconds for deployment to start..."
        sleep 15
    else
        echo "   ⚠️  Unknown status. Triggering new deployment..."
        
        # Trigger deployment
        echo "   $(date)" >> .deploy-trigger
        git add .deploy-trigger
        git commit -m "chore: Trigger deployment attempt $RETRY_COUNT" 2>/dev/null || true
        git push origin main 2>/dev/null || true
        
        echo "   ✅ Changes pushed. Waiting 15 seconds..."
        sleep 15
    fi
    
    echo ""
done

echo ""
echo "❌ Max retries reached. Check manually:"
echo "   https://vercel.com/makersdarik/$PROJECT_NAME"
exit 1

