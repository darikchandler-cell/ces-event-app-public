/**
 * Parking utility functions for finding closest parking options
 */

import { allParkingOptions, ParkingOption } from './parkingData';

export interface ClosestParkingResult {
  name: string;
  lat: number;
  lng: number;
  distance: number; // in miles
  isMGM: boolean;
  isFree: boolean;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in miles
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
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
 * Find the closest parking option (free parking or MGM property) to given coordinates
 * @param eventLat - Event latitude
 * @param eventLng - Event longitude
 * @param maxDistance - Maximum distance in miles to consider (default: 10)
 * @returns Closest parking option with distance, or null if none found within maxDistance
 */
export function findClosestParking(
  eventLat: number,
  eventLng: number,
  maxDistance: number = 10
): ClosestParkingResult | null {
  if (!eventLat || !eventLng || isNaN(eventLat) || isNaN(eventLng)) {
    console.log('[findClosestParking] Invalid coordinates:', { eventLat, eventLng });
    return null;
  }

  console.log(`[findClosestParking] Searching for parking near:`, { eventLat, eventLng, maxDistance });
  console.log(`[findClosestParking] Total parking options:`, allParkingOptions.length);

  let closest: ParkingOption | null = null;
  let closestDistance = Infinity;

  // Calculate distance to all parking options
  for (const parking of allParkingOptions) {
    const distance = calculateDistance(eventLat, eventLng, parking.lat, parking.lng);
    
    if (distance < closestDistance && distance <= maxDistance) {
      closestDistance = distance;
      closest = parking;
      console.log(`[findClosestParking] New closest:`, parking.name, distance.toFixed(2), 'miles');
    }
  }

  if (!closest) {
    console.log(`[findClosestParking] No parking found within ${maxDistance} miles`);
    return null;
  }

  const result = {
    name: closest.name,
    lat: closest.lat,
    lng: closest.lng,
    distance: Math.round(closestDistance * 10) / 10, // Round to 1 decimal place
    isMGM: closest.isMGM,
    isFree: closest.isFree,
  };
  
  console.log(`[findClosestParking] Returning:`, result);
  return result;
}

