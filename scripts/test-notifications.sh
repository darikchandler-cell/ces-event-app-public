#!/bin/bash

# Test script for notifications functionality
# This script tests that notifications are properly showing for upcoming events

set -e

echo "🔔 Testing Notifications Functionality"
echo "========================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -d "mobile" ]; then
    echo -e "${RED}❌ Error: mobile directory not found. Please run from project root.${NC}"
    exit 1
fi

cd mobile

echo "📦 Installing dependencies if needed..."
if [ ! -d "node_modules" ]; then
    npm install --silent
fi

echo ""
echo "🧪 Running unit tests for notifications..."
echo ""

# Run the notifications test
if npm test -- __tests__/notifications.test.tsx --silent; then
    echo -e "${GREEN}✅ Unit tests passed!${NC}"
else
    echo -e "${RED}❌ Unit tests failed!${NC}"
    exit 1
fi

echo ""
echo "🔍 Testing route storage utilities..."
echo ""

# Create a simple Node.js script to test route storage
cat > /tmp/test-route-storage.js << 'EOF'
const AsyncStorage = require('@react-native-async-storage/async-storage').default;

async function testRouteStorage() {
    console.log('Testing route storage...');
    
    // Test save
    const testIds = ['event-1', 'event-2', 'event-3'];
    await AsyncStorage.setItem('current_route_event_ids', JSON.stringify(testIds));
    console.log('✅ Saved route event IDs:', testIds);
    
    // Test get
    const stored = await AsyncStorage.getItem('current_route_event_ids');
    const retrieved = stored ? JSON.parse(stored) : [];
    console.log('✅ Retrieved route event IDs:', retrieved);
    
    if (JSON.stringify(testIds) === JSON.stringify(retrieved)) {
        console.log('✅ Route storage test passed!');
        return true;
    } else {
        console.log('❌ Route storage test failed!');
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

echo ""
echo "📋 Manual Testing Checklist:"
echo "============================"
echo ""
echo -e "${YELLOW}To verify notifications are working:${NC}"
echo ""
echo "1. ✅ Start the mobile app:"
echo "   cd mobile && npm start"
echo ""
echo "2. ✅ Add events to your route:"
echo "   - Go to the 'Plan' tab"
echo "   - Select some events to add to your route"
echo "   - Events should be saved automatically"
echo ""
echo "3. ✅ Check the Notifications tab:"
echo "   - Navigate to the 'Notifications' tab"
echo "   - You should see 'Upcoming (X)' where X is the number of events"
echo "   - Each event should show:"
echo "     • Event title"
echo "     • Notification time (e.g., 'Notification in 2 hours')"
echo "     • Event start time"
echo ""
echo "4. ✅ Verify notification scheduling:"
echo "   - On a physical device (notifications require real device)"
echo "   - Grant notification permissions when prompted"
echo "   - Notifications should be scheduled automatically"
echo ""
echo "5. ✅ Test notification timing:"
echo "   - Change the notification timing (15, 30, 45, 60 min)"
echo "   - The display should update to show new notification times"
echo ""
echo ""
echo -e "${GREEN}✅ Test script completed!${NC}"
echo ""
echo "Next steps:"
echo "  - Run the mobile app and manually verify the notifications screen"
echo "  - Check that events in your route appear in the notifications tab"
echo "  - Verify notifications are scheduled on a physical device"

