import { MapPin, Clock, Navigation } from 'lucide-react';
import { Event, zoneColors, zoneNames } from '../data/mockData';
import { formatDistanceToNow, format, isTomorrow, isToday } from 'date-fns';

interface EventCardProps {
  event: Event;
  onClick?: () => void;
  isSelected?: boolean;
  isSkipped?: boolean;
  distance?: number;
  showActions?: boolean;
  onSkip?: () => void;
  onAddToRoute?: () => void;
  compact?: boolean;
}

export function EventCard({
  event,
  onClick,
  isSelected,
  isSkipped,
  distance,
  showActions = false,
  onSkip,
  onAddToRoute,
  compact = false
}: EventCardProps) {
  const formatEventTime = (date: Date) => {
    if (isToday(date)) {
      return `Starts at ${format(date, 'h:mm a')}`;
    } else if (isTomorrow(date)) {
      return `Tomorrow at ${format(date, 'h:mm a')}`;
    } else {
      return format(date, 'MMM d • h:mm a');
    }
  };

  const getTimeUntil = (date: Date) => {
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    if (diff < 0) return 'Started';
    if (diff < 60 * 60 * 1000) {
      return `In ${Math.round(diff / (60 * 1000))} min`;
    }
    return `In ${Math.round(diff / (60 * 60 * 1000))}h`;
  };

  return (
    <div
      onClick={onClick}
      className={`
        relative bg-white dark:bg-[#1a1a24] rounded-lg overflow-hidden 
        ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''}
        ${isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400' : ''}
        ${isSkipped ? 'opacity-50' : ''}
        ${compact ? 'p-3' : 'p-4'}
        transition-all duration-200 shadow-sm hover:shadow-md dark:shadow-gray-900/50 border border-transparent dark:border-gray-800
      `}
    >
      {/* Zone Color Border */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 shadow-[2px_0_8px_rgba(0,0,0,0.3)]"
        style={{ backgroundColor: zoneColors[event.zone] }}
      />

      <div className="pl-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex-1 min-w-0">
            <h3 className={`${compact ? 'text-base' : 'text-lg'} font-semibold text-gray-900 dark:text-white ${isSkipped ? 'line-through' : ''}`}>
              {event.title}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <span className="text-sm text-gray-600 dark:text-gray-400 truncate">
                {event.location}
              </span>
            </div>
          </div>

          {/* Zone Badge */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: zoneColors[event.zone] }}
            />
            <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
              {zoneNames[event.zone]}
            </span>
          </div>
        </div>

        {/* Time & Distance Info */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-blue-500" />
            <span className="text-blue-600 dark:text-blue-400 font-medium">
              {getTimeUntil(event.startTime)}
            </span>
          </div>
          <span className="text-gray-500 dark:text-gray-400">
            {formatEventTime(event.startTime)}
          </span>
        </div>

        {distance && (
          <div className="flex items-center gap-1.5 mt-2 text-sm text-gray-600 dark:text-gray-400">
            <Navigation className="w-4 h-4" />
            <span>{distance.toFixed(1)} miles • {Math.round(distance * 3)} min drive</span>
          </div>
        )}

        {/* Quick Actions */}
        {showActions && (
          <div className="flex gap-2 mt-3">
            {onAddToRoute && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToRoute();
                }}
                className="flex-1 px-3 py-1.5 bg-blue-500 text-white rounded-md text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                Add to Route
              </button>
            )}
            {onSkip && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSkip();
                }}
                className="px-3 py-1.5 border border-red-500 text-red-500 rounded-md text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Skip
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}