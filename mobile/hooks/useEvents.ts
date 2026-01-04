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
          limit: 500, // CRITICAL: Always request max per page to get all events
          page: currentPage,
        };
        console.log(`[useEvents] API request filters:`, JSON.stringify(requestFilters));
        console.log(`[useEvents] CRITICAL: Requesting limit=${requestFilters.limit}, page=${requestFilters.page} to fetch all events`);
        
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
        
        // CRITICAL FIX: Continue pagination until we've fetched ALL events
        // Don't stop based on totalPages alone - it might be calculated incorrectly
        
        const limit = (response as any).limit || 500;
        console.log(`[useEvents] Page ${currentPage}: received ${response.events.length} events, limit=${limit}, total=${totalEvents}, accumulated=${allEvents.length}, hasMore=${hasMore}`);
        
        // Stop conditions (in order of priority):
        // 1. Reached safety limit
        if (currentPage >= maxPages) {
          console.warn(`[useEvents] ⚠️ Reached maxPages limit (${maxPages}), stopping`);
          break;
        }
        
        // 2. Fetched all expected events
        // CRITICAL FIX: If we got exactly 12 events with limit=500, something is wrong
        // The API might be incorrectly reporting total=12 or limiting results
        if (totalEvents > 0 && allEvents.length >= totalEvents) {
          // If we requested limit=500 but only got 12 events, this is suspicious
          if (limit === 500 && response.events.length === 12 && totalEvents === 12 && allEvents.length === 12) {
            console.error(`[useEvents] ❌ CRITICAL: Got exactly 12 events with limit=500 and total=12. This is likely a bug.`);
            console.error(`[useEvents] Attempting to fetch page 2 anyway to get all events...`);
            // Force continue to next page - don't trust the total
            currentPage++;
            if (currentPage <= 5) {
              // Try up to 5 pages to get all events
              continue;
            } else {
              console.error(`[useEvents] ❌ Stopped after 5 pages - still only getting 12 events per page`);
              break;
            }
          } else {
            console.log(`[useEvents] ✅ All events fetched: ${allEvents.length} >= ${totalEvents}`);
            break;
          }
        }
        
        // 3. API explicitly says no more events
        if (hasMore === false) {
          // If we only have 12 events but requested 500, something is wrong
          if (limit === 500 && allEvents.length === 12) {
            console.warn(`[useEvents] ⚠️ WARNING: API says no more but we only have 12 events (requested 500). Trying one more page...`);
            currentPage++;
            if (currentPage <= 3) {
              continue; // Try one more page
            }
          }
          console.log(`[useEvents] API indicated no more events (hasMore: false)`);
          break;
        }
        
        // Continue to next page
        console.log(`[useEvents] Continuing to page ${currentPage + 1}...`);
        currentPage++;
        
        // CRITICAL: Loop continues until we have all events or hit a stop condition above
      } while (true);
      
      console.log(`[useEvents] Fetched ${allEvents.length} total events across ${currentPage} page(s), totalPages: ${totalPages}, expectedTotal: ${totalEvents}`);
      
      // CRITICAL: Warn if we didn't get all events
      if (totalEvents > 0 && totalEvents > allEvents.length) {
        console.error(`[useEvents] ❌ CRITICAL ERROR: Only received ${allEvents.length} of ${totalEvents} total events!`);
        console.error(`[useEvents] Missing ${totalEvents - allEvents.length} events. Pagination stopped early.`);
        console.error(`[useEvents] Pages fetched: ${currentPage}, Total pages: ${totalPages}`);
        console.error(`[useEvents] This is the bug causing only ${allEvents.length} events to show instead of ${totalEvents}`);
      }
      
      // CRITICAL: Auto-clear cache if we only got 12 events but total is 160+
      // This auto-fixes the stale cache issue
      if (allEvents.length === 12 && totalEvents >= 160) {
        console.error(`[useEvents] ❌ CRITICAL: Only 12 events fetched but total is ${totalEvents}!`);
        console.error(`[useEvents] This indicates stale cache. Auto-clearing cache...`);
        try {
          await AsyncStorage.removeItem(EVENTS_CACHE_KEY);
          console.log(`[useEvents] ✅ Cache cleared. Pull to refresh to get all ${totalEvents} events.`);
        } catch (clearError) {
          console.error(`[useEvents] Error clearing cache:`, clearError);
        }
      } else if (allEvents.length === 12 && totalEvents > 12) {
        console.error(`[useEvents] ❌ CRITICAL: Only 12 events fetched! Total expected: ${totalEvents}`);
        console.error(`[useEvents] Pages fetched: ${currentPage}, Total pages: ${totalPages}`);
        console.error(`[useEvents] Pagination may have stopped early.`);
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

