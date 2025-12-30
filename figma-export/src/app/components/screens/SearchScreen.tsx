import { useState } from 'react';
import { Search, X, Filter } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { EventCard } from '../EventCard';
import { Event, StripZone } from '../../data/mockData';
import { isToday, isTomorrow } from 'date-fns';

interface SearchScreenProps {
  events: Event[];
  onEventClick: (event: Event) => void;
  onBack: () => void;
  onSkipEvent: (eventId: string) => void;
  onAddToRoute: (eventId: string) => void;
}

export function SearchScreen({
  events,
  onEventClick,
  onBack,
  onSkipEvent,
  onAddToRoute
}: SearchScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZones, setSelectedZones] = useState<StripZone[]>([]);
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<'all' | 'today' | 'tomorrow' | 'week'>('all');

  const toggleZone = (zone: StripZone) => {
    setSelectedZones(prev =>
      prev.includes(zone)
        ? prev.filter(z => z !== zone)
        : [...prev, zone]
    );
  };

  const filteredEvents = events.filter(event => {
    // Search query filter
    const matchesSearch = searchQuery === '' ||
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());

    // Zone filter
    const matchesZone = selectedZones.length === 0 || selectedZones.includes(event.zone);

    // Time filter
    let matchesTime = true;
    if (selectedTimeFilter === 'today') {
      matchesTime = isToday(event.startTime);
    } else if (selectedTimeFilter === 'tomorrow') {
      matchesTime = isTomorrow(event.startTime);
    } else if (selectedTimeFilter === 'week') {
      const weekFromNow = new Date();
      weekFromNow.setDate(weekFromNow.getDate() + 7);
      matchesTime = event.startTime <= weekFromNow;
    }

    return matchesSearch && matchesZone && matchesTime;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedZones([]);
    setSelectedTimeFilter('all');
  };

  const hasActiveFilters = searchQuery !== '' || selectedZones.length > 0 || selectedTimeFilter !== 'all';

  return (
    <MobileLayout
      showHeader={true}
      headerTitle="Search Events"
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
    >
      <div className="p-4 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events..."
            className="w-full pl-11 pr-10 py-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-[#1a1a24] text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Filters
              </span>
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Time Filters */}
          <div className="flex flex-wrap gap-2 mb-3">
            <FilterChip
              label="All"
              active={selectedTimeFilter === 'all'}
              onClick={() => setSelectedTimeFilter('all')}
            />
            <FilterChip
              label="Today"
              active={selectedTimeFilter === 'today'}
              onClick={() => setSelectedTimeFilter('today')}
            />
            <FilterChip
              label="Tomorrow"
              active={selectedTimeFilter === 'tomorrow'}
              onClick={() => setSelectedTimeFilter('tomorrow')}
            />
            <FilterChip
              label="This Week"
              active={selectedTimeFilter === 'week'}
              onClick={() => setSelectedTimeFilter('week')}
            />
          </div>

          {/* Zone Filters */}
          <div className="flex flex-wrap gap-2">
            <FilterChip
              label="North Strip"
              active={selectedZones.includes('north')}
              onClick={() => toggleZone('north')}
              color="#E63946"
            />
            <FilterChip
              label="Central Strip"
              active={selectedZones.includes('central')}
              onClick={() => toggleZone('central')}
              color="#457B9D"
            />
            <FilterChip
              label="South Strip"
              active={selectedZones.includes('south')}
              onClick={() => toggleZone('south')}
              color="#2A9D8F"
            />
            <FilterChip
              label="Off-Strip"
              active={selectedZones.includes('off-strip')}
              onClick={() => toggleZone('off-strip')}
              color="#6C757D"
            />
          </div>
        </div>

        {/* Results */}
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            {filteredEvents.length} {filteredEvents.length === 1 ? 'result' : 'results'}
          </p>

          {filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400 mb-2">No events found</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                Try adjusting your search or filters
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
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}

interface FilterChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  color?: string;
}

function FilterChip({ label, active, onClick, color }: FilterChipProps) {
  return (
    <button
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-sm font-medium transition-all
        ${active
          ? 'bg-blue-600 text-white'
          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
        }
      `}
      style={
        active && color
          ? { backgroundColor: color }
          : {}
      }
    >
      {label}
    </button>
  );
}