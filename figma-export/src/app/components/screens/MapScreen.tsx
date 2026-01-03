import { useState } from 'react';
import { MapPin, Navigation as NavigationIcon, Route as RouteIcon, Locate, ParkingCircle, X } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, parkingLocations } from '../../data/mockData';
import { EventCard } from '../EventCard';
import { ThemeToggle } from '../ThemeToggle';

interface MapScreenProps {
  events: Event[];
  routeEvents: string[];
  onEventClick: (event: Event) => void;
  onRemoveFromRoute: (eventId: string) => void;
  onOptimizeRoute: () => void;
  onFindNearestEvent: () => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
}

export function MapScreen({
  events,
  routeEvents,
  onEventClick,
  onRemoveFromRoute,
  onOptimizeRoute,
  onFindNearestEvent,
  currentTab,
  onTabChange
}: MapScreenProps) {
  const [showBottomSheet, setShowBottomSheet] = useState(true);
  const routeEventObjects = events.filter(e => routeEvents.includes(e.id));

  const totalDistance = routeEventObjects.length > 1 ? routeEventObjects.length * 2.5 : 0;
  const totalTime = routeEventObjects.length > 1 ? routeEventObjects.length * 35 : 0;

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Map & Routes"
      showHeader={true}
      headerActions={<ThemeToggle />}
    >
      <div className="relative h-full">
        {/* Map Area */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
          {/* Simulated Map with Event Markers */}
          <div className="relative w-full h-full">
            {/* Current Location */}
            <div className="absolute w-4 h-4 bg-blue-600 rounded-full border-4 border-white shadow-lg"
              style={{ top: '45%', left: '48%' }}
            >
              <div className="absolute inset-0 bg-blue-600 rounded-full animate-ping opacity-75" />
            </div>

            {/* Event Markers */}
            {events.slice(0, 8).map((event, idx) => (
              <button
                key={event.id}
                onClick={() => onEventClick(event)}
                className="absolute transform -translate-x-1/2 -translate-y-full hover:scale-110 transition-transform"
                style={{
                  top: `${30 + (idx * 8) % 60}%`,
                  left: `${35 + (idx * 11) % 50}%`
                }}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg border-2 border-white ${
                    routeEvents.includes(event.id) ? 'ring-4 ring-blue-400' : ''
                  }`}
                  style={{ backgroundColor: zoneColors[event.zone] }}
                >
                  <MapPin className="w-5 h-5 text-white" />
                </div>
              </button>
            ))}

            {/* Parking Markers */}
            {parkingLocations.slice(0, 3).map((parking, idx) => (
              <div
                key={parking.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  top: `${25 + idx * 25}%`,
                  left: `${60 + idx * 10}%`
                }}
              >
                <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                  <ParkingCircle className="w-4 h-4 text-white" />
                </div>
              </div>
            ))}

            {/* Route Lines */}
            {routeEventObjects.length > 1 && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                <path
                  d="M 48% 45% Q 40% 35% 45% 38%"
                  stroke="#3B82F6"
                  strokeWidth="3"
                  fill="none"
                  strokeDasharray="5,5"
                />
              </svg>
            )}
          </div>

          {/* Floating Action Buttons */}
          <div className="absolute bottom-32 right-4 space-y-3">
            <button
              onClick={onFindNearestEvent}
              className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
            >
              <NavigationIcon className="w-6 h-6" />
            </button>
            <button className="w-14 h-14 bg-white dark:bg-[#1a1a24] text-gray-700 dark:text-gray-200 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-center border border-gray-200 dark:border-gray-800">
              <Locate className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Bottom Sheet */}
        {showBottomSheet && (
          <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-[#1a1a24] rounded-t-3xl shadow-2xl max-h-[60vh] overflow-hidden border-t border-gray-200 dark:border-gray-800">
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
            </div>

            <div className="px-4 pb-4 overflow-y-auto max-h-[calc(60vh-40px)]">
              {routeEventObjects.length === 0 ? (
                <div className="py-12 text-center">
                  <RouteIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 mb-1">No events selected</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    Tap events on map or add from list
                  </p>
                </div>
              ) : (
                <>
                  {/* Route Summary */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 mb-4">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                      Route Summary
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {routeEventObjects.length}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Events</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {totalDistance.toFixed(1)}mi
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Distance</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          {Math.floor(totalTime / 60)}h {totalTime % 60}m
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Total Time</p>
                      </div>
                    </div>
                  </div>

                  {/* Selected Events */}
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                    Selected Events
                  </h3>
                  <div className="space-y-2 mb-4">
                    {routeEventObjects.map((event, idx) => (
                      <div key={event.id} className="relative">
                        <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold z-10">
                          {idx + 1}
                        </div>
                        <div className="pl-6">
                          <EventCard
                            event={event}
                            compact
                            onClick={() => onEventClick(event)}
                          />
                        </div>
                        <button
                          onClick={() => onRemoveFromRoute(event.id)}
                          className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2">
                    <button
                      onClick={onOptimizeRoute}
                      className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                    >
                      Optimize Route
                    </button>
                    <button
                      onClick={() => {
                        routeEvents.forEach(id => onRemoveFromRoute(id));
                      }}
                      className="w-full border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      Clear Route
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </MobileLayout>
  );
}