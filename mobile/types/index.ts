export type StripZone = 'north' | 'central' | 'south' | 'convention' | 'downtown' | 'airport' | 'off-strip';

export interface Event {
  id: string;
  title: string;
  location: string;
  address: string;
  startTime: Date;
  endTime: Date;
  zone: StripZone;
  description: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  googleEventId?: string;
  starred?: boolean;
  calendarName?: string;
}

export interface User {
  id: string;
  email: string;
  accessCodeId?: string;
  notificationPreferenceMinutes: number;
  proximityRadiusMiles: number;
  createdAt: Date;
  lastLogin?: Date;
}

export interface UserRoute {
  id: string;
  userId: string;
  eventIds: string[];
  skippedEventIds: string[];
  optimizedOrder: number[];
  isActive: boolean;
  totalTime?: number;
  totalDistance?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  eventId: string;
  sentAt: Date;
  notificationType: 'pre_event' | 'route_update' | 'other';
  readAt?: Date;
}

export interface ParkingLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  isFree: boolean;
  verifiedAt?: Date;
  source: 'api' | 'user_report' | 'manual';
}

export interface RouteOptimizationResult {
  routeId: string;
  optimizedOrder: string[];
  totalTime: number;
  totalDistance: number;
  efficiencySavings?: number;
  events: Event[];
}

export interface ConflictEvent {
  event1: Event;
  event2: Event;
  overlapMinutes: number;
  travelTime: number;
  distance: number;
}

