import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { Event } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationService } from '../services/notifications';
import { useAuth } from './useAuth';

const EVENTS_CACHE_KEY = 'events_cache';
const CACHE_EXPIRY = 15 * 60 * 1000; // 15 minutes

interface UseEventsOptions {
  autoSync?: boolean;
  filters?: {
    startDate?: string;
    endDate?: string;
    zone?: string;
    search?: string;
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

  const loadCachedEvents = async () => {
    try {
      const cached = await AsyncStorage.getItem(EVENTS_CACHE_KEY);
      if (cached) {
        const { events: cachedEvents, timestamp } = JSON.parse(cached);
        if (!cachedEvents || !Array.isArray(cachedEvents)) {
          return false;
        }
        const cacheAge = Date.now() - timestamp;
        if (cacheAge < CACHE_EXPIRY) {
          // Transform dates back from strings
          const transformedEvents = cachedEvents.map((e: any) => ({
            ...e,
            startTime: e.startTime ? new Date(e.startTime) : new Date(),
            endTime: e.endTime ? new Date(e.endTime) : new Date(),
          }));
          setEvents(transformedEvents);
          setLastSync(new Date(timestamp));
          return true;
        }
      }
    } catch (error) {
      console.error('Error loading cached events:', error);
    }
    return false;
  };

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
        }
      }

      // Fetch from API
      const response = await apiService.getEvents(filters);
      
      // Validate response
      if (!response || !response.events || !Array.isArray(response.events)) {
        throw new Error('Invalid response from server');
      }
      
      // Transform API response to Event type
      const transformedEvents: Event[] = response.events
        .filter((e: any) => e && e.id && e.title) // Filter out invalid events
        .map((e: any) => ({
          id: e.id,
          title: e.title || 'Untitled Event',
          location: e.location || 'Location TBD',
          address: e.address || e.location || 'Location TBD',
          startTime: e.startTime ? new Date(e.startTime) : new Date(),
          endTime: e.endTime ? new Date(e.endTime) : new Date(),
          zone: e.zone || 'off-strip',
          description: e.description || '',
          lat: e.lat && !isNaN(parseFloat(e.lat)) ? parseFloat(e.lat) : 0,
          lng: e.lng && !isNaN(parseFloat(e.lng)) ? parseFloat(e.lng) : 0,
        }));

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
      setError(err.message || 'Failed to load events');
      setIsOffline(true);
      
      // Fallback to cache if available
      if (!isRefresh) {
        await loadCachedEvents();
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [filters]);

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
      fetchEvents();
    }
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

