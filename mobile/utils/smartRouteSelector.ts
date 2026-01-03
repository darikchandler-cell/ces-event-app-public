import { Event } from '../types';

export interface SmartRouteResult {
  selectedEvents: Event[];
  suggestedEvents: Event[];
  skippedEvents: Array<{ event: Event; reason: string }>;
}

export interface SmartRouteOptions {
  minStayMinutes?: number; // Minimum time to spend at each event (default: 15)
  prioritizeStarred?: boolean; // Prioritize starred events (default: true)
  mode?: 'auto-select' | 'suggest'; // Operation mode
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Estimate travel time in minutes (2 minutes per mile driving)
 */
function estimateTravelTime(distanceMiles: number): number {
  return Math.ceil(distanceMiles * 2); // 2 minutes per mile
}

/**
 * Check if an event can fit in the schedule with minimum stay requirement
 */
function canFitEvent(
  event: Event,
  previousEvent: Event | null,
  previousEventEnd: Date,
  minStayMinutes: number
): { canFit: boolean; arrivalTime: Date; reason?: string } {
  const travelTime = previousEvent
    ? estimateTravelTime(
        calculateDistance(
          previousEvent.lat,
          previousEvent.lng,
          event.lat,
          event.lng
        )
      )
    : 0;

  const arrivalTime = new Date(previousEventEnd.getTime() + travelTime * 60 * 1000);
  const eventStart = new Date(event.startTime);
  const eventEnd = new Date(event.endTime);

  // If we arrive after event ends, can't attend
  if (arrivalTime > eventEnd) {
    return {
      canFit: false,
      arrivalTime,
      reason: 'Event ends before arrival',
    };
  }

  // Calculate available time at event
  const availableStart = arrivalTime > eventStart ? arrivalTime : eventStart;
  const availableTime = (eventEnd.getTime() - availableStart.getTime()) / (1000 * 60); // minutes

  // Check if we have minimum stay time
  if (availableTime < minStayMinutes) {
    return {
      canFit: false,
      arrivalTime,
      reason: `Only ${Math.round(availableTime)} minutes available, need ${minStayMinutes} minutes`,
    };
  }

  return {
    canFit: true,
    arrivalTime,
  };
}

/**
 * Smart Route Selector - Selects events that maximize attendance while respecting constraints
 */
export function selectSmartRoute(
  events: Event[],
  options: SmartRouteOptions = {}
): SmartRouteResult {
  const {
    minStayMinutes = 15,
    prioritizeStarred = true,
    mode = 'auto-select',
  } = options;

  if (events.length === 0) {
    return {
      selectedEvents: [],
      suggestedEvents: [],
      skippedEvents: [],
    };
  }

  // Separate starred and non-starred events
  const starredEvents = events.filter((e) => e.starred);
  const nonStarredEvents = events.filter((e) => !e.starred);

  // Sort events by start time
  const sortByStartTime = (a: Event, b: Event) =>
    new Date(a.startTime).getTime() - new Date(b.startTime).getTime();

  // Prioritize starred events if option is enabled
  let sortedEvents: Event[];
  if (prioritizeStarred) {
    const sortedStarred = [...starredEvents].sort(sortByStartTime);
    const sortedNonStarred = [...nonStarredEvents].sort(sortByStartTime);
    sortedEvents = [...sortedStarred, ...sortedNonStarred];
  } else {
    sortedEvents = [...events].sort(sortByStartTime);
  }

  const selectedEvents: Event[] = [];
  const suggestedEvents: Event[] = [];
  const skippedEvents: Array<{ event: Event; reason: string }> = [];

  // Track the end time of the last event in the route
  let lastEventEnd: Date | null = null;

  for (const event of sortedEvents) {
    // For the first event, check if we can arrive on time
    if (selectedEvents.length === 0) {
      const eventStart = new Date(event.startTime);
      const now = new Date();
      const timeUntilStart = (eventStart.getTime() - now.getTime()) / (1000 * 60); // minutes

      // If event hasn't started yet or we have time to get there
      if (eventStart >= now || timeUntilStart > -60) {
        // Check minimum stay requirement
        const eventEnd = new Date(event.endTime);
        const eventDuration = (eventEnd.getTime() - Math.max(eventStart.getTime(), now.getTime())) / (1000 * 60);

        if (eventDuration >= minStayMinutes) {
          selectedEvents.push(event);
          lastEventEnd = eventEnd;
        } else {
          skippedEvents.push({
            event,
            reason: `Event duration too short (${Math.round(eventDuration)} min, need ${minStayMinutes} min)`,
          });
        }
      } else {
        skippedEvents.push({
          event,
          reason: 'Event has already started or passed',
        });
      }
      continue;
    }

    // For subsequent events, check if they fit in the schedule
    if (!lastEventEnd) {
      skippedEvents.push({
        event,
        reason: 'No valid previous event end time',
      });
      continue;
    }

    const previousEvent = selectedEvents[selectedEvents.length - 1];
    const fitCheck = canFitEvent(event, previousEvent, lastEventEnd, minStayMinutes);

    if (fitCheck.canFit) {
      selectedEvents.push(event);
      lastEventEnd = new Date(event.endTime);
    } else {
      // In suggest mode, add to suggestions if it's close to fitting
      if (mode === 'suggest') {
        const eventStart = new Date(event.startTime);
        const timeUntilStart = (eventStart.getTime() - lastEventEnd.getTime()) / (1000 * 60);

        // Suggest if event starts within reasonable time (e.g., 2 hours)
        if (timeUntilStart >= 0 && timeUntilStart <= 120) {
          suggestedEvents.push(event);
        } else {
          skippedEvents.push({
            event,
            reason: fitCheck.reason || 'Cannot fit in schedule',
          });
        }
      } else {
        skippedEvents.push({
          event,
          reason: fitCheck.reason || 'Cannot fit in schedule',
        });
      }
    }
  }

  return {
    selectedEvents,
    suggestedEvents,
    skippedEvents,
  };
}

