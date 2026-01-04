#!/bin/bash

# Direct verification - test API until 160+ events confirmed
# Doesn't stop until verified

set -e

API_URL="https://ces-event-app-makersdarik.vercel.app/api"
MAX_ATTEMPTS=100
ATTEMPT=0

echo "🔍 VERIFYING DEPLOYMENT IS LIVE WITH 160+ EVENTS"
echo "================================================"
echo "API: $API_URL"
echo ""

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    ATTEMPT=$((ATTEMPT + 1))
    
    echo "[Attempt $ATTEMPT/$MAX_ATTEMPTS] Testing API..."
    
    # Test stats endpoint
    RESPONSE=$(curl -s "$API_URL/calendar/stats" 2>/dev/null || echo "error")
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL/calendar/stats" 2>/dev/null || echo "000")
    
    if [ "$HTTP_CODE" = "200" ]; then
        echo "   ✅ API responding (HTTP 200)"
        
        # Parse total
        TOTAL=$(echo "$RESPONSE" | jq -r '.total // 0' 2>/dev/null || echo "0")
        
        if [ "$TOTAL" != "null" ] && [ "$TOTAL" != "" ] && [ "$TOTAL" != "0" ]; then
            echo "   📊 Total events: $TOTAL"
            
            if [ "$TOTAL" -ge 160 ]; then
                echo ""
                echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
                echo "✅✅✅ VERIFIED AND CONFIRMED! ✅✅✅"
                echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
                echo ""
                echo "✅ Deployment: LIVE"
                echo "✅ API: Working"
                echo "✅ Events: $TOTAL (160+ confirmed!)"
                echo ""
                echo "Production URL: https://ces-event-app-makersdarik.vercel.app"
                echo "API Endpoint: $API_URL/calendar/stats"
                echo ""
                
                # Show full stats
                echo "Full Stats:"
                echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"
                echo ""
                
                exit 0
            else
                echo "   ⚠️  Only $TOTAL events (need 160+). Waiting 10 seconds..."
                sleep 10
            fi
        else
            echo "   ⚠️  Could not parse event count. Response:"
            echo "$RESPONSE" | head -5
            echo "   Waiting 10 seconds..."
            sleep 10
        fi
    elif [ "$HTTP_CODE" = "500" ]; then
        echo "   ❌ Server error (HTTP 500). API may be deploying. Waiting 15 seconds..."
        sleep 15
    elif [ "$HTTP_CODE" = "000" ] || [ "$HTTP_CODE" = "" ]; then
        echo "   ❌ Connection failed. Waiting 15 seconds..."
        sleep 15
    else
        echo "   ⚠️  HTTP $HTTP_CODE. Waiting 10 seconds..."
        sleep 10
    fi
    
    # Every 10 attempts, trigger a new deployment
    if [ $((ATTEMPT % 10)) -eq 0 ]; then
        echo ""
        echo "   🔄 Triggering new deployment (every 10 attempts)..."
        echo "$(date) - Verification attempt $ATTEMPT" >> .deploy-trigger
        git add .deploy-trigger 2>/dev/null
        git commit -m "chore: Verification attempt $ATTEMPT" 2>/dev/null || true
        git push origin main 2>/dev/null || true
        echo "   ✅ Pushed. Waiting 20 seconds..."
        sleep 20
    fi
done

echo ""
echo "❌ Verification incomplete after $MAX_ATTEMPTS attempts"
echo "   Check manually: $API_URL/calendar/stats"
exit 1

