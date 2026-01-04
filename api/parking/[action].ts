import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Client } from '@googlemaps/google-maps-services-js';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { findClosestParking } from '../utils/parking';
import { geocodeLocation } from '../utils/location';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Extract action from URL path or query parameter
  let action = '';
  
  // Method 1: Try req.query.action (Vercel production default)
  if (req.query.action) {
    action = String(req.query.action);
    console.log(`[parking/[action]] Action from req.query.action: ${action}`);
  }
  
  // Method 2: Extract from req.url if available
  if (!action && req.url) {
    const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
    const parkingIndex = urlParts.indexOf('parking');
    if (parkingIndex >= 0 && urlParts[parkingIndex + 1]) {
      action = urlParts[parkingIndex + 1];
      console.log(`[parking/[action]] Action from req.url: ${action} (URL: ${req.url})`);
    }
  }
  
  // Method 3: Try to extract from request path in headers
  if (!action && req.headers['x-vercel-path']) {
    const path = String(req.headers['x-vercel-path']);
    const urlParts = path.split('?')[0].split('/').filter(Boolean);
    const parkingIndex = urlParts.indexOf('parking');
    if (parkingIndex >= 0 && urlParts[parkingIndex + 1]) {
      action = urlParts[parkingIndex + 1];
      console.log(`[parking/[action]] Action from x-vercel-path header: ${action}`);
    }
  }

  if (!action) {
    console.warn(`[parking/[action]] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
    return res.status(404).json({ error: 'Action not found', debug: { url: req.url, query: req.query } });
  }

  console.log(`[parking/[action]] ✅ Final action: ${action}`);

  try {
    switch (action) {
      case 'closest':
        return await handleClosest(req, res);
      case 'nearby':
        return await handleNearby(req, res);
      default:
        return res.status(404).json({ error: 'Action not found', action });
    }
  } catch (error) {
    console.error(`Parking ${action} error:`, error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Closest parking handler
async function handleClosest(req: VercelRequest, res: VercelResponse) {
  try {
    const { lat, lng, address, maxDistance = 10 } = req.query;
    console.log(`[handleClosest] Request params:`, { lat, lng, address, maxDistance });

    let eventLat: number;
    let eventLng: number;

    // If coordinates are provided, use them
    if (lat && lng) {
      eventLat = parseFloat(lat as string);
      eventLng = parseFloat(lng as string);

      // Validate coordinates
      if (isNaN(eventLat) || isNaN(eventLng)) {
        return res.status(400).json({ error: 'Invalid latitude or longitude' });
      }

      if (eventLat < -90 || eventLat > 90) {
        return res.status(400).json({ error: 'Latitude must be between -90 and 90' });
      }
      if (eventLng < -180 || eventLng > 180) {
        return res.status(400).json({ error: 'Longitude must be between -180 and 180' });
      }
    } 
    // If address is provided but no coordinates, geocode the address
    else if (address) {
      console.log(`[handleClosest] Geocoding address:`, address);
      const geocodeResult = await geocodeLocation(address as string);
      
      if (!geocodeResult.lat || !geocodeResult.lng) {
        return res.status(400).json({ 
          error: 'Could not geocode the provided address',
          address: address 
        });
      }

      eventLat = geocodeResult.lat;
      eventLng = geocodeResult.lng;
      console.log(`[handleClosest] Geocoded to:`, { eventLat, eventLng });
    } 
    // Neither coordinates nor address provided
    else {
      return res.status(400).json({ 
        error: 'Either latitude/longitude or address is required' 
      });
    }

    const maxDist = parseFloat(maxDistance as string) || 10;
    console.log(`[handleClosest] Using coordinates:`, { eventLat, eventLng, maxDist });

    // Find closest parking
    console.log(`[handleClosest] Calling findClosestParking...`);
    const closest = findClosestParking(eventLat, eventLng, maxDist);
    console.log(`[handleClosest] Result:`, closest);

    if (!closest) {
      return res.status(200).json({
        parking: null,
        message: 'No parking found within the specified distance',
      });
    }

    return res.status(200).json({
      parking: closest,
    });
  } catch (error) {
    console.error('[handleClosest] Error:', error);
    return res.status(500).json({ error: 'Failed to find closest parking' });
  }
}

// Nearby parking handler (existing functionality from parking.ts)
async function handleNearby(req: VercelRequest, res: VercelResponse) {
  try {
    const { lat, lng, radius = 1000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    const radiusMeters = parseInt(radius as string);

    // Validate coordinates
    if (isNaN(userLat) || isNaN(userLng)) {
      return res.status(400).json({ error: 'Invalid latitude or longitude' });
    }

    if (userLat < -90 || userLat > 90) {
      return res.status(400).json({ error: 'Latitude must be between -90 and 90' });
    }
    if (userLng < -180 || userLng > 180) {
      return res.status(400).json({ error: 'Longitude must be between -180 and 180' });
    }

    // Validate radius (Google Places API max is 50000 meters)
    if (isNaN(radiusMeters) || radiusMeters <= 0 || radiusMeters > 50000) {
      return res.status(400).json({ error: 'Radius must be between 1 and 50000 meters' });
    }

    const client = new Client({});
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

    if (!apiKey) {
      return res.status(500).json({ error: 'Google Places API key not configured' });
    }

    // Search for parking near location
    const response = await client.placesNearby({
      params: {
        location: { lat: userLat, lng: userLng },
        radius: radiusMeters,
        type: 'parking',
        key: apiKey,
      },
    });

    const parkingLocations = (response.data.results || [])
      .filter((place) => place.name && place.geometry?.location)
      .map((place) => ({
        id: place.place_id,
        name: place.name,
        coordinates: {
          lat: place.geometry!.location!.lat,
          lng: place.geometry!.location!.lng,
        },
        isFree: false, // Would need to check pricing info
        rating: place.rating,
        userRatingsTotal: place.user_ratings_total,
        vicinity: place.vicinity,
      }))
      .slice(0, 10); // Limit to 10 results

    return res.status(200).json({
      parkingLocations,
      count: parkingLocations.length,
    });
  } catch (error) {
    console.error('Parking search error:', error);
    return res.status(500).json({ error: 'Failed to search for parking' });
  }
}

