/**
 * Timezone utility functions for CES Event App
 * All events are in Pacific Time (America/Los_Angeles)
 */

const EVENT_TIMEZONE = 'America/Los_Angeles';

/**
 * Converts a Date object to a format suitable for Google Calendar API
 * Returns the date/time components in Pacific timezone as an ISO-like string
 * 
 * Google Calendar API expects:
 * - dateTime: "2024-01-01T15:00:00" (local time in the specified timezone)
 * - timeZone: "America/Los_Angeles"
 * 
 * The dateTime string should represent the local time, not UTC.
 */
export function formatDateForGoogleCalendar(date: Date): string {
  // Get date components in Pacific timezone
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: EVENT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  const parts = formatter.formatToParts(date);
  const year = parts.find(p => p.type === 'year')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const day = parts.find(p => p.type === 'day')?.value || '';
  const hour = parts.find(p => p.type === 'hour')?.value || '';
  const minute = parts.find(p => p.type === 'minute')?.value || '';
  const second = parts.find(p => p.type === 'second')?.value || '';
  
  // Return ISO format: YYYY-MM-DDTHH:mm:ss
  // Google Calendar will interpret this in the timezone specified in the timeZone field
  return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
}

/**
 * Parses a date string from Google Calendar API and converts it to a Date object
 * Handles both dateTime (with timezone) and date (all-day) formats
 * 
 * Google Calendar API returns dates in ISO 8601 format:
 * - "2024-01-01T15:00:00-08:00" (with timezone offset)
 * - "2024-01-01T15:00:00Z" (UTC)
 * - "2024-01-01" (all-day event)
 * 
 * JavaScript Date.parse() handles ISO 8601 correctly, so we can use it directly.
 */
export function parseGoogleCalendarDate(dateString: string, timezone?: string): Date {
  if (!dateString) {
    throw new Error('Date string is required');
  }

  // If it's a date-only string (YYYY-MM-DD), treat as all-day event
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    // For all-day events, interpret as midnight in Pacific timezone
    // To find the UTC time that corresponds to midnight Pacific, we:
    // 1. Create a date at midnight UTC on the target date
    // 2. Format it in Pacific timezone to see what time it is there
    // 3. Calculate the offset needed to get to midnight Pacific
    
    const utcMidnight = new Date(`${dateString}T00:00:00Z`);
    
    // Get the Pacific time representation of this UTC midnight
    const pacificFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: EVENT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    const pacificParts = pacificFormatter.formatToParts(utcMidnight);
    const pacificHour = parseInt(pacificParts.find(p => p.type === 'hour')?.value || '0');
    const pacificDay = pacificParts.find(p => p.type === 'day')?.value || '';
    const targetDay = dateString.split('-')[2];
    
    // Calculate hours from midnight Pacific to get to UTC midnight
    // If UTC midnight is 4 AM Pacific, then midnight Pacific is 4 hours before UTC midnight
    // But we need to account for day changes too
    let hoursOffset = pacificHour;
    if (pacificDay !== targetDay) {
      // Day changed, adjust accordingly
      if (parseInt(pacificDay) < parseInt(targetDay)) {
        // Pacific is a day behind, so we need to go forward
        hoursOffset = 24 - pacificHour;
      } else {
        // Pacific is a day ahead, so we need to go backward
        hoursOffset = -pacificHour;
      }
    }
    
    // Return UTC time that corresponds to midnight Pacific
    return new Date(utcMidnight.getTime() - (hoursOffset * 60 * 60 * 1000));
  }

  // If it has timezone info, JavaScript Date.parse() handles it correctly
  // This includes formats like:
  // - "2024-01-01T15:00:00-08:00" (timezone offset)
  // - "2024-01-01T15:00:00+00:00" (timezone offset)
  // - "2024-01-01T15:00:00Z" (UTC indicator)
  // Check for timezone offset pattern: -HH:mm or +HH:mm at the end, or Z at the end
  if (dateString.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(dateString)) {
    return new Date(dateString);
  }

  // If no timezone info, assume it's in the specified timezone (or Pacific by default)
  // Format: YYYY-MM-DDTHH:mm:ss (no timezone)
  // We need to interpret this as local time in the target timezone
  const tz = timezone || EVENT_TIMEZONE;
  
  // Parse the components
  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
  if (!match) {
    // Fallback: try parsing as-is
    return new Date(dateString);
  }
  
  const [, year, month, day, hour, minute, second] = match;
  
  // Create a date string that represents this time in UTC
  // Then adjust to account for the timezone
  const utcDate = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
  
  // Get what this UTC time would be in the target timezone
  const tzString = utcDate.toLocaleString('en-US', { 
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  // Parse the formatted string
  const tzMatch = tzString.match(/(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2}):(\d{2})/);
  if (tzMatch) {
    const [, tzMonth, tzDay, tzYear, tzHour, tzMinute, tzSecond] = tzMatch;
    
    // If the timezone-formatted time matches what we want, adjust the UTC date
    if (tzMonth === month && tzDay === day && tzHour === hour && tzMinute === minute) {
      // The UTC date already represents the correct time in the timezone
      return utcDate;
    } else {
      // Calculate the difference and adjust
      const desiredTzDate = new Date(`${tzYear}-${tzMonth}-${tzDay}T${tzHour}:${tzMinute}:${tzSecond}Z`);
      const offset = utcDate.getTime() - desiredTzDate.getTime();
      return new Date(utcDate.getTime() + offset);
    }
  }
  
  // Fallback
  return new Date(dateString);
}

/**
 * Converts a Date to ISO string for API responses
 * Returns ISO 8601 format (UTC) - clients should handle timezone conversion
 * For better timezone support, consider using toISOStringWithTimezone instead
 */
export function toISOStringForAPI(date: Date): string {
  return date.toISOString();
}

/**
 * Gets the event timezone constant
 */
export function getEventTimezone(): string {
  return EVENT_TIMEZONE;
}

/**
 * Converts a database timestamp to a Date object
 * Database stores TIMESTAMPTZ which is already timezone-aware
 */
export function parseDatabaseTimestamp(timestamp: Date | string): Date {
  if (typeof timestamp === 'string') {
    return new Date(timestamp);
  }
  return timestamp;
}

/**
 * Formats a date for display in Pacific timezone
 */
export function formatPacificTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: EVENT_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}
