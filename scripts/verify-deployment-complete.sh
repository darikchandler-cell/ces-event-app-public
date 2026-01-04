#!/bin/bash

# Complete verification script - doesn't stop until deployment is LIVE and 160+ events confirmed
# Usage: ./scripts/verify-deployment-complete.sh

set -e

PROJECT_NAME="ces-event-app"
API_URL="https://ces-event-app-makersdarik.vercel.app/api"
MAX_DEPLOYMENT_ATTEMPTS=50
MAX_VERIFICATION_ATTEMPTS=20
DEPLOYMENT_ATTEMPT=0
VERIFICATION_ATTEMPT=0

echo "🚀 COMPLETE DEPLOYMENT VERIFICATION"
echo "===================================="
echo "Project: $PROJECT_NAME"
echo "API URL: $API_URL"
echo "Target: 160+ events confirmed"
echo ""

# Function to check deployment status
check_deployment_status() {
    DEPLOYMENT=$(vercel ls --scope makersdarik $PROJECT_NAME --json 2>/dev/null | jq -r '.[0]' 2>/dev/null || echo "{}")
    STATUS=$(echo "$DEPLOYMENT" | jq -r '.state // "unknown"' 2>/dev/null)
    URL=$(echo "$DEPLOYMENT" | jq -r '.url // ""' 2>/dev/null)
    CREATED=$(echo "$DEPLOYMENT" | jq -r '.created // 0' 2>/dev/null)
    
    echo "$STATUS|$URL|$CREATED"
}

# Function to trigger new deployment
trigger_deployment() {
    echo "   🔄 Triggering new deployment..."
    echo "$(date) - Deployment attempt $DEPLOYMENT_ATTEMPT" >> .deploy-trigger
    git add .deploy-trigger 2>/dev/null
    git commit -m "chore: Trigger deployment verification attempt $DEPLOYMENT_ATTEMPT" 2>/dev/null || true
    git push origin main 2>/dev/null || true
    echo "   ✅ Changes pushed. Waiting 20 seconds for deployment to start..."
    sleep 20
}

# Function to test API endpoint
test_api_endpoint() {
    ENDPOINT=$1
    echo "   Testing: $ENDPOINT"
    
    RESPONSE=$(curl -s -w "\n%{http_code}" "$API_URL$ENDPOINT" 2>/dev/null || echo "error|000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -1)
    BODY=$(echo "$RESPONSE" | head -n -1)
    
    if [ "$HTTP_CODE" = "200" ]; then
        echo "   ✅ HTTP 200 OK"
        echo "$BODY"
        return 0
    else
        echo "   ❌ HTTP $HTTP_CODE"
        echo "$BODY" | head -5
        return 1
    fi
}

# Function to verify event counts
verify_event_counts() {
    echo ""
    echo "📊 VERIFYING EVENT COUNTS..."
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    # Test stats endpoint (no auth required)
    echo "1. Testing /calendar/stats endpoint..."
    STATS_RESPONSE=$(test_api_endpoint "/calendar/stats")
    if [ $? -eq 0 ]; then
        TOTAL=$(echo "$STATS_RESPONSE" | jq -r '.total // 0' 2>/dev/null || echo "0")
        if [ "$TOTAL" != "null" ] && [ "$TOTAL" != "" ] && [ "$TOTAL" -gt 0 ]; then
            echo "   ✅ Database has $TOTAL events"
            if [ "$TOTAL" -ge 160 ]; then
                echo "   ✅✅ CONFIRMED: 160+ events in database!"
                return 0
            else
                echo "   ⚠️  Only $TOTAL events (expected 160+)"
                return 1
            fi
        else
            echo "   ❌ Could not parse total from stats"
            return 1
        fi
    else
        echo "   ❌ Stats endpoint failed"
        return 1
    fi
}

# Function to verify compare-counts endpoint
verify_compare_endpoint() {
    echo ""
    echo "2. Testing /calendar/compare-counts endpoint..."
    COMPARE_RESPONSE=$(test_api_endpoint "/calendar/compare-counts")
    if [ $? -eq 0 ]; then
        DB_COUNT=$(echo "$COMPARE_RESPONSE" | jq -r '.database.count // 0' 2>/dev/null || echo "0")
        GOOGLE_COUNT=$(echo "$COMPARE_RESPONSE" | jq -r '.googleCalendar.count // 0' 2>/dev/null || echo "0")
        STATUS=$(echo "$COMPARE_RESPONSE" | jq -r '.comparison.status // "unknown"' 2>/dev/null)
        
        echo "   Database count: $DB_COUNT"
        echo "   Google Calendar count: $GOOGLE_COUNT"
        echo "   Status: $STATUS"
        
        if [ "$DB_COUNT" != "null" ] && [ "$DB_COUNT" != "" ] && [ "$DB_COUNT" -ge 160 ]; then
            echo "   ✅✅ CONFIRMED: 160+ events via compare endpoint!"
            return 0
        else
            echo "   ⚠️  Only $DB_COUNT events (expected 160+)"
            return 1
        fi
    else
        echo "   ❌ Compare endpoint failed (may need auth or still deploying)"
        return 1
    fi
}

# Phase 1: Wait for deployment to be READY
echo "PHASE 1: DEPLOYMENT STATUS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

while [ $DEPLOYMENT_ATTEMPT -lt $MAX_DEPLOYMENT_ATTEMPTS ]; do
    DEPLOYMENT_ATTEMPT=$((DEPLOYMENT_ATTEMPT + 1))
    
    RESULT=$(check_deployment_status)
    STATUS=$(echo "$RESULT" | cut -d'|' -f1)
    URL=$(echo "$RESULT" | cut -d'|' -f2)
    
    echo "[$DEPLOYMENT_ATTEMPT/$MAX_DEPLOYMENT_ATTEMPTS] Status: $STATUS"
    
    if [ "$STATUS" = "READY" ]; then
        echo ""
        echo "✅ DEPLOYMENT READY!"
        echo "   URL: $URL"
        echo "   Production: https://ces-event-app-makersdarik.vercel.app"
        echo ""
        break
    elif [ "$STATUS" = "ERROR" ] || [ "$STATUS" = "CANCELED" ]; then
        echo "   ❌ Deployment failed. Retrying..."
        trigger_deployment
    elif [ "$STATUS" = "BUILDING" ] || [ "$STATUS" = "QUEUED" ]; then
        echo "   ⏳ Deployment in progress. Waiting 15 seconds..."
        sleep 15
    else
        echo "   ⚠️  Unknown status. Waiting 10 seconds..."
        sleep 10
    fi
done

if [ "$STATUS" != "READY" ]; then
    echo ""
    echo "❌ Deployment did not become READY after $MAX_DEPLOYMENT_ATTEMPTS attempts"
    echo "   Check manually: https://vercel.com/makersdarik/$PROJECT_NAME"
    exit 1
fi

# Phase 2: Verify API is responding
echo ""
echo "PHASE 2: API VERIFICATION"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Waiting 10 seconds for API to be fully ready..."
sleep 10

while [ $VERIFICATION_ATTEMPT -lt $MAX_VERIFICATION_ATTEMPTS ]; do
    VERIFICATION_ATTEMPT=$((VERIFICATION_ATTEMPT + 1))
    
    echo ""
    echo "[Verification Attempt $VERIFICATION_ATTEMPT/$MAX_VERIFICATION_ATTEMPTS]"
    
    # Test basic API health
    echo "Testing API health..."
    HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/calendar/stats" 2>/dev/null || echo "000")
    
    if [ "$HEALTH" = "200" ]; then
        echo "   ✅ API is responding (HTTP 200)"
        
        # Verify event counts
        if verify_event_counts; then
            echo ""
            echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
            echo "✅✅✅ VERIFICATION COMPLETE! ✅✅✅"
            echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
            echo ""
            echo "✅ Deployment: LIVE"
            echo "✅ API: Responding"
            echo "✅ Events: 160+ confirmed"
            echo ""
            echo "Production URL: https://ces-event-app-makersdarik.vercel.app"
            echo "API Base: $API_URL"
            echo ""
            exit 0
        else
            echo "   ⚠️  Event count verification failed. Retrying in 15 seconds..."
            sleep 15
        fi
    else
        echo "   ⚠️  API not ready yet (HTTP $HEALTH). Waiting 15 seconds..."
        sleep 15
    fi
done

echo ""
echo "❌ Verification did not complete after $MAX_VERIFICATION_ATTEMPTS attempts"
echo "   Deployment may be ready but API needs more time"
echo "   Check manually: $API_URL/calendar/stats"
exit 1

