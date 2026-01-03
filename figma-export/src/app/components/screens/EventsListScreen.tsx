import { useState } from 'react';
import { RefreshCw, WifiOff, Star, Eye, EyeOff, Filter } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event, StripZone } from '../../data/mockData';
import { format, isToday, isTomorrow } from 'date-fns';
import { ThemeToggle } from '../ThemeToggle';
import { AddEventButton } from '../AddEventButton';
import { AddEventModal } from '../AddEventModal';
import { FilterPopup } from '../FilterPopup';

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
  onCameraClick?: () => void;
  starredEvents?: string[];
  onStarEvent?: (eventId: string) => void;
  onUnstarEvent?: (eventId: string) => void;
  skippedEvents?: Event[];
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
  lastSync,
  onCameraClick,
  starredEvents = [],
  onStarEvent,
  onUnstarEvent,
  skippedEvents = []
}: EventsListScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [showSkippedEvents, setShowSkippedEvents] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [selectedZones, setSelectedZones] = useState<StripZone[]>([]);
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'all' | 'today' | 'tomorrow' | 'week'>('all');
  const [selectedHourFilter, setSelectedHourFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [showFilterPopup, setShowFilterPopup] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1500);
  };

  // Combine events with skipped events if showing skipped
  let allEvents = showSkippedEvents 
    ? [...events, ...skippedEvents.filter(e => !events.find(ev => ev.id === e.id))]
    : events;

  // Filter events based on search query
  let filteredEvents = searchQuery === '' 
    ? allEvents 
    : allEvents.filter(event =>
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );

  // Apply starred filter
  if (showStarredOnly) {
    filteredEvents = filteredEvents.filter(event => starredEvents.includes(event.id));
  }

  // Apply zone filter
  if (selectedZones.length > 0) {
    filteredEvents = filteredEvents.filter(event => selectedZones.includes(event.zone));
  }

  // Apply time filter
  if (selectedTimeFilter === 'today') {
    filteredEvents = filteredEvents.filter(event => isToday(event.startTime));
  } else if (selectedTimeFilter === 'tomorrow') {
    filteredEvents = filteredEvents.filter(event => isTomorrow(event.startTime));
  } else if (selectedTimeFilter === 'week') {
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    filteredEvents = filteredEvents.filter(event => event.startTime <= weekFromNow);
  }

  // Apply hour filter
  if (selectedHourFilter !== 'all') {
    filteredEvents = filteredEvents.filter(event => {
      const hour = new Date(event.startTime).getHours();
      switch (selectedHourFilter) {
        case 'morning':
          return hour >= 6 && hour < 12;
        case 'afternoon':
          return hour >= 12 && hour < 17;
        case 'evening':
          return hour >= 17 && hour < 21;
        case 'night':
          return hour >= 21 || hour < 6;
        default:
          return true;
      }
    });
  }


  const clearFilters = () => {
    setSelectedZones([]);
    setSelectedTimeFilter('all');
    setSelectedHourFilter('all');
    setShowStarredOnly(false);
  };

  const handleApplyFilters = (zones: StripZone[], timeFilter: 'all' | 'today' | 'tomorrow' | 'week', hourFilter: 'all' | 'morning' | 'afternoon' | 'evening' | 'night') => {
    setSelectedZones(zones);
    setSelectedTimeFilter(timeFilter);
    setSelectedHourFilter(hourFilter);
  };

  const hasActiveFilters = selectedZones.length > 0 || selectedTimeFilter !== 'all' || selectedHourFilter !== 'all' || showStarredOnly;

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      showSearchBar={true}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      onCameraClick={onCameraClick}
      searchPlaceholder="Search events..."
      events={events}
      headerActions={
        <div className="flex items-center gap-2">
          <AddEventButton onClick={() => setShowAddEventModal(true)} />
          <ThemeToggle />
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

        {/* Event Count and Filters */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
              {filteredEvents.length} {showStarredOnly ? 'priority' : searchQuery ? 'results' : 'events'}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowStarredOnly(!showStarredOnly)}
                className={`
                  flex items-center justify-center px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${showStarredOnly
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                title={showStarredOnly ? 'Show all events' : 'Show starred events only'}
              >
                <Star className={`w-4 h-4 ${showStarredOnly ? 'fill-yellow-500 text-yellow-500' : ''}`} />
              </button>
              <button
                onClick={() => setShowSkippedEvents(!showSkippedEvents)}
                className={`
                  flex items-center justify-center px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${showSkippedEvents
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                title={showSkippedEvents ? 'Hide skipped events' : 'Show skipped events'}
              >
                {showSkippedEvents ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={() => setShowFilterPopup(true)}
                className={`
                  flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${hasActiveFilters
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                title="Show filters"
              >
                <Filter className="w-4 h-4" />
                <span className={`w-1.5 h-1.5 bg-blue-600 rounded-full ${hasActiveFilters ? 'opacity-100' : 'opacity-0'}`}></span>
              </button>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors disabled:opacity-50"
                title={isRefreshing ? 'Refreshing...' : 'Refresh'}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

        </div>

        {/* Events List */}
        {filteredEvents.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-2">
              {showStarredOnly
                ? 'No starred events'
                : searchQuery
                ? 'No events found'
                : 'No upcoming events'}
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500">
              {showStarredOnly
                ? 'Star events to see them here'
                : searchQuery
                ? 'Try adjusting your search'
                : 'Pull down to refresh'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={() => onEventClick(event)}
                showActions
                onSkip={() => onSkipEvent(event.id)}
                onAddToRoute={() => onAddToRoute(event.id)}
                isStarred={starredEvents.includes(event.id)}
                onStar={() => {
                  if (starredEvents.includes(event.id)) {
                    onUnstarEvent?.(event.id);
                  } else {
                    onStarEvent?.(event.id);
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>
      
      {/* Add Event Modal */}
      <AddEventModal
        isOpen={showAddEventModal}
        onClose={() => setShowAddEventModal(false)}
        onSuccess={() => {
          // Refresh events list after successful creation
          handleRefresh();
        }}
      />

      {/* Filter Popup */}
      <FilterPopup
        isOpen={showFilterPopup}
        onClose={() => setShowFilterPopup(false)}
        selectedZones={selectedZones}
        selectedTimeFilter={selectedTimeFilter}
        selectedHourFilter={selectedHourFilter}
        onApplyFilters={handleApplyFilters}
        onClearFilters={clearFilters}
      />
    </MobileLayout>
  );
}
