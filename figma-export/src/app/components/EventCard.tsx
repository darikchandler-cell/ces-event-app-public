import React from 'react';
import { MapPin, Clock, Navigation, Star, Car, SkipForward } from 'lucide-react';
import { Event, zoneColors, zoneNames, getZoneDisplayName, getZoneColor } from '../data/mockData';
import { formatDistanceToNow, format, isTomorrow, isToday } from 'date-fns';
import { apiFetch } from '../../utils/api';

// Helper function to abbreviate long text
const abbreviateText = (text: string, maxLength: number = 50): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

// Helper function to abbreviate location (keep important parts)
const abbreviateLocation = (location: string): string => {
  // If location is short, return as is
  if (location.length <= 60) return location;
  
  // Try to keep venue name and city, abbreviate address
  const parts = location.split(',');
  if (parts.length >= 2) {
    const venue = parts[0].trim();
    const city = parts[parts.length - 1].trim();
    // Abbreviate venue if too long
    const shortVenue = venue.length > 40 ? abbreviateText(venue, 40) : venue;
    return `${shortVenue}, ${city}`;
  }
  
  // Fallback to simple truncation
  return abbreviateText(location, 60);
};

// Helper function to detect mobile devices
const isMobileDevice = (): boolean => {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || 
         ('ontouchstart' in window) || 
         (navigator.maxTouchPoints > 0);
};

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
  isStarred?: boolean;
  onStar?: () => void;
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
  compact = false,
  isStarred = false,
  onStar
}: EventCardProps) {
  const formatEventTime = (date: Date) => {
    if (isToday(date)) {
      return `Today at ${format(date, 'h:mm a')}`;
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
    
    const totalMinutes = Math.round(diff / (60 * 1000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    if (hours === 0) {
      // Less than 1 hour: show minutes only
      return `In ${minutes}m`;
    } else {
      // 1 hour or more: show hours and minutes
      return minutes > 0 ? `In ${hours}h ${minutes}m` : `In ${hours}h`;
    }
  };

  // Check if event is ongoing or starting soon
  // Update every 10 seconds to recalculate as time passes (more responsive detection)
  const [currentTime, setCurrentTime] = React.useState(new Date());
  
  React.useEffect(() => {
    // Update immediately on mount
    setCurrentTime(new Date());
    
    // Then update every 10 seconds
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000); // Update every 10 seconds for more responsive detection
    
    return () => clearInterval(interval);
  }, []);
  
  // Detect event status: ongoing, starting soon, or normal
  const eventStatus = React.useMemo(() => {
    const now = currentTime.getTime();
    const startTime = event.startTime instanceof Date ? event.startTime : new Date(event.startTime);
    const endTime = event.endTime instanceof Date ? event.endTime : new Date(event.endTime);
    const startTimeMs = startTime.getTime();
    const endTimeMs = endTime.getTime();
    
    // Check if event is currently ongoing
    const isOngoing = startTimeMs <= now && now < endTimeMs;
    
    // Check if event is starting within the next 30 minutes (but not yet started)
    const diff = startTimeMs - now;
    const minutesUntil = diff / (60 * 1000);
    const isStartingSoon = diff > 0 && minutesUntil <= 30;
    
    return { isOngoing, isStartingSoon };
  }, [event.startTime, event.endTime, currentTime]);

  // Parking information state
  const [parkingInfo, setParkingInfo] = React.useState<{
    name: string;
    distance: number;
    isMGM: boolean;
  } | null>(null);

  // Fetch closest parking when event coordinates or address are available
  React.useEffect(() => {
    // Use coordinates if available, otherwise use address
    const hasCoordinates = event.lat && event.lng && !isNaN(event.lat) && !isNaN(event.lng);
    const hasAddress = event.address || event.location;
    
    if (!hasCoordinates && !hasAddress) {
      console.log('[EventCard] Missing both coordinates and address:', { 
        lat: event.lat, 
        lng: event.lng, 
        address: event.address,
        location: event.location 
      });
      return;
    }

    const fetchParking = async () => {
      try {
        // Build URL with coordinates or address
        let url = '/parking/closest?';
        if (hasCoordinates) {
          url += `lat=${event.lat}&lng=${event.lng}`;
        } else {
          const addressToUse = event.address || event.location;
          url += `address=${encodeURIComponent(addressToUse)}`;
        }
        
        console.log('[EventCard] Fetching parking from:', url);
        const response = await apiFetch(url);
        console.log('[EventCard] Parking response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('[EventCard] Parking response data:', data);
          if (data.parking) {
            setParkingInfo({
              name: data.parking.name,
              distance: data.parking.distance,
              isMGM: data.parking.isMGM,
            });
            console.log('[EventCard] Parking info set:', data.parking);
          } else {
            console.log('[EventCard] No parking found in response');
          }
        } else {
          const errorText = await response.text();
          console.error('[EventCard] Parking API error:', response.status, errorText);
        }
      } catch (error) {
        console.error('[EventCard] Failed to fetch parking info:', error);
      }
    };

    fetchParking();
  }, [event.lat, event.lng, event.address, event.location]);

  // Use location or address field (some events might have location in address)
  const locationString = event.location || event.address || '';
  const zoneColor = getZoneColor(event.zone, locationString);
  const timeUntil = getTimeUntil(event.startTime);

  // Determine pulsing border styles (top, right, bottom only - not left to avoid interfering with zone color)
  const getPulsingStyles = () => {
    if (eventStatus.isOngoing) {
      // Ongoing events: yellow border with pulse
      return {
        borderTopWidth: '2px',
        borderRightWidth: '2px',
        borderBottomWidth: '2px',
        borderLeftWidth: '0px',
        borderTopColor: '#fbbf24', // yellow-400
        borderRightColor: '#fbbf24',
        borderBottomColor: '#fbbf24',
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      };
    } else if (eventStatus.isStartingSoon) {
      // Starting soon events: orange border with pulse
      return {
        borderTopWidth: '2px',
        borderRightWidth: '2px',
        borderBottomWidth: '2px',
        borderLeftWidth: '0px',
        borderTopColor: '#f97316', // orange-500
        borderRightColor: '#f97316',
        borderBottomColor: '#f97316',
        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      };
    }
    return {};
  };

  const pulsingStyles = getPulsingStyles();
  const shouldPulse = eventStatus.isOngoing || eventStatus.isStartingSoon;

  return (
    <div
      onClick={onClick}
      className={`
        relative bg-white dark:bg-gray-900 rounded-lg overflow-hidden 
        w-full max-w-full box-border min-w-0
        ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''}
        ${isSelected ? 'ring-2 ring-blue-500 dark:ring-gray-400' : ''}
        ${isSkipped ? 'opacity-50' : ''}
        ${compact ? 'p-3' : 'p-4'}
        transition-all duration-200 shadow-sm hover:shadow-md dark:shadow-gray-900/50 
        border-l-4
        ${isStarred ? 'border-r-4 border-r-amber-400 dark:border-r-amber-500' : ''}
      `}
      style={{ 
        borderLeftColor: zoneColor,
        ...pulsingStyles
      }}
    >
      <div className="w-full max-w-full box-border overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2 min-w-0">
          <div className="flex-1 min-w-0 pr-2 overflow-hidden">
            <h3 className={`${compact ? 'text-base' : 'text-lg'} font-semibold text-gray-900 dark:text-white ${isSkipped ? 'line-through' : ''} truncate`}>
              {event.title}
            </h3>
          </div>

          {/* Zone Badge and Star */}
          <div className="flex items-start gap-2 flex-shrink-0 ml-2">
            <div className="flex flex-col items-end gap-0.5 flex-shrink-0 max-w-[120px]">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {onStar && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onStar();
                    }}
                    className="p-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors flex-shrink-0"
                    title={isStarred ? 'Unstar event' : 'Star event'}
                  >
                    <Star
                      className={`w-3.5 h-3.5 transition-colors ${
                        isStarred
                          ? 'fill-yellow-500 text-yellow-500'
                          : 'text-gray-400 hover:text-yellow-500'
                      }`}
                    />
                  </button>
                )}
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: zoneColor }}
                />
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[80px]">
                  {getZoneDisplayName(event.zone, locationString, event.lat, event.lng)}
                </span>
              </div>
              {/* Parking Info - micro text below zone badge */}
              {parkingInfo && (
                <div className="flex items-center gap-1 flex-shrink-0 min-w-0 max-w-full">
                  <Car className="w-2.5 h-2.5 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parkingInfo.name)}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      // On mobile, prevent opening blank tab - let the native app handle it
                      if (isMobileDevice()) {
                        e.preventDefault();
                        window.location.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parkingInfo.name)}`;
                      }
                    }}
                    target={isMobileDevice() ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className="text-[10px] leading-tight text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors truncate max-w-[100px]"
                    title={parkingInfo.name}
                  >
                    {parkingInfo.isMGM ? 'MGM' : 'Free'}: {parkingInfo.name.length > 15 ? parkingInfo.name.substring(0, 15) + '...' : parkingInfo.name} ({parkingInfo.distance}mi)
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Location & Time Info - Aligned */}
        <div className="flex flex-col gap-2 mt-1.5">
          {/* Address */}
          <div className="flex items-start gap-2 min-w-0 overflow-hidden">
            <MapPin className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
              onClick={(e) => {
                e.stopPropagation();
                // On mobile, prevent opening blank tab - let the native app handle it
                if (isMobileDevice()) {
                  e.preventDefault();
                  window.location.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                }
              }}
              target={isMobileDevice() ? undefined : '_blank'}
              rel="noopener noreferrer"
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors truncate flex-1 min-w-0"
              title={event.location}
            >
              {event.location}
            </a>
          </div>
          
          {/* Time & Distance Info */}
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <Clock className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
              timeUntil === 'Started' 
                ? 'text-yellow-500 dark:text-yellow-400' 
                : 'text-blue-500'
            }`} />
            <span className={`text-sm font-medium whitespace-nowrap ${
              timeUntil === 'Started' 
                ? 'text-yellow-500 dark:text-yellow-400' 
                : 'text-blue-600 dark:text-gray-400'
            }`}>
              {timeUntil}
            </span>
            <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap truncate">
              {formatEventTime(event.startTime)}
            </span>
          </div>
        </div>

        {distance && (
          <div className="flex items-center gap-1.5 mt-2 text-sm text-gray-600 dark:text-gray-400">
            <Navigation className="w-4 h-4 flex-shrink-0" />
            <span className="whitespace-nowrap">{distance.toFixed(1)} mi • {Math.round(distance * 3)} min</span>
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
                className="flex-1 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-md text-sm font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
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
                className="px-3 py-1.5 border border-gray-500 text-gray-500 rounded-md text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900/20 transition-colors flex items-center justify-center"
                aria-label="Skip"
                title="Skip"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}