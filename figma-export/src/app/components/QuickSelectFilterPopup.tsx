import { useState } from 'react';
import { X, Clock, MapPin, Star, Calendar, Filter, Timer } from 'lucide-react';
import { Event, StripZone, zoneNames } from '../data/mockData';
import { isSameDay, isToday, isTomorrow, startOfWeek, endOfWeek, addWeeks, differenceInHours, differenceInMinutes } from 'date-fns';

export interface FilterOptions {
  // Time filters
  timeRange?: '1h' | '2h' | '3h' | '6h' | '12h' | '24h' | 'today' | 'tomorrow' | 'thisWeek' | 'nextWeek';
  // Zone filters
  zones?: StripZone[];
  // Other filters
  starred?: boolean;
  upcoming?: boolean;
  past?: boolean;
  duration?: 'short' | 'medium' | 'long'; // short < 1h, medium 1-3h, long > 3h
}

interface QuickSelectFilterPopupProps {
  events: Event[];
  onApplyFilters: (filteredEvents: Event[]) => void;
  onClose: () => void;
  selectedEvents?: string[];
}

export function QuickSelectFilterPopup({
  events,
  onApplyFilters,
  onClose,
  selectedEvents = []
}: QuickSelectFilterPopupProps) {
  const [filters, setFilters] = useState<FilterOptions>({});

  const timeRangeOptions = [
    { value: '1h' as const, label: 'In 1 Hour', icon: Timer, isTime: true },
    { value: '2h' as const, label: 'In 2 Hours', icon: Timer, isTime: true },
    { value: '3h' as const, label: 'In 3 Hours', icon: Timer, isTime: true },
    { value: '6h' as const, label: 'In 6 Hours', icon: Timer, isTime: true },
    { value: '12h' as const, label: 'In 12 Hours', icon: Timer, isTime: true },
    { value: '24h' as const, label: 'In 24 Hours', icon: Timer, isTime: true },
    { value: 'today' as const, label: 'Today', icon: Calendar, isTime: false },
    { value: 'tomorrow' as const, label: 'Tomorrow', icon: Calendar, isTime: false },
    { value: 'thisWeek' as const, label: 'This Week', icon: Calendar, isTime: false },
    { value: 'nextWeek' as const, label: 'Next Week', icon: Calendar, isTime: false },
  ];

  const zoneOptions: { value: StripZone; label: string; color: string }[] = [
    { value: 'north', label: zoneNames.north, color: 'red' },
    { value: 'central', label: zoneNames.central, color: 'blue' },
    { value: 'south', label: zoneNames.south, color: 'green' },
    { value: 'convention', label: zoneNames.convention, color: 'purple' },
    { value: 'downtown', label: zoneNames.downtown, color: 'amber' },
    { value: 'airport', label: zoneNames.airport, color: 'cyan' },
    { value: 'off-strip', label: zoneNames['off-strip'], color: 'gray' },
  ];

  const durationOptions = [
    { value: 'short' as const, label: 'Short (< 1 hour)' },
    { value: 'medium' as const, label: 'Medium (1-3 hours)' },
    { value: 'long' as const, label: 'Long (> 3 hours)' },
  ];

  const toggleTimeRange = (value: FilterOptions['timeRange']) => {
    setFilters(prev => ({
      ...prev,
      timeRange: prev.timeRange === value ? undefined : value
    }));
  };

  const toggleZone = (zone: StripZone) => {
    setFilters(prev => ({
      ...prev,
      zones: prev.zones?.includes(zone)
        ? prev.zones.filter(z => z !== zone)
        : [...(prev.zones || []), zone]
    }));
  };

  const toggleFilter = (key: keyof FilterOptions, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value
    }));
  };

  const applyFilters = () => {
    let filtered = [...events];
    const now = new Date();

    // Time range filter
    if (filters.timeRange) {
      switch (filters.timeRange) {
        case '1h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 1;
          });
          break;
        case '2h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 2;
          });
          break;
        case '3h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 3;
          });
          break;
        case '6h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 6;
          });
          break;
        case '12h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 12;
          });
          break;
        case '24h':
          filtered = filtered.filter(e => {
            const hoursUntil = differenceInHours(e.startTime, now);
            return hoursUntil >= 0 && hoursUntil <= 24;
          });
          break;
        case 'today':
          filtered = filtered.filter(e => isToday(e.startTime));
          break;
        case 'tomorrow':
          filtered = filtered.filter(e => isTomorrow(e.startTime));
          break;
        case 'thisWeek':
          const weekStart = startOfWeek(now, { weekStartsOn: 0 });
          const weekEnd = endOfWeek(now, { weekStartsOn: 0 });
          filtered = filtered.filter(e => e.startTime >= weekStart && e.startTime <= weekEnd);
          break;
        case 'nextWeek':
          const nextWeekStart = startOfWeek(addWeeks(now, 1), { weekStartsOn: 0 });
          const nextWeekEnd = endOfWeek(addWeeks(now, 1), { weekStartsOn: 0 });
          filtered = filtered.filter(e => e.startTime >= nextWeekStart && e.startTime <= nextWeekEnd);
          break;
      }
    }

    // Zone filter
    if (filters.zones && filters.zones.length > 0) {
      filtered = filtered.filter(e => filters.zones!.includes(e.zone));
    }

    // Duration filter
    if (filters.duration) {
      filtered = filtered.filter(e => {
        const durationMinutes = differenceInMinutes(e.endTime, e.startTime);
        const durationHours = durationMinutes / 60;
        switch (filters.duration) {
          case 'short':
            return durationHours < 1;
          case 'medium':
            return durationHours >= 1 && durationHours <= 3;
          case 'long':
            return durationHours > 3;
        }
      });
    }

    // Upcoming/Past filter
    if (filters.upcoming) {
      filtered = filtered.filter(e => e.startTime > now);
    }
    if (filters.past) {
      filtered = filtered.filter(e => e.startTime < now);
    }

    // Starred filter (if we have access to starred events)
    if (filters.starred !== undefined) {
      // This would need to be passed as a prop or from context
      // For now, we'll skip this filter if we don't have the data
    }

    onApplyFilters(filtered);
    onClose();
  };

  const clearFilters = () => {
    setFilters({});
  };

  const hasActiveFilters = Object.keys(filters).length > 0 && 
    (filters.zones === undefined || filters.zones.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1e2a3a] rounded-2xl shadow-2xl max-w-sm w-full mx-4 border border-gray-200 dark:border-[#2d4a6f]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white dark:bg-[#1e2a3a] border-b border-gray-200 dark:border-[#2d4a6f] px-4 py-2 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quick Select Filters</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3 space-y-3">
          {/* Time Range Section */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
                Time Range
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {timeRangeOptions.map((option) => {
                const IconComponent = option.icon;
                return (
                  <button
                    key={option.value}
                    onClick={() => toggleTimeRange(option.value)}
                    className={`
                      px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors
                      flex items-center gap-1.5
                      ${filters.timeRange === option.value
                        ? 'bg-blue-600 text-white dark:bg-blue-500'
                        : 'bg-gray-100 dark:bg-[#1e2a3a] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }
                    `}
                  >
                    <IconComponent className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="text-left">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zone Section */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
                Zones
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {zoneOptions.map((option) => {
                const isSelected = filters.zones?.includes(option.value);
                const colorClasses = {
                  red: isSelected
                    ? 'bg-red-600 text-white dark:bg-red-500'
                    : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/30',
                  blue: isSelected
                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                    : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/30',
                  green: isSelected
                    ? 'bg-green-600 text-white dark:bg-green-500'
                    : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/30',
                  purple: isSelected
                    ? 'bg-purple-600 text-white dark:bg-purple-500'
                    : 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/30',
                  amber: isSelected
                    ? 'bg-amber-600 text-white dark:bg-amber-500'
                    : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30',
                  cyan: isSelected
                    ? 'bg-cyan-600 text-white dark:bg-cyan-500'
                    : 'bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/30',
                  gray: isSelected
                    ? 'bg-gray-600 text-white dark:bg-gray-500'
                    : 'bg-gray-50 dark:bg-[#1e2a3a]/20 border border-gray-200 dark:border-[#2d4a6f] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1e2a3a]/30',
                };
                return (
                  <button
                    key={option.value}
                    onClick={() => toggleZone(option.value)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${colorClasses[option.color as keyof typeof colorClasses]}`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration Section */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
                Duration
              </h3>
            </div>
            <div className="space-y-1.5">
              {durationOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => toggleFilter('duration', option.value)}
                  className={`
                    w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left
                    ${filters.duration === option.value
                      ? 'bg-blue-600 text-white dark:bg-blue-500'
                      : 'bg-gray-100 dark:bg-[#1e2a3a] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }
                  `}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status Section */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-xs font-semibold text-gray-900 dark:text-white uppercase tracking-wide">
                Status
              </h3>
            </div>
            <div className="space-y-1.5">
              <button
                onClick={() => toggleFilter('upcoming', true)}
                className={`
                  w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left
                  ${filters.upcoming
                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                    : 'bg-gray-100 dark:bg-[#1e2a3a] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }
                `}
              >
                Upcoming Events
              </button>
              <button
                onClick={() => toggleFilter('past', true)}
                className={`
                  w-full px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left
                  ${filters.past
                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                    : 'bg-gray-100 dark:bg-[#1e2a3a] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }
                `}
              >
                Past Events
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-gray-200 dark:border-[#2d4a6f] bg-white dark:bg-[#1e2a3a] rounded-b-2xl flex gap-2">
          <button
            onClick={clearFilters}
            className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-[#1e3a5f] text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-100 dark:hover:bg-[#2d4a6f] transition-colors"
          >
            Clear
          </button>
          <button
            onClick={applyFilters}
            className="flex-1 px-3 py-1.5 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}

