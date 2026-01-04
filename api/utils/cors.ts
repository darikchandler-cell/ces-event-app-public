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
  
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else {
    // Cannot use credentials with wildcard origin per CORS spec
    res.setHeader('Access-Control-Allow-Origin', '*');
    // Do not set Access-Control-Allow-Credentials when using wildcard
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


