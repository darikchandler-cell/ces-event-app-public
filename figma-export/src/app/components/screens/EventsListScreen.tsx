import { useState } from 'react';
import { Search, RefreshCw, WifiOff } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event } from '../../data/mockData';
import { format } from 'date-fns';
import { ThemeToggle } from '../ThemeToggle';

interface EventsListScreenProps {
  events: Event[];
  onEventClick: (event: Event) => void;
  onSkipEvent: (eventId: string) => void;
  onAddToRoute: (eventId: string) => void;
  onSearch: () => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  isOffline: boolean;
  lastSync: Date;
}

export function EventsListScreen({
  events,
  onEventClick,
  onSkipEvent,
  onAddToRoute,
  onSearch,
  currentTab,
  onTabChange,
  isOffline,
  lastSync
}: EventsListScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1500);
  };

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Upcoming Events"
      headerActions={
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={onSearch}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <Search className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          </button>
        </div>
      }
    >
      <div className="p-4 space-y-4">
        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700/50 rounded-lg p-3 flex items-start gap-3">
            <WifiOff className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-orange-800 dark:text-orange-200">
                Offline - Showing cached events
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-300 mt-1">
                Last updated: {format(lastSync, 'h:mm a')}
              </p>
            </div>
          </div>
        )}

        {/* Pull to Refresh Indicator */}
        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {events.length} events
          </p>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Events List */}
        {events.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-2">No upcoming events</p>
            <p className="text-sm text-gray-400 dark:text-gray-500">Pull down to refresh</p>
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={() => onEventClick(event)}
                showActions
                onSkip={() => onSkipEvent(event.id)}
                onAddToRoute={() => onAddToRoute(event.id)}
              />
            ))}
          </div>
        )}
      </div>
    </MobileLayout>
  );
}