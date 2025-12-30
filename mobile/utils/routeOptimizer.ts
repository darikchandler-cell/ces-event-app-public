import { Event } from '../types';

export interface ConflictEvent {
  event1: Event;
  event2: Event;
  overlapMinutes: number;
  travelTime: number;
  distance: number;
}

export function detectConflicts(events: Event[]): ConflictEvent[] {
  const conflicts: ConflictEvent[] = [];

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const event1 = events[i];
      const event2 = events[j];

      // Check if events overlap in time
      const overlap = calculateOverlap(event1, event2);
      
      if (overlap > 0) {
        // Calculate distance and travel time
        const distance = calculateDistance(
          event1.lat,
          event1.lng,
          event2.lat,
          event2.lng
        );
        const travelTime = distance * 2; // Estimate: 2 minutes per mile

        // Only flag as conflict if they're far apart (opposite ends of strip)
        if (distance > 3) {
          conflicts.push({
            event1,
            event2,
            overlapMinutes: overlap,
            travelTime,
            distance,
          });
        }
      }
    }
  }

  return conflicts;
}

function calculateOverlap(event1: Event, event2: Event): number {
  const start1 = event1.startTime.getTime();
  const end1 = event1.endTime.getTime();
  const start2 = event2.startTime.getTime();
  const end2 = event2.endTime.getTime();

  // Check if events overlap
  if (start1 <= end2 && start2 <= end1) {
    const overlapStart = Math.max(start1, start2);
    const overlapEnd = Math.min(end1, end2);
    return (overlapEnd - overlapStart) / (1000 * 60); // Convert to minutes
  }

  return 0;
}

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


