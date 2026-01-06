import { useState, useEffect } from 'react';
import { RefreshCw, WifiOff, Star, Eye, EyeOff, Filter, ArrowUpDown, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event, StripZone } from '../../data/mockData';
import { format, isToday, isTomorrow } from 'date-fns';
import { AddEventButton } from '../AddEventButton';
import { MenuButton } from '../MenuButton';
import { AddEventModal } from '../AddEventModal';
import { FilterPopup } from '../FilterPopup';
import { SortPopup, SortOption } from '../SortPopup';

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
  onSignOut?: () => void;
  onSettingsClick?: () => void;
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
  skippedEvents = [],
  onSignOut,
  onSettingsClick
}: EventsListScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [showSkippedEvents, setShowSkippedEvents] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [selectedZones, setSelectedZones] = useState<StripZone[]>([]);
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'all' | 'today' | 'tomorrow' | 'week'>('all');
  const [selectedHourFilter, setSelectedHourFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'night'>('all');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [showFoodOnly, setShowFoodOnly] = useState(false);
  const [showFilterPopup, setShowFilterPopup] = useState(false);
  const [selectedSort, setSelectedSort] = useState<SortOption>('start-time');
  const [showSortPopup, setShowSortPopup] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showPastEvents, setShowPastEvents] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute to trigger re-renders for expired events
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    // Trigger event refetch by dispatching a custom event
    // The parent App component will listen for this and refetch events
    window.dispatchEvent(new CustomEvent('refreshEvents'));
    setTimeout(() => {
      setIsRefreshing(false);
    }, 2000);
  };

  // Helper function to check if an event is food-related
  const isFoodEvent = (event: Event): boolean => {
    const foodKeywords = ['food', 'restaurant', 'dining', 'cafe', 'café', 'bistro', 'eatery', 'bar & grill', 'grill', 'steakhouse', 'buffet', 'brunch', 'lunch', 'dinner', 'breakfast', 'catering', 'meal', 'cuisine', 'kitchen'];
    const restaurantKeywords = ['restaurant', 'cafe', 'café', 'bistro', 'eatery', 'bar & grill', 'grill', 'steakhouse', 'buffet', 'diner', 'tavern', 'pub'];
    
    const searchText = `${event.title} ${event.location} ${event.description || ''} ${event.address || ''}`.toLowerCase();
    const titleLower = event.title.toLowerCase();
    
    // Check if title contains specific drink/food-related keywords
    const hasLoungeInTitle = titleLower.includes('lounge');
    const hasHappyHourInTitle = titleLower.includes('happy hour') || titleLower.includes('happyhour');
    const hasDrinkInTitle = titleLower.includes('drink') || titleLower.includes('drinks');
    const hasCocktailsInTitle = titleLower.includes('cocktails') || titleLower.includes('cocktail');
    const hasDrinkKeywordInTitle = hasLoungeInTitle || hasHappyHourInTitle || hasDrinkInTitle || hasCocktailsInTitle;
    
    // Check if any food keywords appear in title, description, or location
    const hasFoodKeyword = foodKeywords.some(keyword => searchText.includes(keyword));
    
    // Check if location is a restaurant
    const isRestaurant = restaurantKeywords.some(keyword => 
      event.location.toLowerCase().includes(keyword) || 
      (event.address && event.address.toLowerCase().includes(keyword))
    );
    
    return hasDrinkKeywordInTitle || hasFoodKeyword || isRestaurant;
  };

  // Helper function to check if an event is past (ended)
  // Use currentTime state which updates every minute to automatically detect expired events
  const isPastEvent = (event: Event): boolean => {
    return event.endTime < currentTime;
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

  // Apply past events filter (only when no search query)
  // Past events should always appear in search results
  if (searchQuery === '' && !showPastEvents) {
    filteredEvents = filteredEvents.filter(event => !isPastEvent(event));
  }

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
    const weekFromNow = new Date(currentTime);
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    filteredEvents = filteredEvents.filter(event => event.startTime <= weekFromNow);
  }

  // Apply year filter
  filteredEvents = filteredEvents.filter(event => {
    const eventYear = new Date(event.startTime).getFullYear();
    return eventYear === selectedYear;
  });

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

  // Apply food filter
  if (showFoodOnly) {
    filteredEvents = filteredEvents.filter(event => isFoodEvent(event));
  }

  // Apply sorting
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    switch (selectedSort) {
      case 'a-z':
        return a.title.localeCompare(b.title);
      case 'start-time':
        return a.startTime.getTime() - b.startTime.getTime();
      case 'end-time':
        return a.endTime.getTime() - b.endTime.getTime();
      default:
        return 0;
    }
  });


  const clearFilters = () => {
    setSelectedZones([]);
    setSelectedTimeFilter('all');
    setSelectedHourFilter('all');
    setSelectedYear(new Date().getFullYear());
    setShowFoodOnly(false);
    setShowStarredOnly(false);
  };

  const handleApplyFilters = (zones: StripZone[], timeFilter: 'all' | 'today' | 'tomorrow' | 'week', hourFilter: 'all' | 'morning' | 'afternoon' | 'evening' | 'night', showFoodOnlyFilter: boolean, year: number) => {
    setSelectedZones(zones);
    setSelectedTimeFilter(timeFilter);
    setSelectedHourFilter(hourFilter);
    setSelectedYear(year);
    setShowFoodOnly(showFoodOnlyFilter);
  };

  const hasActiveFilters = selectedZones.length > 0 || selectedTimeFilter !== 'all' || selectedHourFilter !== 'all' || showFoodOnly || showStarredOnly || selectedYear !== new Date().getFullYear();

  // Function to get events from Jan 1 - Jan 30 of current year
  const getJanuaryEventsCount = () => {
    const currentYear = new Date().getFullYear();
    const janStart = new Date(currentYear, 0, 1); // January 1, current year
    const janEnd = new Date(currentYear, 0, 30, 23, 59, 59, 999); // January 30, current year, end of day
    
    // Filter events that start or overlap with Jan 1-30
    const januaryEvents = allEvents.filter(event => {
      const eventStart = new Date(event.startTime);
      const eventEnd = new Date(event.endTime);
      
      // Event overlaps with Jan 1-30 if:
      // - Event starts before or during Jan 1-30 AND ends after or during Jan 1-30
      return eventStart <= janEnd && eventEnd >= janStart;
    });
    
    return januaryEvents.length;
  };

  const handleEventCountClick = () => {
    const janCount = getJanuaryEventsCount();
    toast.info(`${janCount} events`);
  };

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
      onSignOut={onSignOut}
      onSettingsClick={onSettingsClick}
      isMenuOpen={isMenuOpen}
      onMenuToggle={setIsMenuOpen}
    >
      <div className="p-4 space-y-4 w-full max-w-full box-border overflow-x-hidden">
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
            <div className="flex items-center gap-2">
              <p 
                onClick={handleEventCountClick}
                className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap cursor-pointer hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                title="Click to see events from January 1-30 of current year"
              >
                {sortedEvents.length} {showStarredOnly ? 'priority' : searchQuery ? 'results' : 'events'}
              </p>
            </div>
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
                    ? 'bg-blue-100 dark:bg-gray-900/30 text-blue-700 dark:text-gray-400'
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
                onClick={() => setShowPastEvents(!showPastEvents)}
                className={`
                  flex items-center justify-center px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${showPastEvents
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                title={showPastEvents ? 'Hide past events' : 'Show past events'}
              >
                <Clock className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowSortPopup(true)}
                className={`
                  flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${selectedSort !== 'start-time'
                    ? 'bg-blue-100 dark:bg-gray-900/30 text-blue-700 dark:text-gray-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }
                `}
                title="Sort events"
              >
                <ArrowUpDown className="w-4 h-4" />
                <span className={`w-1.5 h-1.5 bg-blue-600 rounded-full ${selectedSort !== 'start-time' ? 'opacity-100' : 'opacity-0'}`}></span>
              </button>
              <button
                onClick={() => setShowFilterPopup(true)}
                className={`
                  flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium transition-colors
                  ${hasActiveFilters
                    ? 'bg-blue-100 dark:bg-gray-900/30 text-blue-700 dark:text-gray-400'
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
                className="flex items-center gap-2 text-sm text-blue-600 dark:text-gray-400 hover:text-blue-700 dark:hover:text-gray-300 transition-colors disabled:opacity-50"
                title={isRefreshing ? 'Refreshing...' : 'Refresh'}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

        </div>

        {/* Events List */}
        {sortedEvents.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-2">
              {showStarredOnly
                ? 'No starred events'
                : searchQuery
                ? 'No events found'
                : showPastEvents
                ? 'No events'
                : 'No upcoming events'}
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500">
              {showStarredOnly
                ? 'Star events to see them here'
                : searchQuery
                ? 'Try adjusting your search'
                : showPastEvents
                ? 'Pull down to refresh'
                : 'Pull down to refresh or show past events'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedEvents.map((event) => (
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
        selectedYear={selectedYear}
        showFoodOnly={showFoodOnly}
        onApplyFilters={handleApplyFilters}
        onClearFilters={clearFilters}
      />

      {/* Sort Popup */}
      <SortPopup
        isOpen={showSortPopup}
        onClose={() => setShowSortPopup(false)}
        selectedSort={selectedSort}
        onApplySort={setSelectedSort}
      />

      {/* Floating Button Pair */}
      <MenuButton onClick={() => setIsMenuOpen(true)} />
      <AddEventButton onClick={() => setShowAddEventModal(true)} />
    </MobileLayout>
  );
}
