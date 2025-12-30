import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '../types';

const CACHE_KEYS = {
  EVENTS: 'events_cache',
  ROUTES: 'routes_cache',
  SKIPPED_EVENTS: 'skipped_events_cache',
  USER_PREFERENCES: 'user_preferences_cache',
  LAST_SYNC: 'last_sync_time',
} as const;

const CACHE_EXPIRY = {
  EVENTS: 15 * 60 * 1000, // 15 minutes
  ROUTES: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export class OfflineStorage {
  // Events
  static async cacheEvents(events: Event[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.EVENTS,
        JSON.stringify({
          events,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error('Error caching events:', error);
    }
  }

  static async getCachedEvents(): Promise<Event[] | null> {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEYS.EVENTS);
      if (!cached) return null;

      const { events, timestamp } = JSON.parse(cached);
      const cacheAge = Date.now() - timestamp;

      if (cacheAge > CACHE_EXPIRY.EVENTS) {
        return null; // Cache expired
      }

      // Transform dates back
      return events.map((e: any) => ({
        ...e,
        startTime: new Date(e.startTime),
        endTime: new Date(e.endTime),
      }));
    } catch (error) {
      console.error('Error getting cached events:', error);
      return null;
    }
  }

  // Routes
  static async cacheRoute(routeId: string, routeData: any): Promise<void> {
    try {
      const routes = await this.getCachedRoutes();
      routes[routeId] = { ...routeData, timestamp: Date.now() };
      await AsyncStorage.setItem(CACHE_KEYS.ROUTES, JSON.stringify(routes));
    } catch (error) {
      console.error('Error caching route:', error);
    }
  }

  static async getCachedRoutes(): Promise<Record<string, any>> {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEYS.ROUTES);
      return cached ? JSON.parse(cached) : {};
    } catch (error) {
      console.error('Error getting cached routes:', error);
      return {};
    }
  }

  // Skipped Events
  static async cacheSkippedEvents(eventIds: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        CACHE_KEYS.SKIPPED_EVENTS,
        JSON.stringify(eventIds)
      );
    } catch (error) {
      console.error('Error caching skipped events:', error);
    }
  }

  static async getCachedSkippedEvents(): Promise<string[]> {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEYS.SKIPPED_EVENTS);
      return cached ? JSON.parse(cached) : [];
    } catch (error) {
      console.error('Error getting cached skipped events:', error);
      return [];
    }
  }

  // Sync Status
  static async setLastSyncTime(): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_KEYS.LAST_SYNC, Date.now().toString());
    } catch (error) {
      console.error('Error setting last sync time:', error);
    }
  }

  static async getLastSyncTime(): Promise<Date | null> {
    try {
      const timestamp = await AsyncStorage.getItem(CACHE_KEYS.LAST_SYNC);
      return timestamp ? new Date(parseInt(timestamp)) : null;
    } catch (error) {
      console.error('Error getting last sync time:', error);
      return null;
    }
  }

  // Clear all cache
  static async clearAllCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        CACHE_KEYS.EVENTS,
        CACHE_KEYS.ROUTES,
        CACHE_KEYS.SKIPPED_EVENTS,
      ]);
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  // Clear expired cache
  static async clearExpiredCache(): Promise<void> {
    try {
      // Check routes cache
      const routes = await this.getCachedRoutes();
      const now = Date.now();
      const validRoutes: Record<string, any> = {};

      for (const [routeId, routeData] of Object.entries(routes)) {
        if (now - routeData.timestamp < CACHE_EXPIRY.ROUTES) {
          validRoutes[routeId] = routeData;
        }
      }

      if (Object.keys(validRoutes).length !== Object.keys(routes).length) {
        await AsyncStorage.setItem(CACHE_KEYS.ROUTES, JSON.stringify(validRoutes));
      }
    } catch (error) {
      console.error('Error clearing expired cache:', error);
    }
  }
}


