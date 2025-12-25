# Figma Design Prompt: CES Event App - Mobile Navigation & Event Tracker

## App Overview

Design a mobile app (iOS & Android) for navigating Las Vegas events. Users register with email + access code, view events from a private Google Calendar, plan optimized routes, skip events, and get location-based suggestions. The app works offline and helps users efficiently navigate between events while avoiding traffic.

**Target Users**: Event attendees in Las Vegas who need to efficiently move between multiple events
**Primary Use Case**: Plan routes, skip unwanted events, find nearest events, avoid traffic

---

## Design Requirements

### Platform & Style
- **Platform**: iOS and Android (design for both, note platform-specific differences)
- **Style**: Modern, clean, minimal, professional
- **Theme**: Support both light and dark mode
- **Typography**: Clear hierarchy, readable at small sizes, time-sensitive info prominent

### Color Scheme - Las Vegas Strip Zones
Events are color-coded by Strip location:
- **North Strip**: Red (#E63946 or similar vibrant red)
- **Central Strip**: Blue (#457B9D or similar blue)
- **South Strip**: Green (#2A9D8F or similar teal/green)
- **Off-Strip**: Gray (#6C757D or similar medium gray)

### Key Design Principles
- **Time-sensitive**: Event times and countdowns are highly visible
- **One-handed use**: Important actions in thumb zone
- **Offline indicators**: Clear visual feedback when offline
- **User-specific**: Each user has their own routes and skipped events
- **Efficiency-focused**: Quick actions, minimal taps to complete tasks

---

## Complete Screen List

### Authentication & Onboarding

#### 1. Welcome/Onboarding Screen
- App logo and name
- Brief value proposition: "Navigate Las Vegas events efficiently"
- Key features highlight:
  - Route optimization
  - Skip unwanted events
  - Find nearest events
  - Offline support
- "Get Started" button
- Optional: Skip tutorial option

#### 2. Access Code Entry Screen
- Title: "Enter Access Code"
- Input field for access code (6-8 characters, uppercase)
- "Continue" button (disabled until code entered)
- Error state: "Invalid access code" (red text below input)
- Loading state: Spinner when validating
- Optional: "Already have an account? Sign in" link

#### 3. Email Registration Screen
- Title: "Create Account"
- Email input field
- "Create Account" button
- Error states:
  - Invalid email format
  - Email already exists (show "Sign in instead" option)
- Loading state during registration
- Privacy note: "We'll only use your email for account management"

#### 4. Email Sign In Screen
- Title: "Sign In"
- Email input field
- "Sign In" button
- "Don't have an account? Register" link
- Error state: "Email not found" or "Invalid credentials"
- Loading state during sign-in

#### 5. Permissions Request Screen
- Title: "Enable Permissions"
- Location permission:
  - Icon
  - Explanation: "We need your location to find nearby events and optimize routes"
  - "Allow Location" button
- Notifications permission:
  - Icon
  - Explanation: "Get notified 30 minutes before events start"
  - "Allow Notifications" button
- "Skip for now" option (can enable later in settings)

---

### Main App Screens

#### 6. Upcoming Events List (Home/Tab 1)
**Header:**
- "Upcoming Events" title
- Search icon (top right)
- Pull-to-refresh indicator

**Event Cards:**
Each card shows:
- **Left border**: Color-coded by Strip zone (Red/Blue/Green/Gray, 4px wide)
- **Event title**: Bold, large font
- **Location name**: Medium font, gray color
- **Time display**: 
  - "In 2 hours" (for future events)
  - "Starts at 3:00 PM" (for today's events)
  - "Tomorrow at 10:00 AM" (for future days)
- **Distance/time**: "0.8 miles • 15 min drive" (if location enabled)
- **Zone badge**: Small colored dot + text ("North Strip", "Central Strip", etc.)
- **Swipe actions**: 
  - Swipe left: "Skip" button (red)
  - Swipe right: "Add to Route" button (blue)

**Empty States:**
- "No upcoming events" message
- "Pull down to refresh" hint
- "Calendar sync in progress..." (first time loading)
- "No events found for selected filters"

**Offline Indicator:**
- Banner at top: "Offline - Showing cached events"
- Last sync time: "Last updated: 2:30 PM"

**Tab Bar (Bottom):**
- Events (active)
- Map
- Plan
- Notifications

#### 7. Search & Filter Screen
**Search Bar:**
- Prominent search input at top
- Real-time search results as user types
- Clear button (X) when text entered

**Filter Chips:**
- Date: "Today", "Tomorrow", "This Week", "All"
- Zone: "North Strip", "Central Strip", "South Strip", "Off-Strip"
- Time Range: "Morning", "Afternoon", "Evening", "All Day"

**Results List:**
- Same event card design as main list
- "No results found" empty state
- "Clear filters" button

#### 8. Event Detail Screen
**Header:**
- Back button
- "Event Details" title
- Share icon (optional)

**Content:**
- **Event title**: Large, bold
- **Event image** (if available from calendar):
  - Optional image/photo from event description
  - Placeholder if no image
- **Date & Time**: 
  - "Today, March 15"
  - "3:00 PM - 5:00 PM" (in user's local timezone)
  - Time zone indicator: "Local time" or timezone name
- **Location**: 
  - Location name (bold)
  - Full address
  - Map pin icon
  - "Get Directions" button
  - Mini map preview (optional, shows location on map)
- **Zone indicator**: Colored badge ("North Strip")
- **Description**: Full event description (if available)
  - Expandable if long text
  - Supports basic formatting (if from calendar)
- **Actions:**
  - "Add to Route" button (primary, blue)
  - "Skip Event" button (secondary, red outline)
  - "Set Notification" toggle with time picker (15/30/45/60 min before)

**Conflict Warning** (if applicable):
- Red warning banner: "⚠️ Conflicts with [Event Name] at [Location]"
- "View Conflict" button
- Shows both conflicting events side-by-side

#### 9. Map & Routes Screen (Tab 2)
**Map View:**
- Full-screen map
- **Event markers**: Color-coded pins by zone
  - Tap marker: Show event name in callout
  - Selected events: Larger, pulsing markers
- **Route lines**: Blue/purple line connecting selected events
- **Current location**: Blue dot with accuracy circle
- **Parking markers**: Green "P" icons for free parking locations
- **Parking waypoints**: Show parking stops along route with labels
- **Route segments**: Different colors for driving segments vs walking segments

**Bottom Sheet:**
- **Selected Events List**:
  - List of events in route order
  - Each shows: Event name, time, distance from previous
  - Drag handle to reorder
  - "Skip" button (X icon) on each
  - Checkbox to select/deselect
- **Route Summary**:
  - Total time: "2h 15m total"
  - Total distance: "8.5 miles"
  - Number of events: "5 events"
  - **Efficiency score**: "Optimized route saves 45 minutes" (if applicable)
  - **Parking stops**: "3 parking locations included"
- **Actions**:
  - "Optimize Route" button (primary)
  - "Clear Route" button (secondary)
  - "Start Navigation" button (opens Maps app)
- **Loading State** (during optimization):
  - Progress indicator: "Optimizing route..."
  - "Calculating best path" message
  - Estimated time remaining (if available)

**Floating Action Buttons:**
- "📍 Find Next Event" (bottom right, circular)
- "My Location" (center right, circular)

**Empty State:**
- "No events selected"
- "Tap events on map or add from list"

#### 10. Route Planning Screen (Tab 3)
**Header:**
- "Plan Your Route" title
- "Select Events" subtitle

**Event Selection:**
- List of all upcoming events
- Checkbox on each event card
- **Quick Actions**:
  - "Select All in North Strip"
  - "Select All in Central Strip"
  - "Select All in South Strip"
  - "Select All Today"
- Selected count: "3 events selected"

**Selected Events Preview:**
- Shows selected events in order
- "Optimize Route" button (primary, large)
- **Event Clustering Suggestion** (if applicable):
  - "💡 3 events in Central Strip can be grouped together"
  - "View cluster" button
- After optimization:
  - Shows optimized order
  - Total time and distance
  - **Efficiency indicator**: "Saves 45 minutes vs chronological order"
  - "View on Map" button
  - "Edit Route" button (to skip/remove events)
  - "Save Route" option (for future reference)

**Skip/Remove Events:**
- In route view, each event has:
  - "Skip" button (X icon)
  - When skipped: Event grayed out, strikethrough
  - "Re-optimize" button appears
- Skipped events list: "Skipped Events" section (collapsible)

**Conflict Detection:**
- Warning banner: "⚠️ 2 events conflict (opposite ends of strip)"
- "Resolve Conflicts" button
- Shows conflicting events with:
  - Time overlap indicator (visual timeline)
  - Distance between them ("45 min drive apart")
  - Travel time calculation
  - "Keep This One" buttons for each
  - "Find Alternative" button (shows nearby events in same zone/time)

#### 11. Notifications Screen (Tab 4)
**Tabs:**
- "Upcoming" (scheduled notifications)
- "History" (past notifications)

**Upcoming Notifications:**
- List of scheduled notifications
- Each card shows:
  - Event name
  - "In 25 minutes" countdown
  - Location
  - "View Event" button
  - "Cancel Notification" button

**Notification History:**
- Past notifications (last 30 days)
- Each shows:
  - Event name
  - "Sent 2 hours ago"
  - Read/unread indicator
  - "View Event" button

**Settings Icon** (top right):
- Opens notification preferences
- Time picker: 15/30/45/60 minutes before event
- Toggle for different notification types

**Empty States:**
- "No upcoming notifications"
- "No notification history"

#### 12. Settings/Preferences Screen
**Sections:**

**Account:**
- Email address (display only)
- "Sign Out" button

**Notifications:**
- "Notification Timing" slider/picker: 15/30/45/60 minutes
- Toggle: "Enable notifications"

**Location:**
- "Proximity Radius" slider: 1/3/5/10 miles
- "Location Services" toggle
- "Use Location for Routes" toggle

**Data:**
- "Clear Cached Events" button
- "Clear Notification History" button
- "Last Sync: 2:30 PM" (display)
- "Sync Now" button (manual sync trigger)
- Sync status: "Syncing...", "Last sync failed", "Up to date"

**Calendar:**
- "Calendar Sync Status" section
- Last sync time and status
- "Sync Now" button
- Error message if sync failed (with retry button)

**About:**
- App version
- Privacy Policy link
- Terms of Service link
- "Report Issue" or "Contact Support" (optional, if needed)

**Advanced (Optional):**
- "View Skipped Events" section (list of all skipped events with "Restore" option)
  - Shows all events user has skipped
  - Each event has "Restore" button to un-skip
  - Filter by date/zone
- "Saved Routes" section (if route saving is implemented)
  - List of saved routes with names
  - "Load Route" button
  - "Delete Route" option
- "Export Route" option (share route as text/image)
  - Share button generates shareable text or image
  - Includes: Event list, times, locations, total time/distance

---

## Special Feature Screens

#### 13. "Next Event Near Me" Feature
**Trigger:**
- Floating button on map: "📍 Find Next Event"
- Voice prompt button: "🎤 What's next near me?"

**Results Screen/Modal:**
- Can be a bottom sheet modal or full-screen overlay
- **Current Location**: Blue dot on map
- **Nearest Events List**:
  - Top 3-5 nearest events
  - Each card shows:
    - Distance: "0.8 miles away"
    - Time until start: "Starts in 1 hour"
    - Walking/driving time: "12 min walk" or "5 min drive"
    - Event name and location
    - "Navigate" button (one-tap)
- **Map View**: Shows user location and nearest events with distance lines
- **Filter**: Proximity radius selector (1/3/5/10 miles)

**Empty State:**
- "No events nearby"
- "Try increasing search radius"
- "Location permission denied" state (if location not available)
- "Enable location services" button

#### 14. Conflict Resolution Screen
**Header:**
- "Resolve Event Conflicts"
- Back button

**Conflict Display:**
- Shows 2 conflicting events side-by-side
- Each event card shows:
  - Event name
  - Time (highlighted if overlapping)
  - Location with map pin
  - Distance from current position
  - Travel time between events (if >30 min, highlighted)
- **Map Preview**: Shows both locations with route line

**Actions:**
- "Keep This One" button on each event
- "Find Alternative" button (shows nearby events in same zone)
- "Skip Both" option

**Conflict Details:**
- "These events overlap by 30 minutes"
- "Travel time: 45 minutes (opposite ends of strip)"

#### 15. Splash Screen
- App logo (centered)
- App name
- Loading spinner (during initial load)
- Version number (optional, bottom)
- Transitions to: Welcome screen (first launch) or Events list (if logged in)

#### 16. Offline Mode Indicators
**Throughout App:**
- **Banner**: "Offline - Showing cached events" (top of screen, yellow/orange)
- **Last Sync**: "Last updated: 2:30 PM" (small text)
- **Sync Status Icon**: Cloud with slash icon
- **Queued Actions**: "3 changes pending sync" (when offline actions queued)

**Sync Animation:**
- When coming back online: "Syncing..." spinner
- "Sync complete" toast notification
- "Sync failed" error with retry button

#### 17. Toast Notifications & Modals
**Toast Notifications:**
- Appear at top or bottom of screen
- Auto-dismiss after 3 seconds
- Manual dismiss (X button)
- Progress bar showing time remaining
- Stack multiple toasts (if needed)

**Confirmation Modals:**
- "Skip Event?" modal:
  - Event name and time
  - "Skip" button (red, destructive)
  - "Cancel" button
  - "Undo" option after skipping (if within 5 seconds)
- "Clear Route?" modal:
  - "This will remove all events from your route"
  - "Clear Route" button (red)
  - "Cancel" button
- "Sign Out?" modal:
  - "Are you sure you want to sign out?"
  - "Sign Out" button
  - "Cancel" button

#### 18. Error & Retry Screens
**Network Error:**
- Banner: "No internet connection"
- "Retry" button
- "Use offline mode" option

**Sync Error:**
- "Calendar sync failed"
- Error message: "Unable to sync events. Please try again."
- "Retry Sync" button
- "View cached events" option

**Geocoding Error:**
- Event shows location as text (no map marker)
- "Location not found on map" indicator
- Manual location entry option (if needed)

**Route Optimization Error:**
- "Unable to optimize route"
- "Use simple route" fallback button
- Shows events in chronological order instead

**Session Expired:**
- Modal: "Your session has expired"
- "Sign in again" button
- Auto-redirect to login screen

---

## UI Components Library

### Event Card Component
**Variants:**
- Default (list view)
- Selected (for route planning)
- Skipped (grayed out, strikethrough)
- Conflict (red border, warning icon)
- Compact (for map bottom sheet)

**States:**
- Normal
- Pressed
- Loading
- Error

### Color-Coded Zone Indicator
- Small colored dot (8px)
- Zone text ("North Strip", "Central Strip", etc.)
- Left border variant (4px wide, full height)

### Time Badge Component
- "In 2h" format
- "Starts at 3:00 PM" format
- "Tomorrow at 10:00 AM" format
- Color: Blue for upcoming, gray for past

### Map Marker Component
**Variants:**
- North Strip (Red pin)
- Central Strip (Blue pin)
- South Strip (Green pin)
- Off-Strip (Gray pin)
- Selected (Larger, pulsing)
- Current Location (Blue dot)

### Route Line Component
- Blue/purple line connecting events
- Directional arrows
- Distance labels (optional)

### Notification Card Component
- Scheduled notification variant
- History notification variant
- Read/unread states

### Toast/Notification Component
- Success toast (green, checkmark icon)
- Error toast (red, alert icon)
- Info toast (blue, info icon)
- Loading toast (spinner)
- Auto-dismiss with progress bar
- Manual dismiss button (X)

### Modal/Dialog Component
- Confirmation modal (skip event, clear route, sign out)
- Full-screen modal (conflict resolution, event clustering)
- Bottom sheet modal (route details, event quick actions)
- Backdrop overlay (semi-transparent)
- Close button (X or swipe down for bottom sheet)

### Button Styles
- **Primary**: Blue, filled, prominent
- **Secondary**: Gray outline
- **Danger**: Red (for skip/delete actions)
- **Text**: Link style
- **Floating Action**: Circular, prominent

### Input Fields
- Text input (email, access code)
- Search input (with clear button)
- Time picker (15/30/45/60 min selector)

### Loading States
- Spinner (for API calls)
- Skeleton screens (for content loading)
- Pull-to-refresh indicator
- Route optimization progress (with percentage if available)
- Calendar sync progress
- Geocoding progress (for multiple events)
- Initial app load (splash → skeleton → content)

### Empty States
- No events (first time, no calendar sync)
- No search results
- No routes
- No notifications
- Offline mode
- Location permission denied
- Calendar sync error
- Route optimization failed

### Error States
- Network error (with retry button)
- Sync error (with retry button)
- Geocoding failed (show location as text only)
- Route optimization failed (fallback to simple ordering)
- Invalid access code
- Session expired (redirect to login)
- Calendar sync failed (show cached data with error banner)

---

## User Flows to Design

### Flow 1: First Launch & Registration
1. Welcome screen → Access code entry → Email registration → Permissions → Events list

### Flow 2: View Event & Get Directions
1. Events list → Tap event → Event detail → "Get Directions" → Opens Maps app

### Flow 3: Build Route with Conflicts
1. Events list → Select multiple events → Route planning → See conflicts → Resolve conflicts → Optimize route → View on map

### Flow 4: Skip Events
1. Events list → Swipe left on event → "Skip" → Event removed from view → Route re-optimizes (if in route)

### Flow 5: Find Nearest Event
1. Map screen → Tap "Find Next Event" → See nearest events → Select one → Navigate

### Flow 6: Notification Flow
1. Background: Event starting soon → Notification received → Tap notification → Event detail screen

### Flow 7: Offline Usage
1. App offline → View cached events → Skip event (queued) → Build route (cached) → Come online → Auto-sync

### Flow 8: Conflict Resolution
1. Route planning → Conflict detected → Conflict screen → Choose event → Route updates

### Flow 9: Error Recovery
1. Network error → Error banner → "Retry" button → Success or show offline mode

### Flow 10: Session Management
1. Session expired → Modal → Redirect to login → Auto-fill email → Sign in

### Flow 11: Event Clustering
1. Route planning → See cluster suggestion → View cluster → Add all to route → Optimize

### Flow 12: View Skipped Events
1. Settings → "View Skipped Events" → See list → Restore event → Event reappears in main list

### Flow 13: Save/Load Route
1. Route planning → Optimize route → "Save Route" → Name route → Saved
2. Settings → "Saved Routes" → Select route → Load → Route appears in planning screen

---

## Interaction Details

### Gestures
- **Swipe left** on event card: Skip event
- **Swipe right** on event card: Add to route
- **Long press** on event: Context menu (directions, add to route, share)
- **Pull down**: Refresh events list
- **Pinch/zoom** on map: Standard map interactions
- **Drag** event in route list: Reorder events

### Animations
- **Route optimization**: Loading spinner → Results slide in
- **Event skip**: Card slides out, remaining events adjust
- **Map marker selection**: Pin grows and pulses
- **Bottom sheet**: Smooth slide up/down
- **Tab switching**: Smooth transition
- **Notification**: Slide in from top

### Feedback
- **Haptic feedback**: On skip, add to route, optimize
- **Toast notifications**: 
  - Success: "Event skipped", "Route optimized", "Syncing complete" (green)
  - Info: "Syncing...", "Optimizing route..." (blue)
  - Error: "Sync failed", "Network error" (red)
  - Auto-dismiss after 3 seconds (or manual dismiss)
- **Loading states**: Clear spinners, progress indicators
- **Error messages**: Inline errors, toast for network errors
- **Success states**: Checkmark animations, confirmation messages
- **Confirmation dialogs**: 
  - "Skip this event?" (with undo option)
  - "Clear entire route?" (destructive action)
  - "Sign out?" (confirmation)

---

## Accessibility Requirements

### Visual
- **Color contrast**: WCAG AA compliant (4.5:1 for text)
- **Text scaling**: Support Dynamic Type (iOS) / Font scaling (Android)
- **Touch targets**: Minimum 44x44pt for all interactive elements
- **Color independence**: Don't rely solely on color (use icons + color)

### Screen Reader
- **Labels**: All buttons, inputs, and interactive elements properly labeled
- **Descriptions**: Event cards, routes, notifications have descriptive labels
- **Navigation**: Logical tab order, proper heading hierarchy
- **Status updates**: Announce route optimization, sync status, errors

### Motor
- **Large touch targets**: All buttons easily tappable
- **Swipe alternatives**: Buttons for swipe actions (skip, add to route)
- **No time limits**: No auto-dismissing critical information

---

## Design Assets Needed

### Icons
- App icon (1024x1024) - iOS and Android variants
- Splash screen
- Map marker icons (4 color variants for zones)
- Parking icon (green "P")
- Notification icon
- Search icon
- Settings icon
- Location icon
- Sync/cloud icons (online/offline states)
- Conflict/warning icon
- Skip/remove icon (X)
- Retry/refresh icon
- Error/alert icon
- Efficiency/savings icon (for route optimization)
- Cluster/group icon (for event clustering)
- Parking waypoint icon

### Images
- App Store screenshots:
  - iOS: 6.5" display (iPhone 14 Pro Max)
  - iOS: 5.5" display (iPhone 8 Plus)
  - Android: Phone (various sizes)
  - Feature screenshots for App Store listing

### Branding
- App name: "CES Event Navigator" (or your preferred name)
- Tagline: "Navigate Las Vegas events efficiently"
- Color palette: Primary (blue), Secondary (strip zone colors), Accent (red for skip)

---

## Technical Design Notes

### Time Display
- **All times in user's local timezone** (automatic conversion)
- Format: "3:00 PM" (12-hour) or "15:00" (24-hour based on device settings)
- Relative time: "In 2 hours", "Starts in 30 minutes"
- Date: "Today", "Tomorrow", "March 15"

### Offline Indicators
- **Banner**: Yellow/orange, non-intrusive, dismissible
- **Icons**: Cloud with slash, sync spinner
- **Status text**: "Offline", "Syncing...", "Last updated: [time]"

### User-Specific Data
- **Routes**: Each user sees only their routes
- **Skipped events**: User-specific, persistent across sessions
- **Preferences**: Notification timing, proximity radius per user

### Color Coding System
- **Consistent**: Same color for same zone throughout app
- **Visual hierarchy**: Zone color is accent, not dominant
- **Accessibility**: Color + text label for zone identification

---

## Deliverables Checklist

- [ ] All 18+ screens designed
- [ ] Component library with all variants
- [ ] User flow diagrams
- [ ] Design system (colors, typography, spacing)
- [ ] Interactive prototype (basic click-through)
- [ ] App icon (1024x1024)
- [ ] Splash screen
- [ ] App Store screenshots
- [ ] Dark mode variants
- [ ] Responsive layouts (different screen sizes)
- [ ] Export assets for development (icons, images)
- [ ] Toast notification designs
- [ ] Modal/dialog designs
- [ ] Error state designs
- [ ] Loading state designs
- [ ] Success state animations

---

## Design Review Notes

**Key Priorities:**
1. Time-sensitive information is highly visible
2. Quick actions (skip, add to route) are easily accessible
3. Offline mode is clearly indicated
4. User-specific data is clearly separated
5. Route optimization results are clear and actionable
6. Conflict resolution is intuitive
7. "Next event near me" is prominent and easy to use

**Designer Questions to Consider:**
- How to show route optimization in progress?
- Best way to display overlapping events?
- How to indicate skipped events without cluttering?
- Optimal placement for "Find Next Event" button?
- Best conflict resolution UI pattern?
- How to show parking waypoints on route?
- Best way to display efficiency score/savings?
- How to show event clustering suggestions?
- Error state design (retry, fallback options)?
- Session expiration handling?
- Should "Next Event Near Me" be a modal or full screen?
- How to display event images from calendar (if available)?
- Best way to show saved routes list?

---

**End of Design Prompt**

This prompt covers all features, screens, and interactions needed for the CES Event App. The designer should create a complete, production-ready design system that can be handed off for development.

