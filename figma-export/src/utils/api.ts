/**
 * Get the API base URL
 * In production, uses relative path /api
 * In development, uses localhost:3000/api or VITE_API_URL env var
 */
export function getApiUrl(): string {
  // If VITE_API_URL is set, use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // In production (when deployed), use relative path
  // This works because the API is on the same domain
  if (import.meta.env.PROD) {
    return '/api';
  }

  // In development, default to localhost
  return 'http://localhost:3000/api';
}

