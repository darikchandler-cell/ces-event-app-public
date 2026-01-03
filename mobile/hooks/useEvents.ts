import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { apiService } from '../services/api';
import { Event } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationService } from '../services/notifications';
import { useAuth } from './useAuth';
import { config } from '../constants/config';

const EVENTS_CACHE_KEY = 'events_cache';
const CACHE_EXPIRY = 15 * 60 * 1000; // 15 minutes

interface UseEventsOptions {
  autoSync?: boolean;
  filters?: {
    startDate?: string;
    endDate?: string;
    zone?: string;
    search?: string;
    includeSkipped?: boolean;
  };
}

export function useEvents(options: UseEventsOptions = {}) {
  const { autoSync = true, filters } = options;
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const isLoadingCacheRef = useRef(false);

  const loadCachedEvents = useCallback(async () => {
    // Prevent infinite loops by checking if we're already loading
    if (isLoadingCacheRef.current) {
      return false;
    }

    try {
      isLoadingCacheRef.current = true;
      const cached = await AsyncStorage.getItem(EVENTS_CACHE_KEY);
      if (cached) {
        const { events: cachedEvents, timestamp } = JSON.parse(cached);
        if (!cachedEvents || !Array.isArray(cachedEvents)) {
          isLoadingCacheRef.current = false;
          return false;
        }
        const cacheAge = Date.now() - timestamp;
        if (cacheAge < CACHE_EXPIRY) {
          // Transform dates back from strings with validation
          const transformedEvents = cachedEvents.map((e: any) => {
            const startTime = e.startTime ? new Date(e.startTime) : new Date();
            const endTime = e.endTime ? new Date(e.endTime) : new Date();
            // Validate dates
            const validStartTime = isNaN(startTime.getTime()) ? new Date() : startTime;
            const validEndTime = isNaN(endTime.getTime()) ? new Date() : endTime;
            return {
              ...e,
              startTime: validStartTime,
              endTime: validEndTime,
            };
          });
          setEvents(transformedEvents);
          setLastSync(new Date(timestamp));
          isLoadingCacheRef.current = false;
          return true;
        }
      }
    } catch (error) {
      console.error('Error loading cached events:', error);
    } finally {
      isLoadingCacheRef.current = false;
    }
    return false;
  }, []);

  const cacheEvents = async (eventsToCache: Event[]) => {
    try {
      await AsyncStorage.setItem(
        EVENTS_CACHE_KEY,
        JSON.stringify({
          events: eventsToCache,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error('Error caching events:', error);
    }
  };

  const fetchEvents = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
      // Clear cache on manual refresh to ensure fresh data
      try {
        await AsyncStorage.removeItem(EVENTS_CACHE_KEY);
      } catch (error) {
        console.error('Error clearing cache:', error);
      }
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Try to load from cache first if not refreshing
      if (!isRefresh) {
        const hasCache = await loadCachedEvents();
        if (hasCache) {
          setIsLoading(false);
          // Still fetch in background to update cache, but don't block UI
          // Continue to API fetch below
        }
      }

      // Fetch from API
      const response = await apiService.getEvents(filters);
      
      // Validate response
      if (!response || !response.events || !Array.isArray(response.events)) {
        throw new Error('Invalid response from server');
      }
      
      console.log(`[useEvents] API returned ${response.events.length} events, total: ${response.total || 'N/A'}, count: ${response.count || 'N/A'}`);
      
      // Transform API response to Event type with validation
      const transformedEvents: Event[] = response.events
        .filter((e: any) => e && e.id && e.title) // Filter out invalid events
        .map((e: any) => {
          // Validate and parse dates
          const startTime = e.startTime ? new Date(e.startTime) : new Date();
          const endTime = e.endTime ? new Date(e.endTime) : new Date();
          const validStartTime = isNaN(startTime.getTime()) ? new Date() : startTime;
          const validEndTime = isNaN(endTime.getTime()) ? new Date() : endTime;
          
          return {
            id: e.id,
            title: e.title || 'Untitled Event',
            location: e.location || 'Location TBD',
            address: e.address || e.location || 'Location TBD',
            startTime: validStartTime,
            endTime: validEndTime,
            zone: e.zone || 'off-strip',
            description: e.description || '',
            lat: e.lat && !isNaN(parseFloat(e.lat)) ? parseFloat(e.lat) : 0,
            lng: e.lng && !isNaN(parseFloat(e.lng)) ? parseFloat(e.lng) : 0,
            starred: e.starred || false,
          };
        });

      console.log(`[useEvents] Transformed ${transformedEvents.length} events, isRefresh: ${isRefresh}`);
      setEvents(transformedEvents);
      setLastSync(new Date());
      setIsOffline(false);
      await cacheEvents(transformedEvents);

      // Schedule notifications for upcoming events
      if (user) {
        try {
          const upcomingEvents = transformedEvents.filter(
            (e) => e.startTime > new Date()
          );
          await notificationService.scheduleMultipleNotifications(
            upcomingEvents,
            user.notificationPreferenceMinutes || 30
          );
        } catch (error) {
          console.error('Error scheduling notifications:', error);
        }
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to load events';
      setError(errorMessage);
      setIsOffline(true);
      
      // Fallback to cache if available
      if (!isRefresh) {
        const hasCache = await loadCachedEvents();
        if (!hasCache) {
          // Only set error if no cache available
          setError('Unable to load events. Please check your connection.');
        } else {
          // Clear error if cache loaded successfully
          setError(null);
        }
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [filters, loadCachedEvents]);

  const syncCalendar = async () => {
    try {
      await apiService.syncCalendar();
      await fetchEvents(true);
    } catch (error: any) {
      throw new Error(error.message || 'Failed to sync calendar');
    }
  };

  useEffect(() => {
    if (autoSync) {
      let cancelled = false;
      fetchEvents().catch((error) => {
        if (!cancelled) {
          console.error('Error in autoSync:', error);
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [autoSync, fetchEvents]);

  // Periodic calendar sync and event refresh
  useEffect(() => {
    if (!autoSync) return;

    const syncInterval = setInterval(async () => {
      try {
        // Sync calendar in background
        await apiService.syncCalendar();
        // Refresh events after sync
        await fetchEvents(true);
      } catch (error) {
        console.error('Error in periodic sync:', error);
        // Still try to refresh events even if sync fails
        try {
          await fetchEvents(true);
        } catch (refreshError) {
          console.error('Error refreshing events:', refreshError);
        }
      }
    }, config.calendarSyncInterval);

    return () => clearInterval(syncInterval);
  }, [autoSync, fetchEvents]);

  // Sync when app comes to foreground
  useEffect(() => {
    if (!autoSync) return;

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App came to foreground, sync calendar and refresh events
        try {
          await apiService.syncCalendar();
          await fetchEvents(true);
        } catch (error) {
          console.error('Error syncing on app state change:', error);
          // Still try to refresh events even if sync fails
          try {
            await fetchEvents(true);
          } catch (refreshError) {
            console.error('Error refreshing events on app state change:', refreshError);
          }
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [autoSync, fetchEvents]);

  return {
    events,
    isLoading,
    isRefreshing,
    error,
    lastSync,
    isOffline,
    refresh: () => fetchEvents(true),
    syncCalendar,
  };
}

