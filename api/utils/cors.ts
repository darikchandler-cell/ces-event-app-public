import type { VercelRequest, VercelResponse } from '@vercel/node';

const allowedOrigins = [
  'http://localhost:5173', // Vite dev server (web frontend)
  'http://localhost:5174', // Vite dev server (alternate port)
  'http://localhost:8081', // Expo web
  'http://localhost:19006', // Expo
  'http://localhost:19000', // Expo
  'http://localhost:3000', // API server / Next.js
  'https://ces-event-app-makersdarik.vercel.app',
  'https://go.thecesbible.com',
  'http://go.thecesbible.com',
];

/**
 * Sets CORS headers for API responses
 */
export function setCorsHeaders(req: VercelRequest, res: VercelResponse): void {
  const origin = req.headers.origin;
  
  // Always set CORS headers - be permissive for development
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    // Log in development for debugging
    if (process.env.NODE_ENV === 'development' || !process.env.VERCEL) {
      console.log(`[CORS] Allowing origin: ${origin}`);
    }
  } else if (origin) {
    // Origin provided but not in allowed list - still allow it for development flexibility
    // In production, we should be more strict, but for now allow all localhost origins
    // This allows localhost dev servers to connect to production API as fallback
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      console.log(`[CORS] Allowing localhost origin: ${origin} (not in allowed list but localhost)`);
    } else {
      // For non-localhost origins not in list, use wildcard (less secure but works)
      res.setHeader('Access-Control-Allow-Origin', '*');
      console.log(`[CORS] Using wildcard for origin: ${origin}`);
    }
  } else {
    // No origin header (e.g., same-origin request or missing header)
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
}

/**
 * Handles CORS preflight requests
 */
export function handleCorsPreflight(req: VercelRequest, res: VercelResponse): boolean {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(req, res);
    res.status(200).end();
    return true;
  }
  return false;
}


