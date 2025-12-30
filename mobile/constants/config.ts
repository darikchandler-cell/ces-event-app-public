import Constants from 'expo-constants';

export const config = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api',
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  googlePlacesApiKey: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '',
  googleAnalyticsId: process.env.EXPO_PUBLIC_GOOGLE_ANALYTICS_ID || '',
  defaultNotificationMinutes: 30,
  defaultProximityRadiusMiles: 5,
  calendarSyncInterval: 15 * 60 * 1000, // 15 minutes
  offlineCacheExpiry: 24 * 60 * 60 * 1000, // 24 hours
};

export const isDev = __DEV__;
export const isProduction = !__DEV__;


