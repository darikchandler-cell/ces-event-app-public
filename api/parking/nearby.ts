import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Client } from '@googlemaps/google-maps-services-js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { lat, lng, radius = 1000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const client = new Client({});
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

    if (!apiKey) {
      return res.status(500).json({ error: 'Google Places API key not configured' });
    }

    // Search for parking near location
    const response = await client.placesNearby({
      params: {
        location: { lat: parseFloat(lat as string), lng: parseFloat(lng as string) },
        radius: parseInt(radius as string),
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


