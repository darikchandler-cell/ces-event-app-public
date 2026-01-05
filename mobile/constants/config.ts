import Constants from 'expo-constants';

// Get the API URL, handling localhost for different platforms
const getApiUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  
  // If no env var set, use production
  if (!envUrl) {
    return 'https://ces-event-app-makersdarik.vercel.app/api';
  }
  
  // If env URL contains localhost, handle platform-specific cases
  if (envUrl.includes('localhost')) {
    // iOS Simulator: localhost works
    if (Constants.platform?.ios) {
      return envUrl;
    }
    // Android Emulator: use 10.0.2.2 to access host machine's localhost
    if (Constants.platform?.android) {
      return envUrl.replace('localhost', '10.0.2.2');
    }
    // Web/Other: use localhost as-is
    return envUrl;
  }
  
  // Use env URL as-is if it doesn't contain localhost
  return envUrl;
};

export const config = {
  apiUrl: getApiUrl(),
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  googlePlacesApiKey: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '',
  googleAnalyticsId: process.env.EXPO_PUBLIC_GOOGLE_ANALYTICS_ID || '',
  defaultNotificationMinutes: 30,
  defaultProximityRadiusMiles: 5,
  calendarSyncInterval: 2 * 60 * 1000, // 2 minutes (reduced from 15 for better real-time updates)
  offlineCacheExpiry: 24 * 60 * 60 * 1000, // 24 hours
};

export const isDev = __DEV__;
export const isProduction = !__DEV__;

// Log the API URL being used for debugging
if (__DEV__) {
  console.log('[Config] Using API URL:', config.apiUrl);
  console.log('[Config] Platform:', Constants.platform);
  console.log('[Config] Env EXPO_PUBLIC_API_URL:', process.env.EXPO_PUBLIC_API_URL);
}
