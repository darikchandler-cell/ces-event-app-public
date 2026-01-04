# Timezone Conflict Fixes

## Summary

Fixed timezone conflicts throughout the application to ensure consistent handling of event dates and times. All events are in Pacific Time (America/Los_Angeles).

## Changes Made

### 1. Database Migration (`database/migrations/004_fix_timezone_support.sql`)

- **Changed**: `TIMESTAMP` → `TIMESTAMPTZ` for `events.start_time` and `events.end_time`
- **Why**: `TIMESTAMPTZ` stores timezone information, preventing ambiguity
- **Impact**: Existing timestamps are converted assuming they were in UTC

### 2. Timezone Utility Functions (`api/utils/timezone.ts`)

Created utility functions for consistent timezone handling:

- `formatDateForGoogleCalendar(date: Date)`: Formats dates in Pacific timezone for Google Calendar API
- `parseGoogleCalendarDate(dateString: string, timezone?: string)`: Parses dates from Google Calendar API with proper timezone handling
- `toISOStringForAPI(date: Date)`: Converts dates to ISO 8601 strings for API responses
- `getEventTimezone()`: Returns the event timezone constant ('America/Los_Angeles')

### 3. Event Creation Handler (`api/calendar/[action].ts`)

**Fixed**: Event creation now properly formats dates in Pacific timezone

**Before**:
```typescript
start: {
  dateTime: startDate.toISOString(), // UTC time
  timeZone: 'America/Los_Angeles',    // But declared as Pacific
}
```

**After**:
```typescript
start: {
  dateTime: formatDateForGoogleCalendar(startDate), // Pacific time
  timeZone: getEventTimezone(),                      // Pacific timezone
}
```

### 4. Sync Handler (`api/calendar/[action].ts`)

**Fixed**: Properly parses dates from Google Calendar API with timezone awareness

**Before**:
```typescript
const startDate = new Date(startTime); // May lose timezone context
```

**After**:
```typescript
startDate = parseGoogleCalendarDate(startTime, event.start?.timeZone);
```

### 5. API Response Handler (`api/calendar/[action].ts`)

**Fixed**: Returns ISO 8601 strings (UTC) for consistent client parsing

**Before**:
```typescript
startTime: event.start_time, // Raw database timestamp
```

**After**:
```typescript
startTime: toISOStringForAPI(event.start_time), // ISO 8601 string
```

### 6. Mobile App (`mobile/hooks/useEvents.ts`)

**Updated**: Added comments clarifying timezone handling

- API returns ISO 8601 strings (UTC)
- JavaScript `Date.parse()` handles ISO 8601 correctly
- Dates are stored internally as UTC but represent events in Pacific timezone
- Display formatting can use Pacific timezone or user's local timezone

## Testing Recommendations

1. **Create Event**: Create an event and verify it appears at the correct time in Google Calendar
2. **Sync Events**: Sync events from Google Calendar and verify times are correct
3. **Display**: Verify event times display correctly in the mobile app
4. **Cross-timezone**: Test with users in different timezones to ensure events show correct times

## Migration Steps

1. Run the database migration:
   ```bash
   neon migrations apply
   ```

2. Deploy the updated API code

3. Test event creation and sync

## Notes

- All events are stored and interpreted in Pacific Time (America/Los_Angeles)
- Database stores timestamps as `TIMESTAMPTZ` (timezone-aware)
- API returns ISO 8601 strings (UTC) for consistent parsing
- Mobile app can display times in Pacific timezone or user's local timezone
- Google Calendar integration now properly handles timezone conversion

