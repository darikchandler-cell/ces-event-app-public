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
import { mockEvents, Event } from './data/mockData';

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
        toast.success('Sync complete', { duration: 2000 });
      }, 1500);
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error('No internet connection', { duration: 3000 });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAccessCodeSubmit = (code: string) => {
    // Simulate validation
    if (code === 'CES2025' || code.length >= 6) {
      setAccessCode(code);
      setCurrentScreen('email-registration');
    } else {
      toast.error('Invalid access code', { duration: 3000 });
    }
  };

  const handleEmailSubmit = (email: string) => {
    setUserEmail(email);
    setIsAuthenticated(true);
    setCurrentScreen('events');
    toast.success('Welcome to CES Navigator!', { duration: 3000 });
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

  const handleSkipEvent = (eventId: string) => {
    setSkippedEvents([...skippedEvents, eventId]);
    toast.success('Event skipped', { duration: 2000 });
  };

  const handleAddToRoute = (eventId: string) => {
    if (!routeEvents.includes(eventId)) {
      setRouteEvents([...routeEvents, eventId]);
      toast.success('Added to route', { duration: 2000 });
    }
  };

  const handleStarEvent = (eventId: string) => {
    if (!starredEvents.includes(eventId)) {
      setStarredEvents([...starredEvents, eventId]);
      toast.success('Event starred', { duration: 2000 });
    }
  };

  const handleUnstarEvent = (eventId: string) => {
    setStarredEvents(starredEvents.filter(id => id !== eventId));
    toast.success('Event unstarred', { duration: 2000 });
  };

  const handleRemoveFromRoute = (eventId: string) => {
    setRouteEvents(routeEvents.filter(id => id !== eventId));
    toast.success('Removed from route', { duration: 2000 });
  };

  const handleSelectAllEvents = (eventIds: string[]) => {
    const newEvents = eventIds.filter(id => !routeEvents.includes(id));
    if (newEvents.length > 0) {
      setRouteEvents([...routeEvents, ...newEvents]);
      toast.success(`Added ${newEvents.length} event${newEvents.length === 1 ? '' : 's'} to route`, { duration: 2000 });
    }
  };

  const handleDeselectAllEvents = (eventIds: string[]) => {
    const removedCount = eventIds.filter(id => routeEvents.includes(id)).length;
    if (removedCount > 0) {
      setRouteEvents(routeEvents.filter(id => !eventIds.includes(id)));
      toast.success(`Removed ${removedCount} event${removedCount === 1 ? '' : 's'} from route`, { duration: 2000 });
    }
  };

  const handleOptimizeRoute = () => {
    // Simulate route optimization
    const optimizeToastId = toast.info('Optimizing route...');
    setTimeout(() => {
      // Sort by time for simple optimization
      const sortedEvents = [...routeEvents].sort((a, b) => {
        const eventA = mockEvents.find(e => e.id === a);
        const eventB = mockEvents.find(e => e.id === b);
        return (eventA?.startTime.getTime() || 0) - (eventB?.startTime.getTime() || 0);
      });
      setRouteEvents(sortedEvents);
      toast.dismiss(optimizeToastId);
      toast.success('Route optimized - Saves 45 minutes!', { duration: 3000 });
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
    toast.success('Signed out successfully', { duration: 2000 });
  };

  const availableEvents = mockEvents.filter(e => !skippedEvents.includes(e.id));

  // Render screens based on authentication
  if (!isAuthenticated) {
    switch (currentScreen) {
      case 'welcome':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <WelcomeScreen onGetStarted={() => setCurrentScreen('access-code')} />
            <Toaster 
              richColors 
              position="top-center" 
              limit={3}
              toastOptions={{
                duration: 3000,
              }}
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
              position="top-center" 
              limit={3}
              toastOptions={{
                duration: 3000,
              }}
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
              position="top-center" 
              limit={3}
              toastOptions={{
                duration: 3000,
              }}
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
          skippedEvents={skippedEvents.map(id => mockEvents.find(e => e.id === id)!).filter(Boolean)}
          onStarEvent={handleStarEvent}
          onUnstarEvent={handleUnstarEvent}
        />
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
          skippedEvents={skippedEvents.map(id => mockEvents.find(e => e.id === id)!).filter(Boolean)}
          onRestoreEvent={(eventId) => {
            setSkippedEvents(skippedEvents.filter(id => id !== eventId));
            toast.success('Event restored', { duration: 2000 });
          }}
          lastSync={lastSync}
          onSyncNow={() => {
            const syncToastId = toast.info('Syncing events...');
            setTimeout(() => {
              setLastSync(new Date());
              toast.dismiss(syncToastId);
              toast.success('Sync complete', { duration: 2000 });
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
            toast.success('Conflict resolved', { duration: 2000 });
          }}
          onSkipBoth={() => {
            handleRemoveFromRoute(conflictingEvents[0].id);
            handleRemoveFromRoute(conflictingEvents[1].id);
            setCurrentScreen('plan');
            toast.success('Both events removed from route', { duration: 2000 });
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
            toast.success('Navigation started', { duration: 2000 });
          }}
        />
      )}

      <Toaster 
        richColors 
        position="top-center" 
        limit={3}
        toastOptions={{
          duration: 3000,
        }}
      />
    </ThemeProvider>
  );
}

export default App;