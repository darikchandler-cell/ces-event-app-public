/**
 * Location utility functions for geocoding and strip zone determination
 */

/**
 * Determines the Las Vegas Strip zone based on location string
 */
export function determineStripZone(location: string): string {
  if (!location) return 'off-strip';

  const locationLower = location.toLowerCase();

  // South Strip landmarks (including venues at South Strip hotels) - CHECK FIRST
  // This must come before convention check to catch Mandalay Bay Convention Center
  if (
    locationLower.includes('mgm') ||
    locationLower.includes('mgm grand garden arena') ||
    locationLower.includes('mgm grand arena') ||
    locationLower.includes('grand garden arena') ||
    locationLower.includes('park mgm') ||
    locationLower.includes('parkmgm') ||
    locationLower.includes('t-mobile arena') ||
    locationLower.includes('tmobile arena') ||
    locationLower.includes('t mobile arena') ||
    locationLower.includes('park theater') ||
    locationLower.includes('dolby live') ||
    locationLower.includes('mandalay') || // This catches Mandalay Bay Convention Center
    locationLower.includes('luxor') ||
    locationLower.includes('excalibur') ||
    locationLower.includes('tropicana')
  ) {
    return 'south';
  }

  // North Strip landmarks (including Venetian Sands Expo) - CHECK BEFORE CONVENTION
  if (
    locationLower.includes('wynn') ||
    locationLower.includes('encore') ||
    locationLower.includes('venetian sands') ||
    locationLower.includes('sands expo') ||
    locationLower.includes('venetian expo') ||
    (locationLower.includes('venetian') && !locationLower.includes('expo') && !locationLower.includes('sands')) ||
    locationLower.includes('palazzo') ||
    locationLower.includes('treasure island')
  ) {
    return 'north';
  }

  // Central Strip landmarks (including venues at Central Strip hotels)
  if (
    locationLower.includes('caesars') ||
    locationLower.includes('forum') || // Forum Shops is at Caesars (central)
    locationLower.includes('bellagio') ||
    locationLower.includes('aria') ||
    locationLower.includes('cosmopolitan') ||
    locationLower.includes('paris') ||
    locationLower.includes('planet hollywood') ||
    locationLower.includes('the colosseum') ||
    locationLower.includes('colosseum at caesars') ||
    locationLower.includes('planet hollywood showroom') ||
    locationLower.includes('zappos theater')
  ) {
    return 'central';
  }

  // Convention Center area (LVCC, Fountain Blue, Westgate, Thomas & Mack at UNLV)
  // Only specific convention centers, NOT hotel convention centers (those are handled above)
  if (
    locationLower.includes('lvcc') ||
    locationLower.includes('las vegas convention center') ||
    locationLower.includes('fountain blue') ||
    locationLower.includes('fountainblue') ||
    locationLower.includes('fontainebleau') ||
    locationLower.includes('westgate las vegas') ||
    locationLower.includes('westgate resort') ||
    locationLower.includes('westgate') ||
    locationLower.includes('thomas & mack center') ||
    locationLower.includes('thomas and mack') ||
    locationLower.includes('thomas & mack') ||
    locationLower.includes('unlv') ||
    // Only generic "convention center" if it's NOT part of a hotel name
    (locationLower.includes('convention center') && 
     !locationLower.includes('mandalay') && 
     !locationLower.includes('mgm') &&
     !locationLower.includes('caesars') &&
     !locationLower.includes('venetian') &&
     !locationLower.includes('wynn') &&
     !locationLower.includes('bellagio') &&
     !locationLower.includes('aria') &&
     !locationLower.includes('cosmopolitan') &&
     !locationLower.includes('paris') &&
     !locationLower.includes('planet hollywood') &&
     !locationLower.includes('luxor') &&
     !locationLower.includes('excalibur') &&
     !locationLower.includes('tropicana') &&
     !locationLower.includes('palazzo') &&
     !locationLower.includes('treasure island') &&
     !locationLower.includes('forum')) ||
    (locationLower.includes('convention') && 
     !locationLower.includes('mandalay') && 
     !locationLower.includes('mgm') &&
     !locationLower.includes('caesars') &&
     !locationLower.includes('venetian') &&
     !locationLower.includes('wynn') &&
     !locationLower.includes('bellagio') &&
     !locationLower.includes('aria') &&
     !locationLower.includes('cosmopolitan') &&
     !locationLower.includes('paris') &&
     !locationLower.includes('planet hollywood') &&
     !locationLower.includes('luxor') &&
     !locationLower.includes('excalibur') &&
     !locationLower.includes('tropicana') &&
     !locationLower.includes('palazzo') &&
     !locationLower.includes('treasure island') &&
     !locationLower.includes('forum')) ||
    (locationLower.includes('expo') && 
     !locationLower.includes('venetian') && 
     !locationLower.includes('sands') &&
     !locationLower.includes('south point') &&
     !locationLower.includes('southpoint') &&
     !locationLower.includes('orleans'))
  ) {
    return 'convention';
  }

  // Downtown/Fremont area
  if (
    locationLower.includes('downtown') ||
    locationLower.includes('fremont') ||
    locationLower.includes('fremont street') ||
    locationLower.includes('arts district') ||
    locationLower.includes('container park')
  ) {
    return 'downtown';
  }

  // Generic event spaces (ballrooms, theaters, conference centers) - map to their hotel's zone if possible
  // Otherwise fall through to off-strip
  if (
    locationLower.includes('ballroom') ||
    (locationLower.includes('theatre') && !locationLower.includes('movie')) ||
    (locationLower.includes('theater') && !locationLower.includes('movie')) ||
    locationLower.includes('conference center')
  ) {
    // Try to match to hotel zones first, otherwise will fall through to off-strip
    // This allows ballrooms at hotels to be categorized by their hotel
  }

  // Airport area (including Allegiant Stadium and Orleans Arena)
  if (
    locationLower.includes('airport') ||
    locationLower.includes('mccarran') ||
    locationLower.includes('harry reid') ||
    locationLower.includes('allegiant stadium') ||
    locationLower.includes('allegiant') ||
    locationLower.includes('orleans arena') ||
    locationLower.includes('the orleans arena') ||
    locationLower.includes('the orleans') ||
    (locationLower.includes('orleans') && !locationLower.includes('forum')) || // Orleans Arena/Expo, but not Orleans Forum
    locationLower.includes('south point') ||
    locationLower.includes('southpoint')
  ) {
    return 'airport';
  }

  return 'off-strip';
}

/**
 * Geocodes a location string to coordinates using Google Geocoding API
 * Returns null if geocoding fails (no hardcoded defaults)
 */
export async function geocodeLocation(location: string): Promise<{ lat: number | null; lng: number | null }> {
  if (!location || location.trim() === '') {
    return { lat: null, lng: null };
  }

  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_GEOCODING_API_KEY || '';
    
    if (!apiKey) {
      console.warn(`[geocodeLocation] Google Maps API key not configured for location: ${location}`);
      return { lat: null, lng: null };
    }

    // Use Google Geocoding API
    const { Client } = require('@googlemaps/google-maps-services-js');
    const client = new Client({});

    const response = await client.geocode({
      params: {
        address: location,
        key: apiKey,
      },
    });

    if (response.data.results && response.data.results.length > 0) {
      const result = response.data.results[0];
      if (result.geometry && result.geometry.location) {
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
        };
      }
    }

    console.warn(`[geocodeLocation] No results found for location: ${location}`);
    return { lat: null, lng: null };
  } catch (error) {
    console.error(`[geocodeLocation] Error geocoding location "${location}":`, error);
    return { lat: null, lng: null };
  }
}

