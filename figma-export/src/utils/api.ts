/**
 * Get the API base URL
 * In production, uses relative path /api (works because API is on same domain)
 * In development, uses localhost:3000/api or VITE_API_URL env var
 * Falls back to production URL if localhost is not accessible
 */
export function getApiUrl(): string {
  // If VITE_API_URL is set, use it (highest priority)
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // Check if we're in production mode or on a production domain
  // In production, we should NEVER use localhost
  const isProduction = import.meta.env.PROD || 
    (typeof window !== 'undefined' && 
     (window.location.hostname.includes('vercel.app') || 
      window.location.hostname.includes('thecesbible.com')));

  // In production (when deployed to Vercel), use relative path
  // This works because the API serverless functions are on the same domain
  // Vercel rewrites /api/* to the API functions
  if (isProduction) {
    return '/api';
  }

  // In development, default to localhost
  return 'http://localhost:3000/api';
}

/**
 * Get the production API URL (for fallback when localhost fails)
 */
export function getProductionApiUrl(): string {
  return 'https://ces-event-app-makersdarik.vercel.app/api';
}

/**
 * Make an API request with automatic fallback to production URL in development
 * This handles cases where localhost API server isn't running
 * 
 * Note: This function does NOT throw errors for non-2xx responses.
 * The caller should check response.ok or response.status.
 */
export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
  retryWithProduction = true
): Promise<Response> {
  let apiUrl = getApiUrl();
  const productionUrl = getProductionApiUrl();
  const isDev = !import.meta.env.PROD;
  const isLocalhost = apiUrl.includes('localhost') || apiUrl.includes('127.0.0.1');
  
  const url = `${apiUrl}${endpoint}`;
  
  try {
    const response = await fetch(url, options);
    // Return the response even if it's not ok (e.g., 409 Conflict is expected in some cases)
    // The caller should handle the status code appropriately
    return response;
  } catch (err: any) {
    // Only retry with production if we're in dev, using localhost, and retry is enabled
    if (retryWithProduction && isDev && isLocalhost && 
        (err.message?.includes('Failed to fetch') || err.name === 'TypeError')) {
      console.log(`[API] Localhost failed, retrying with production URL: ${productionUrl}${endpoint}`);
      const productionUrlFull = `${productionUrl}${endpoint}`;
      
      try {
        return await fetch(productionUrlFull, options);
      } catch (retryErr: any) {
        throw new Error('Unable to connect to the server. Please check your internet connection.');
      }
    }
    throw err;
  }
}

