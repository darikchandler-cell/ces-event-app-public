// Type definitions and utilities for CES Event Navigator
// Note: This file contains shared types and utilities. No mock data is used - all events come from the Neon database via the API.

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
}

export interface UserRoute {
  id: string;
  name: string;
  events: string[];
  totalTime: number;
  totalDistance: number;
  created: Date;
}

export const zoneColors = {
  north: '#ef4444',        // Red - Primary danger color
  central: '#3b82f6',      // Blue - Primary color
  south: '#10b981',        // Green - Secondary/success color
  convention: '#8b5cf6',   // Purple - Chart color
  downtown: '#f59e0b',     // Amber - Warning color
  airport: '#06b6d4',      // Cyan - Info/teal variant
  'off-strip': '#6b7280'   // Gray - Neutral
};

export const zoneNames = {
  north: 'North Strip',
  central: 'Central Strip',
  south: 'South Strip',
  convention: 'Convention Center',
  downtown: 'Downtown',
  airport: 'Airport Area',
  'off-strip': 'Off-Strip'
};

/**
 * Gets the display name for a zone, with special handling for LVCC
 */
export function getZoneDisplayName(zone: StripZone, location?: string): string {
  if (zone === 'convention' && location) {
    const locationLower = location.toLowerCase();
    if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
      return 'LVCC';
    }
  }
  return zoneNames[zone] || zoneNames['off-strip'];
}

// Mock events removed - all events now come from the Neon database via the API
// This file now only contains type definitions and utility functions

export const parkingLocations = [
  { id: 'p1', name: 'Wynn Parking', lat: 36.1275, lng: -115.1665, zone: 'north' },
  { id: 'p2', name: 'Venetian Parking', lat: 36.1219, lng: -115.1702, zone: 'north' },
  { id: 'p3', name: 'Caesars Parking', lat: 36.1168, lng: -115.1753, zone: 'central' },
  { id: 'p4', name: 'MGM Parking', lat: 36.1018, lng: -115.1705, zone: 'south' },
  { id: 'p5', name: 'LVCC Parking', lat: 36.1330, lng: -115.1545, zone: 'convention' }
];