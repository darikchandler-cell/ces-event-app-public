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
  lat: number | null;
  lng: number | null;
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
  'off-strip': '#f97316'   // Orange - Distinct color for unmatched locations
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
 * Calculate distance between two coordinates in miles (Haversine formula)
 */
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Gets the zone color, with special handling for Fontainebleau/Westgate
 * Uses convention color even if zone is incorrectly set to 'off-strip'
 */
export function getZoneColor(zone: StripZone, location?: string): string {
  // Check for Fontainebleau/Westgate even if zone is incorrectly set to 'off-strip'
  if (location) {
    const locationLower = location.toLowerCase().trim();
    if (locationLower.includes('fontainebleau') || 
        locationLower.includes('fontainbleau') || // common typo
        locationLower.includes('fountain blue') ||
        locationLower.includes('fountainblue') ||
        locationLower.includes('fountain-blue') ||
        locationLower.includes('westgate')) {
      return zoneColors['convention'];
    }
  }
  return zoneColors[zone] || zoneColors['off-strip'];
}

/**
 * Gets the display name for a zone, with special handling for LVCC and nearby locations
 * Uses coordinate-based proximity to determine if convention centers are near LVCC
 */
export function getZoneDisplayName(zone: StripZone, location?: string, lat?: number, lng?: number): string {
  // Check for Fontainebleau/Westgate even if zone is incorrectly set to 'off-strip'
  if (location) {
    const locationLower = location.toLowerCase();
    if (locationLower.includes('fontainebleau') || 
        locationLower.includes('fountain blue') ||
        locationLower.includes('fountainblue') ||
        locationLower.includes('westgate')) {
      // These should be convention zone - check proximity to LVCC
      const LVCC_LAT = 36.1330;
      const LVCC_LNG = -115.1545;
      const LVCC_RADIUS_MILES = 1.5;
      
      if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
        const distance = calculateDistance(lat, lng, LVCC_LAT, LVCC_LNG);
        if (distance <= LVCC_RADIUS_MILES) {
          return 'LVCC Area';
        }
      } else {
        // No coordinates, but we know it's Fontainebleau/Westgate
        return 'LVCC Area';
      }
    }
  }
  
  if (zone === 'convention') {
    // LVCC coordinates (approximately)
    const LVCC_LAT = 36.1330;
    const LVCC_LNG = -115.1545;
    const LVCC_RADIUS_MILES = 1.5; // Show "LVCC Area" if within 1.5 miles of LVCC
    
    if (location) {
      const locationLower = location.toLowerCase();
      // Specific LVCC location
      if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
        return 'LVCC';
      }
    }
    
    // Check proximity using coordinates if available
    if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
      const distance = calculateDistance(lat, lng, LVCC_LAT, LVCC_LNG);
      if (distance <= LVCC_RADIUS_MILES) {
        return 'LVCC Area';
      }
    }
    
    // Fallback: check location string for known nearby venues
    if (location) {
      const locationLower = location.toLowerCase();
      if (locationLower.includes('fountain blue') || 
          locationLower.includes('fountainblue') ||
          locationLower.includes('fontainebleau') ||
          locationLower.includes('westgate')) {
        return 'LVCC Area';
      }
    }
    
    // Fallback to generic convention center
    return 'Convention Center';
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