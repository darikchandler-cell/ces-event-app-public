import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Client } from '@googlemaps/google-maps-services-js';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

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


