#!/bin/bash

# Manual test script for notifications functionality
# This script helps verify that notifications are properly showing for upcoming events

set -e

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔔 Notifications Functionality Test${NC}"
echo "========================================"
echo ""

# Check if we're in the right directory
if [ ! -d "mobile" ]; then
    echo -e "${RED}❌ Error: mobile directory not found. Please run from project root.${NC}"
    exit 1
fi

cd mobile

echo -e "${YELLOW}📋 Testing Route Storage Utilities${NC}"
echo "----------------------------------------"
echo ""

# Test route storage by creating a test script
cat > /tmp/test-route-storage.mjs << 'EOF'
import AsyncStorage from '@react-native-async-storage/async-storage';

async function testRouteStorage() {
    console.log('Testing route storage functions...\n');
    
    try {
        // Test 1: Save route event IDs
        const testIds = ['event-1', 'event-2', 'event-3'];
        await AsyncStorage.setItem('current_route_event_ids', JSON.stringify(testIds));
        console.log('✅ Test 1: Saved route event IDs:', testIds);
        
        // Test 2: Get route event IDs
        const stored = await AsyncStorage.getItem('current_route_event_ids');
        const retrieved = stored ? JSON.parse(stored) : [];
        console.log('✅ Test 2: Retrieved route event IDs:', retrieved);
        
        // Test 3: Verify they match
        if (JSON.stringify(testIds) === JSON.stringify(retrieved)) {
            console.log('✅ Test 3: Route storage verification passed!');
        } else {
            console.log('❌ Test 3: Route storage verification failed!');
            console.log('   Expected:', testIds);
            console.log('   Got:', retrieved);
            return false;
        }
        
        // Test 4: Clear route event IDs
        await AsyncStorage.removeItem('current_route_event_ids');
        const cleared = await AsyncStorage.getItem('current_route_event_ids');
        if (!cleared) {
            console.log('✅ Test 4: Route storage cleared successfully!');
        } else {
            console.log('❌ Test 4: Route storage clear failed!');
            return false;
        }
        
        console.log('\n✅ All route storage tests passed!');
        return true;
    } catch (error) {
        console.error('❌ Error testing route storage:', error);
        return false;
    }
}

testRouteStorage().then(success => {
    process.exit(success ? 0 : 1);
}).catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
EOF

echo -e "${GREEN}✅ Route storage test script created${NC}"
echo ""

echo -e "${YELLOW}📱 Manual Testing Instructions${NC}"
echo "========================================"
echo ""
echo -e "${BLUE}Step 1: Start the Mobile App${NC}"
echo "   cd mobile"
echo "   npm start"
echo "   (Then press 'i' for iOS or 'a' for Android)"
echo ""
echo -e "${BLUE}Step 2: Add Events to Your Route${NC}"
echo "   1. Navigate to the 'Plan' tab"
echo "   2. Select some events by tapping on them"
echo "   3. Events should be saved automatically to your route"
echo "   4. You should see a checkmark or indicator on selected events"
echo ""
echo -e "${BLUE}Step 3: Check the Notifications Tab${NC}"
echo "   1. Navigate to the 'Notifications' tab"
echo "   2. You should see:"
echo "      • 'Upcoming (X)' header where X is the number of events"
echo "      • Each event card showing:"
echo "        - Event title"
echo "        - Notification time (e.g., 'Notification in 2 hours')"
echo "        - Event start time"
echo "        - 'View Event' button"
echo ""
echo -e "${BLUE}Step 4: Verify Notification Timing${NC}"
echo "   1. In the Notifications tab, you should see timing buttons:"
echo "      • 15 min"
echo "      • 30 min"
echo "      • 45 min"
echo "      • 60 min"
echo "   2. Tap different timing options"
echo "   3. The notification times should update for each event"
echo ""
echo -e "${BLUE}Step 5: Test Notification Scheduling (Physical Device Only)${NC}"
echo "   1. Run the app on a physical device (not simulator)"
echo "   2. Grant notification permissions when prompted"
echo "   3. Add events to your route"
echo "   4. Notifications should be scheduled automatically"
echo "   5. Check device notification settings to verify"
echo ""
echo ""
echo -e "${YELLOW}🔍 Code Verification Checklist${NC}"
echo "========================================"
echo ""
echo "Checking key files for notification functionality..."
echo ""

# Check if NotificationsScreen loads route events
if grep -q "getRouteEventIds" app/tabs/NotificationsScreen.tsx 2>/dev/null; then
    echo -e "${GREEN}✅ NotificationsScreen imports getRouteEventIds${NC}"
else
    echo -e "${RED}❌ NotificationsScreen missing getRouteEventIds import${NC}"
fi

# Check if useFocusEffect is used
if grep -q "useFocusEffect" app/tabs/NotificationsScreen.tsx 2>/dev/null; then
    echo -e "${GREEN}✅ NotificationsScreen uses useFocusEffect to reload route events${NC}"
else
    echo -e "${RED}❌ NotificationsScreen missing useFocusEffect${NC}"
fi

# Check if RoutePlanningScreen schedules notifications
if grep -q "scheduleEventNotifications" app/tabs/RoutePlanningScreen.tsx 2>/dev/null; then
    echo -e "${GREEN}✅ RoutePlanningScreen schedules notifications for route events${NC}"
else
    echo -e "${RED}❌ RoutePlanningScreen missing notification scheduling${NC}"
fi

# Check if routeStorage utilities exist
if [ -f "utils/routeStorage.ts" ]; then
    echo -e "${GREEN}✅ Route storage utilities exist${NC}"
    if grep -q "getRouteEventIds" utils/routeStorage.ts; then
        echo -e "${GREEN}✅ getRouteEventIds function exists${NC}"
    else
        echo -e "${RED}❌ getRouteEventIds function missing${NC}"
    fi
else
    echo -e "${RED}❌ Route storage utilities file missing${NC}"
fi

echo ""
echo -e "${YELLOW}📊 Expected Behavior Summary${NC}"
echo "========================================"
echo ""
echo "When you add events to your route:"
echo "  ✅ Events are saved to AsyncStorage"
echo "  ✅ Notifications are scheduled (on physical device)"
echo ""
echo "When you open the Notifications tab:"
echo "  ✅ Route events are loaded from AsyncStorage"
echo "  ✅ Only future events are shown in 'Upcoming'"
echo "  ✅ Past events are shown in 'History' (if any)"
echo "  ✅ Notification times are calculated correctly"
echo "  ✅ Events with notifications < 1 hour away are highlighted"
echo ""
echo ""
echo -e "${GREEN}✅ Test script completed!${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo "  1. Start the mobile app and follow the manual testing steps above"
echo "  2. Verify that events in your route appear in the notifications tab"
echo "  3. Test on a physical device to verify notification scheduling"
echo ""

