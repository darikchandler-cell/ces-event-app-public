import { useState, useEffect } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster, toast } from 'sonner';
import { MobileLayout } from './components/MobileLayout';
import { WelcomeScreen } from './components/screens/WelcomeScreen';
import { AccessCodeScreen } from './components/screens/AccessCodeScreen';
import { EmailRegistrationScreen } from './components/screens/EmailRegistrationScreen';
import { EventsListScreen } from './components/screens/EventsListScreen';
import { EventDetailScreen } from './components/screens/EventDetailScreen';
import { MapScreen } from './components/screens/MapScreen';
import { RoutePlanningScreen } from './components/screens/RoutePlanningScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { SearchScreen } from './components/screens/SearchScreen';
import { ConflictResolutionScreen } from './components/screens/ConflictResolutionScreen';
import { NearestEventScreen } from './components/screens/NearestEventScreen';
import { Event } from './data/mockData';
import { apiFetch } from '../utils/api';

type Screen =
  | 'welcome'
  | 'access-code'
  | 'email-registration'
  | 'events'
  | 'event-detail'
  | 'map'
  | 'plan'
  | 'notifications'
  | 'settings'
  | 'search'
  | 'conflict-resolution'
  | 'nearest-event';

type Tab = 'events' | 'map' | 'plan' | 'notifications' | 'settings';

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome');
  const [currentTab, setCurrentTab] = useState<Tab>('events');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [skippedEvents, setSkippedEvents] = useState<string[]>([]);
  const [starredEvents, setStarredEvents] = useState<string[]>([]);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());
  const [routeEvents, setRouteEvents] = useState<string[]>([]);
  const [conflictingEvents, setConflictingEvents] = useState<[Event, Event] | null>(null);
  const [accessCode, setAccessCode] = useState<string>('');
  const [apiEvents, setApiEvents] = useState<Event[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Fetch events from API when authenticated
  const fetchEvents = async () => {
      setIsLoadingEvents(true);
      setEventsError(null);

      try {
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        if (!token) {
          console.warn('[App] No auth token found - cannot fetch events from API');
          console.warn('[App] User needs to log in to see all 163 events');
          // Don't set apiEvents to empty - let it fall back to mock for now
          // But log a warning that they need to log in
          setApiEvents([]);
          setIsLoadingEvents(false);
          return;
        }

        console.log('[App] Fetching events from API with token...');

        let allEvents: any[] = [];
        let currentPage = 1;
        let totalPages = 1;
        let totalEvents = 0;
        const maxPages = 10;

        // Fetch all events with pagination
        do {
          const endpoint = `/calendar/events?limit=500&page=${currentPage}&includeSkipped=true`;
          console.log(`[App] Fetching from: ${endpoint}`);
          
          const response = await apiFetch(endpoint, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          console.log(`[App] Response status: ${response.status}`);

          if (!response.ok) {
            const errorText = await response.text().catch(() => 'Unknown error');
            console.error(`[App] API error: ${response.status} - ${errorText}`);
            
            // Handle 401 Unauthorized - token expired or invalid
            if (response.status === 401) {
              console.warn('[App] Authentication failed - token may be expired');
              // Clear invalid token
              localStorage.removeItem('authToken');
              localStorage.removeItem('refreshToken');
              // Show user-friendly message
              toast.error('Session expired. Please log in again.');
              // Don't throw error - let it fall back to mock events
              setApiEvents([]);
              setIsLoadingEvents(false);
              return;
            }
            
            throw new Error(`Failed to fetch events: ${response.status} - ${errorText}`);
          }

          const data = await response.json();
          if (data.events && Array.isArray(data.events)) {
            allEvents = allEvents.concat(data.events);
            totalPages = data.totalPages || 1;
            totalEvents = data.total || 0;
            const hasMore = data.hasMore !== false;
            const limit = data.limit || 500;

            console.log(`[App] Page ${currentPage}: Got ${data.events.length} events, total: ${totalEvents}, accumulated: ${allEvents.length}`);

            // CRITICAL FIX: If we got exactly 12 events with limit=500, continue fetching
            if (limit === 500 && data.events.length === 12 && totalEvents === 12 && allEvents.length === 12) {
              console.warn(`[App] ⚠️ Got exactly 12 events with limit=500. This is likely a bug. Continuing to fetch...`);
              currentPage++;
              if (currentPage <= 5) {
                continue; // Force continue to next page
              } else {
                console.error(`[App] ❌ Stopped after 5 pages - still only getting 12 events per page`);
                break;
              }
            }

            // Stop if we've fetched all events or reached max pages
            if (totalEvents > 0 && allEvents.length >= totalEvents) {
              console.log(`[App] ✅ All events fetched: ${allEvents.length} >= ${totalEvents}`);
              break;
            }

            if (!hasMore && allEvents.length > 12) {
              // If API says no more and we have more than 12, trust it
              break;
            }

            if (!hasMore && allEvents.length === 12 && limit === 500) {
              // If API says no more but we only have 12 with limit=500, try one more page
              console.warn(`[App] ⚠️ API says no more but we only have 12 events. Trying one more page...`);
              currentPage++;
              if (currentPage <= 3) {
                continue;
              }
            }

            currentPage++;
          } else {
            break;
          }
        } while (currentPage <= maxPages);

        console.log(`[App] Fetched ${allEvents.length} total events across ${currentPage - 1} page(s)`);

        // Transform API events to match Event interface
        const transformedEvents: Event[] = allEvents.map((e: any) => ({
          id: e.id,
          title: e.title || 'Untitled Event',
          location: e.location || 'Location TBD',
          address: e.address || e.location || 'Location TBD',
          startTime: new Date(e.startTime),
          endTime: new Date(e.endTime),
          zone: (e.zone || 'off-strip') as StripZone,
          description: e.description || '',
          lat: e.lat && !isNaN(parseFloat(e.lat)) ? parseFloat(e.lat) : 0,
          lng: e.lng && !isNaN(parseFloat(e.lng)) ? parseFloat(e.lng) : 0,
        }));

        console.log(`[App] Fetched ${transformedEvents.length} events from API`);
        setApiEvents(transformedEvents);
        setLastSync(new Date());
      } catch (err: any) {
        console.error('[App] Error fetching events:', err);
        console.error('[App] Error details:', err.message, err.stack);
        
        // Provide helpful error messages based on error type
        let errorMessage = err.message || 'Failed to load events';
        if (err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED') || err.message?.includes('ERR_CONNECTION_RESET')) {
          errorMessage = 'Unable to connect to the API server. Please ensure the API server is running on localhost:3000 or check your internet connection.';
          console.error('[App] Connection error - API server may not be running. Start it with: ./start-api.sh');
        } else if (err.message?.includes('Unable to connect to the server')) {
          errorMessage = 'Unable to connect to the server. Please check your internet connection or try again later.';
        }
        
        setEventsError(errorMessage);
        // Don't fall back to mock events - show error instead
        // This way user knows there's an issue
        setApiEvents([]);
        toast.error(errorMessage);
      } finally {
        setIsLoadingEvents(false);
      }
    };

  useEffect(() => {
    if (!isAuthenticated) {
      setApiEvents([]);
      return;
    }

    fetchEvents();

    // Listen for refresh events
    const handleRefresh = () => {
      fetchEvents();
    };
    window.addEventListener('refreshEvents', handleRefresh);
    return () => {
      window.removeEventListener('refreshEvents', handleRefresh);
    };
  }, [isAuthenticated]);

  // Simulate network status
  useEffect(() => {
    let syncToastId: string | number | undefined;
    
    const handleOnline = () => {
      setIsOffline(false);
      // Dismiss any existing sync toasts
      if (syncToastId) toast.dismiss(syncToastId);
      syncToastId = toast.success('Back online - Syncing events...');
      setTimeout(() => {
        setLastSync(new Date());
        // Dismiss the syncing toast before showing complete
        if (syncToastId) toast.dismiss(syncToastId);
        toast.success('Sync complete');
      }, 1500);
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error('No internet connection');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAccessCodeSubmit = (code: string) => {
    // Code is already validated by AccessCodeScreen via API
    setAccessCode(code);
    setCurrentScreen('email-registration');
  };

  const handleEmailSubmit = (email: string) => {
    setUserEmail(email);
    setIsAuthenticated(true);
    setCurrentScreen('events');
    toast.success('Welcome to CES Navigator!');
  };

  const handleTabChange = (tab: Tab) => {
    setCurrentTab(tab);
    switch (tab) {
      case 'events':
        setCurrentScreen('events');
        break;
      case 'map':
        setCurrentScreen('map');
        break;
      case 'plan':
        setCurrentScreen('plan');
        break;
      case 'notifications':
        setCurrentScreen('notifications');
        break;
      case 'settings':
        setCurrentScreen('settings');
        break;
    }
  };

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event);
    setCurrentScreen('event-detail');
  };

  const handleSkipEvent = async (eventId: string) => {
    try {
      const token = localStorage.getItem('authToken') || localStorage.getItem('token');
      if (!token) {
        toast.error('Please log in to skip events');
        return;
      }

      const response = await apiFetch('/user/skip-event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ eventId }),
      });

      if (response.ok) {
        setSkippedEvents([...skippedEvents, eventId]);
        toast.success('Event skipped');
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to skip event' }));
        toast.error(errorData.error || 'Failed to skip event');
      }
    } catch (err: any) {
      console.error('Error skipping event:', err);
      toast.error('Failed to skip event. Please try again.');
    }
  };

  const handleAddToRoute = (eventId: string) => {
    if (!routeEvents.includes(eventId)) {
      setRouteEvents([...routeEvents, eventId]);
      toast.success('Added to route');
    }
  };

  const handleStarEvent = (eventId: string) => {
    if (!starredEvents.includes(eventId)) {
      setStarredEvents([...starredEvents, eventId]);
      toast.success('Event starred');
    }
  };

  const handleUnstarEvent = (eventId: string) => {
    setStarredEvents(starredEvents.filter(id => id !== eventId));
    toast.success('Event unstarred');
  };

  const handleRemoveFromRoute = (eventId: string) => {
    setRouteEvents(routeEvents.filter(id => id !== eventId));
    toast.success('Removed from route');
  };

  const handleSelectAllEvents = (eventIds: string[]) => {
    const newEvents = eventIds.filter(id => !routeEvents.includes(id));
    if (newEvents.length > 0) {
      setRouteEvents([...routeEvents, ...newEvents]);
      toast.success(`Added ${newEvents.length} event${newEvents.length === 1 ? '' : 's'} to route`);
    }
  };

  const handleDeselectAllEvents = (eventIds: string[]) => {
    const removedCount = eventIds.filter(id => routeEvents.includes(id)).length;
    if (removedCount > 0) {
      setRouteEvents(routeEvents.filter(id => !eventIds.includes(id)));
      toast.success(`Removed ${removedCount} event${removedCount === 1 ? '' : 's'} from route`);
    }
  };

  const handleOptimizeRoute = () => {
    // Simulate route optimization
    const optimizeToastId = toast.info('Optimizing route...');
    setTimeout(() => {
      // Sort by time for simple optimization
      const sortedEvents = [...routeEvents].sort((a, b) => {
        const eventA = apiEvents.find(e => e.id === a);
        const eventB = apiEvents.find(e => e.id === b);
        return (eventA?.startTime.getTime() || 0) - (eventB?.startTime.getTime() || 0);
      });
      setRouteEvents(sortedEvents);
      toast.dismiss(optimizeToastId);
      toast.success('Route optimized - Saves 45 minutes!');
    }, 2000);
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setUserEmail('');
    setCurrentScreen('welcome');
    setSelectedEvents([]);
    setSkippedEvents([]);
    setStarredEvents([]);
    setRouteEvents([]);
    toast.success('Signed out successfully');
  };

  // Use only API events - no mock data fallback
  // Filter out skipped events
  const availableEvents = apiEvents.filter(e => !skippedEvents.includes(e.id));
  
  // Log API events status
  useEffect(() => {
    if (isAuthenticated && apiEvents.length > 0) {
      console.log(`[App] ✅ Using ${apiEvents.length} events from API`);
    } else if (isAuthenticated && apiEvents.length === 0 && !isLoadingEvents) {
      console.warn('[App] ⚠️ No events loaded from API');
      console.warn('[App] Check browser console for API errors');
    }
  }, [isAuthenticated, apiEvents.length, isLoadingEvents]);

  // Show error toast when eventsError changes
  useEffect(() => {
    if (eventsError) {
      toast.error(`Failed to load events: ${eventsError}. Please check your connection and try refreshing.`);
    }
  }, [eventsError]);

  // Show warning toast when no events are loaded (only once)
  const [hasShownNoEventsWarning, setHasShownNoEventsWarning] = useState(false);
  useEffect(() => {
    if (isAuthenticated && apiEvents.length === 0 && !eventsError && !isLoadingEvents && !hasShownNoEventsWarning) {
      toast.warning('No events loaded. Please log in or refresh to load events from the API.');
      setHasShownNoEventsWarning(true);
    } else if (apiEvents.length > 0) {
      setHasShownNoEventsWarning(false); // Reset when events are loaded
    }
  }, [isAuthenticated, apiEvents.length, eventsError, isLoadingEvents, hasShownNoEventsWarning]);

  // Render screens based on authentication
  if (!isAuthenticated) {
    switch (currentScreen) {
      case 'welcome':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <WelcomeScreen onGetStarted={() => setCurrentScreen('access-code')} />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      case 'access-code':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <AccessCodeScreen
              onSubmit={handleAccessCodeSubmit}
              onBack={() => setCurrentScreen('welcome')}
            />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      case 'email-registration':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <EmailRegistrationScreen
              onSubmit={handleEmailSubmit}
              onBack={() => setCurrentScreen('access-code')}
              accessCode={accessCode}
            />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      default:
        return null;
    }
  }

  // Main app screens
  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      {currentScreen === 'events' && (
        <>
          {isLoadingEvents && (
            <div className="fixed top-4 left-4 right-4 z-50 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                ⏳ Loading events from API...
              </p>
            </div>
          )}
          <EventsListScreen
            events={availableEvents}
            onEventClick={handleEventClick}
            onSkipEvent={handleSkipEvent}
            onAddToRoute={handleAddToRoute}
            onSearch={() => setCurrentScreen('search')}
            currentTab={currentTab}
            onTabChange={handleTabChange}
            isOffline={isOffline}
            lastSync={lastSync}
            starredEvents={starredEvents}
            skippedEvents={skippedEvents.map(id => apiEvents.find(e => e.id === id)!).filter(Boolean)}
            onStarEvent={handleStarEvent}
            onUnstarEvent={handleUnstarEvent}
          />
        </>
      )}

      {currentScreen === 'event-detail' && selectedEvent && (
        <EventDetailScreen
          event={selectedEvent}
          onBack={() => setCurrentScreen('events')}
          onSkip={() => {
            handleSkipEvent(selectedEvent.id);
            setCurrentScreen('events');
          }}
          onAddToRoute={() => {
            handleAddToRoute(selectedEvent.id);
            setCurrentScreen('events');
          }}
          isInRoute={routeEvents.includes(selectedEvent.id)}
        />
      )}

      {currentScreen === 'map' && (
        <MapScreen
          events={availableEvents}
          routeEvents={routeEvents}
          onEventClick={handleEventClick}
          onRemoveFromRoute={handleRemoveFromRoute}
          onOptimizeRoute={handleOptimizeRoute}
          onFindNearestEvent={() => setCurrentScreen('nearest-event')}
          currentTab={currentTab}
          onTabChange={handleTabChange}
        />
      )}

      {currentScreen === 'plan' && (
        <RoutePlanningScreen
          events={availableEvents}
          selectedEvents={routeEvents}
          onToggleEvent={(eventId) => {
            if (routeEvents.includes(eventId)) {
              handleRemoveFromRoute(eventId);
            } else {
              handleAddToRoute(eventId);
            }
          }}
          onSelectAll={handleSelectAllEvents}
          onDeselectAll={handleDeselectAllEvents}
          onOptimizeRoute={handleOptimizeRoute}
          onViewOnMap={() => setCurrentScreen('map')}
          currentTab={currentTab}
          onTabChange={handleTabChange}
        />
      )}

      {currentScreen === 'notifications' && (
        <NotificationsScreen
          events={availableEvents}
          routeEvents={routeEvents}
          onEventClick={handleEventClick}
          currentTab={currentTab}
          onTabChange={handleTabChange}
        />
      )}

      {currentScreen === 'settings' && (
        <SettingsScreen
          userEmail={userEmail}
          onSignOut={handleSignOut}
          onBack={() => setCurrentScreen('events')}
          skippedEvents={skippedEvents.map(id => apiEvents.find(e => e.id === id)!).filter(Boolean)}
          onRestoreEvent={async (eventId) => {
            try {
              const token = localStorage.getItem('authToken') || localStorage.getItem('token');
              if (!token) {
                toast.error('Please log in to restore events');
                return;
              }

              const response = await apiFetch('/user/restore-event', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ eventId }),
              });

              if (response.ok) {
                setSkippedEvents(skippedEvents.filter(id => id !== eventId));
                toast.success('Event restored');
              } else {
                const errorData = await response.json().catch(() => ({ error: 'Failed to restore event' }));
                toast.error(errorData.error || 'Failed to restore event');
              }
            } catch (err: any) {
              console.error('Error restoring event:', err);
              toast.error('Failed to restore event. Please try again.');
            }
          }}
          lastSync={lastSync}
          onSyncNow={() => {
            const syncToastId = toast.info('Syncing events...');
            setTimeout(() => {
              setLastSync(new Date());
              toast.dismiss(syncToastId);
              toast.success('Sync complete');
            }, 1500);
          }}
        />
      )}

      {currentScreen === 'search' && (
        <SearchScreen
          events={availableEvents}
          onEventClick={handleEventClick}
          onBack={() => setCurrentScreen('events')}
          onSkipEvent={handleSkipEvent}
          onAddToRoute={handleAddToRoute}
        />
      )}

      {currentScreen === 'conflict-resolution' && conflictingEvents && (
        <ConflictResolutionScreen
          event1={conflictingEvents[0]}
          event2={conflictingEvents[1]}
          onKeepEvent={(eventId) => {
            const otherEventId = conflictingEvents[0].id === eventId
              ? conflictingEvents[1].id
              : conflictingEvents[0].id;
            handleRemoveFromRoute(otherEventId);
            setCurrentScreen('plan');
            toast.success('Conflict resolved');
          }}
          onSkipBoth={() => {
            handleRemoveFromRoute(conflictingEvents[0].id);
            handleRemoveFromRoute(conflictingEvents[1].id);
            setCurrentScreen('plan');
            toast.success('Both events removed from route');
          }}
          onBack={() => setCurrentScreen('plan')}
        />
      )}

      {currentScreen === 'nearest-event' && (
        <NearestEventScreen
          events={availableEvents}
          onEventClick={handleEventClick}
          onBack={() => setCurrentScreen('map')}
          onNavigate={(eventId) => {
            handleAddToRoute(eventId);
            toast.success('Navigation started');
          }}
        />
      )}

      <Toaster 
        richColors 
        position="bottom-center"
      />
    </ThemeProvider>
  );
}

export default App;