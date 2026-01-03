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
  const previousFiltersRef = useRef<string>('');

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
    // Check if filters have changed - if so, clear cache to avoid stale filtered data
    const filtersKey = JSON.stringify(filters);
    const filtersChanged = previousFiltersRef.current !== filtersKey;
    if (filtersChanged) {
      previousFiltersRef.current = filtersKey;
      console.log(`[useEvents] Filters changed, clearing cache to fetch fresh data with new filters`);
      try {
        await AsyncStorage.removeItem(EVENTS_CACHE_KEY);
      } catch (error) {
        console.error('Error clearing cache on filter change:', error);
      }
    }
    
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
      // Try to load from cache first if not refreshing AND filters haven't changed
      // BUT: Always fetch fresh data to ensure we get all events
      // Cache might be stale or incomplete
      if (!isRefresh && !filtersChanged) {
        const hasCache = await loadCachedEvents();
        if (hasCache) {
          console.log(`[useEvents] Loaded ${events.length} events from cache, fetching fresh data...`);
          setIsLoading(false);
          // Still fetch in background to update cache, but don't block UI
          // Continue to API fetch below
        }
      }

      // Fetch from API with pagination support to ensure we get ALL events
      let allEvents: any[] = [];
      let currentPage = 1;
      let totalPages = 1;
      let totalEvents = 0;
      const maxPages = 20; // Safety limit
      
      console.log(`[useEvents] Starting fetch with filters:`, JSON.stringify(filters));
      console.log(`[useEvents] includeSkipped filter value:`, filters?.includeSkipped);
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:121',message:'Starting pagination fetch',data:{filters,includeSkipped:filters?.includeSkipped,isRefresh,maxPages},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      do {
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:128',message:'Fetching page',data:{currentPage,totalPages,accumulated:allEvents.length,requestLimit:500,requestFilters:filters,includeSkipped:filters?.includeSkipped},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        
        const requestFilters = {
          ...filters,
          limit: 500, // Request max per page
          page: currentPage,
        };
        console.log(`[useEvents] API request filters:`, JSON.stringify(requestFilters));
        
        const response = await apiService.getEvents(requestFilters);
        
        // Validate response
        if (!response || !response.events || !Array.isArray(response.events)) {
          throw new Error('Invalid response from server');
        }
        
        allEvents = allEvents.concat(response.events);
        totalPages = response.totalPages || 1;
        totalEvents = response.total || 0;
        const hasMore = (response as any).hasMore !== false; // Default to true if not specified
        const diagnostic = (response as any).diagnostic;
        
        console.log(`[useEvents] Page ${currentPage}/${totalPages}: API returned ${response.events.length} events, total: ${totalEvents || 'N/A'}, accumulated: ${allEvents.length}, hasMore: ${hasMore}`);
        console.log(`[useEvents] Pagination check: currentPage=${currentPage}, totalPages=${totalPages}, totalEvents=${totalEvents}, accumulated=${allEvents.length}, limit=${(response as any).limit || 'N/A'}`);
        if (diagnostic) {
          console.log(`[useEvents] DIAGNOSTIC: totalInDatabase=${diagnostic.totalInDatabase}, totalMatchingFilters=${diagnostic.totalMatchingFilters}, filteredOut=${diagnostic.filteredOut}, skippedCount=${diagnostic.skippedEventsCount}, includeSkipped=${diagnostic.includeSkipped}`);
          console.log(`[useEvents] DIAGNOSTIC: If filteredOut (${diagnostic.filteredOut}) ≈ skippedCount (${diagnostic.skippedEventsCount}), skipped filter is excluding events`);
        }
        
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:145',message:'Page response received',data:{currentPage,totalPages,eventsInResponse:response.events.length,responseTotal:totalEvents,responseLimit:(response as any).limit,responseHasMore:hasMore,accumulated:allEvents.length,diagnostic},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        
        // If we've fetched all pages or reached safety limit, stop
        if (currentPage >= totalPages || currentPage >= maxPages) {
          console.log(`[useEvents] Stopping pagination: currentPage (${currentPage}) >= totalPages (${totalPages}) or maxPages (${maxPages})`);
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:149',message:'Stopping pagination - page limit',data:{currentPage,totalPages,maxPages,accumulated:allEvents.length,expectedTotal:totalEvents},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
          // #endregion
          break;
        }
        
        // If all events fit in one request, we're done
        if (totalEvents > 0 && totalEvents <= allEvents.length) {
          console.log(`[useEvents] All events fetched: totalEvents (${totalEvents}) <= accumulated (${allEvents.length})`);
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:155',message:'Stopping pagination - all events fetched',data:{currentPage,totalPages,accumulated:allEvents.length,expectedTotal:totalEvents},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
          // #endregion
          break;
        }
        
        // If API explicitly says no more events, stop
        if (hasMore === false) {
          console.log(`[useEvents] API indicated no more events (hasMore: false)`);
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:161',message:'Stopping pagination - hasMore false',data:{currentPage,totalPages,accumulated:allEvents.length,expectedTotal:totalEvents},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
          // #endregion
          break;
        }
        
        // If we got fewer events than the limit, we've reached the end (even if totalPages says otherwise)
        const limit = (response as any).limit || 500;
        if (response.events.length < limit) {
          console.log(`[useEvents] Reached end of data: received ${response.events.length} events, limit is ${limit}`);
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:167',message:'Stopping pagination - fewer events than limit',data:{currentPage,totalPages,eventsReceived:response.events.length,limit,accumulated:allEvents.length,expectedTotal:totalEvents},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
          // #endregion
          break;
        }
        
        currentPage++;
      } while (currentPage <= totalPages && currentPage < maxPages);
      
      console.log(`[useEvents] Fetched ${allEvents.length} total events across ${currentPage} page(s), totalPages: ${totalPages}, expectedTotal: ${totalEvents}`);
      
      // Warn if we didn't get all events
      if (totalEvents > 0 && totalEvents > allEvents.length) {
        console.warn(`[useEvents] WARNING: Only received ${allEvents.length} of ${totalEvents} total events. Some events may be missing.`);
        console.warn(`[useEvents] WARNING: This suggests pagination may have stopped early. Check totalPages calculation.`);
      }
      
      // Log final state for debugging
      console.log(`[useEvents] FINAL STATE: accumulated=${allEvents.length}, expectedTotal=${totalEvents}, pagesFetched=${currentPage}, totalPages=${totalPages}`);
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:176',message:'Pagination complete',data:{accumulated:allEvents.length,expectedTotal:totalEvents,pagesFetched:currentPage,totalPages,hasWarning:totalEvents>0&&totalEvents>allEvents.length},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      
      // Transform API response to Event type with validation
      const transformedEvents: Event[] = allEvents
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
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'mobile/hooks/useEvents.ts:212',message:'Setting events state',data:{transformedEventsCount:transformedEvents.length,rawEventsCount:allEvents.length,isRefresh},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'E'})}).catch(()=>{});
      // #endregion
      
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

