import React, { useState, useMemo } from 'react';
import { Navigation, MapPin, Clock, Locate } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, zoneNames, getZoneDisplayName, getZoneColor } from '../../data/mockData';
import { formatDistanceToNow, format } from 'date-fns';
import { EventPreviewPopup } from '../EventPreviewPopup';
import { Slider } from '../ui/slider';

interface NearestEventScreenProps {
  events: Event[];
  onEventClick: (event: Event) => void;
  onBack: () => void;
  onNavigate: (eventId: string) => void;
}

export function NearestEventScreen({
  events,
  onEventClick,
  onBack,
  onNavigate
}: NearestEventScreenProps) {
  const [proximityRadius, setProximityRadius] = useState(5);
  const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);

  // Mock current location (Las Vegas Strip center)
  const currentLat = 36.1147;
  const currentLng = -115.1728;

  // Calculate distances and sort
  const eventsWithDistance = events.map(event => {
    const distance = Math.sqrt(
      Math.pow(event.lat - currentLat, 2) + Math.pow(event.lng - currentLng, 2)
    ) * 69; // Convert to miles
    const walkTime = Math.round(distance * 20); // ~20 min per mile walking
    const driveTime = Math.round(distance * 3); // ~3 min per mile driving

    return { ...event, distance, walkTime, driveTime };
  }).sort((a, b) => a.distance - b.distance);

  // Filter by proximity radius
  const nearbyEvents = eventsWithDistance.filter(e => e.distance <= proximityRadius);

  // State for current time to detect ongoing events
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

  // Helper function to check event status: ongoing or starting soon
  const getEventStatus = (event: Event) => {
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
  };

  return (
    <MobileLayout
      showHeader={true}
      headerTitle="Next Event Near Me"
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
    >
      <div className="flex flex-col h-full">
        {/* Map View */}
        <div className="relative h-64 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
          {/* Current Location */}
          <div className="absolute w-4 h-4 bg-blue-600 rounded-full border-4 border-white shadow-lg"
            style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
          >
            <div className="absolute inset-0 bg-blue-600 rounded-full animate-ping opacity-75" />
          </div>

          {/* Nearby Event Markers */}
          {nearbyEvents.slice(0, 5).map((event, idx) => (
            <button
              key={event.id}
              onClick={() => onEventClick(event)}
              className="absolute transform -translate-x-1/2 -translate-y-full hover:scale-110 transition-transform"
              style={{
                top: `${40 + (idx * 10) % 40}%`,
                left: `${35 + (idx * 15) % 50}%`
              }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
                style={{ backgroundColor: getZoneColor(event.zone, event.location || event.address) }}
              >
                <MapPin className="w-4 h-4 text-white" />
              </div>
            </button>
          ))}

          {/* Proximity Circle Indicator */}
          <div
            className="absolute border-2 border-blue-400 border-dashed rounded-full opacity-30"
            style={{
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: `${proximityRadius * 30}px`,
              height: `${proximityRadius * 30}px`
            }}
          />
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 box-border">
          {/* Current Location Info */}
          <div className="bg-blue-50 dark:bg-gray-900/20 border border-blue-200 dark:border-gray-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Locate className="w-5 h-5 text-blue-600 dark:text-gray-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-800 dark:text-gray-200">
                  Current Location
                </p>
                <p className="text-xs text-blue-600 dark:text-gray-300 mt-1">
                  Las Vegas Strip • Using GPS
                </p>
              </div>
            </div>
          </div>

          {/* Proximity Radius Selector */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Search Radius: {proximityRadius} miles
            </label>
            <Slider
              min={1}
              max={10}
              step={1}
              value={[proximityRadius]}
              onValueChange={(values) => setProximityRadius(values[0])}
            />
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
              <span>1 mile</span>
              <span>10 miles</span>
            </div>
          </div>

          {/* Results */}
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-3">
              {nearbyEvents.length === 0 ? 'No events nearby' : `${nearbyEvents.length} event${nearbyEvents.length === 1 ? '' : 's'} nearby`}
            </h2>

            {nearbyEvents.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400 mb-2">No events found</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Try increasing the search radius
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {nearbyEvents.map((event, idx) => {
                  const eventStatus = getEventStatus(event);
                  const shouldPulse = eventStatus.isOngoing || eventStatus.isStartingSoon;
                  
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
                  
                  return (
                  <div
                    key={event.id}
                    onClick={() => {
                      setPreviewEvent(event);
                      setShowPreviewPopup(true);
                    }}
                    className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 relative overflow-hidden cursor-pointer hover:shadow-md transition-shadow w-full max-w-full box-border"
                    style={pulsingStyles}
                  >
                    {/* Rank Badge */}
                    <div className="absolute top-3 right-3 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      {idx + 1}
                    </div>

                    {/* Zone Color Bar */}
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1"
                      style={{ backgroundColor: getZoneColor(event.zone, event.location || event.address) }}
                    />

                    <div className="pl-3 pr-10">
                      {/* Title & Zone */}
                      <div className="mb-3">
                        <div className="flex items-center gap-2 mb-1">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: getZoneColor(event.zone, event.location || event.address) }}
                          />
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {getZoneDisplayName(event.zone, event.location || event.address, event.lat, event.lng)}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {event.title}
                        </h3>
                      </div>

                      {/* Location & Time */}
                      <div className="space-y-2 text-sm mb-4">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                          <MapPin className="w-4 h-4" />
                          <span>{event.location}</span>
                        </div>
                        <div className="flex items-center gap-2 text-blue-600 dark:text-gray-400">
                          <Clock className="w-4 h-4" />
                          <span>Starts {formatDistanceToNow(event.startTime, { addSuffix: true })}</span>
                        </div>
                      </div>

                      {/* Distance Info */}
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">
                              Distance
                            </p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {event.distance.toFixed(1)} miles
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500 dark:text-gray-400 text-xs mb-1">
                              Drive Time
                            </p>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {event.driveTime} min
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onNavigate(event.id)}
                          className="flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 px-3 rounded-lg font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
                        >
                          <Navigation className="w-4 h-4" />
                          Navigate
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewEvent(event);
                            setShowPreviewPopup(true);
                          }}
                          className="border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 py-2 px-3 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-[#1e3a5f] transition-colors"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      <EventPreviewPopup
        event={previewEvent}
        isOpen={showPreviewPopup}
        onClose={() => {
          setShowPreviewPopup(false);
          setPreviewEvent(null);
        }}
        onView={() => {
          if (previewEvent) {
            onEventClick(previewEvent);
          }
        }}
      />
    </MobileLayout>
  );
}