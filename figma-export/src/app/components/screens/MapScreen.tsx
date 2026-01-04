import { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation as NavigationIcon, Route as RouteIcon, Locate, ParkingCircle, X } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, parkingLocations } from '../../data/mockData';
import { EventCard } from '../EventCard';
import { ThemeToggle } from '../ThemeToggle';
import { AddEventButton } from '../AddEventButton';
import { AddEventModal } from '../AddEventModal';
import { EventPreviewPopup } from '../EventPreviewPopup';

declare global {
  interface Window {
    google: any;
  }
}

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

// Dark mode map styles
const darkMapStyles = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }]
  },
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }]
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#263c3f' }]
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#6b9a76' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#38414e' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#212a37' }]
  },
  {
    featureType: 'road',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9ca5b3' }]
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#746855' }]
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#1f2835' }]
  },
  {
    featureType: 'road.highway',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#f3d19c' }]
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#2f3948' }]
  },
  {
    featureType: 'transit.station',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#d59563' }]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#17263c' }]
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#515c6d' }]
  },
  {
    featureType: 'water',
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#17263c' }]
  }
];

const lightMapStyles = [
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }]
  }
];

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
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const parkingMarkersRef = useRef<any[]>([]);
  const currentLocationMarkerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const routeCirclesRef = useRef<any[]>([]);
  const observerRef = useRef<MutationObserver | null>(null);
  
  // Default center: Las Vegas Strip
  const defaultCenter = { lat: 36.1147, lng: -115.1728 };
  
  const routeEventObjects = events.filter(e => routeEvents.includes(e.id));
  const totalDistance = routeEventObjects.length > 1 ? routeEventObjects.length * 2.5 : 0;
  const totalTime = routeEventObjects.length > 1 ? routeEventObjects.length * 35 : 0;

  // Initialize Google Maps
  useEffect(() => {
    const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'REDACTED_GOOGLE_API_KEY';

    function initializeMap() {
      if (!mapRef.current || !window.google) return;

      // Detect dark mode
      const isDarkMode = document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches;

      // Create map centered on Las Vegas Strip
      const map = new window.google.maps.Map(mapRef.current, {
        center: defaultCenter,
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'greedy',
        styles: isDarkMode ? darkMapStyles : lightMapStyles
      });

      mapInstanceRef.current = map;
      setMapLoaded(true);

      // Add current location marker (Las Vegas Strip area)
      currentLocationMarkerRef.current = new window.google.maps.Marker({
        position: defaultCenter,
        map: map,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#3B82F6',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 3
        },
        title: 'Current Location',
        zIndex: 1000
      });

      // Add pulsing animation for current location
      const pulseMarker = new window.google.maps.Circle({
        strokeColor: '#3B82F6',
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: '#3B82F6',
        fillOpacity: 0.35,
        map: map,
        center: defaultCenter,
        radius: 500,
        zIndex: 999
      });

      // Add event markers
      markersRef.current = events.map((event) => {
        const isInRoute = routeEvents.includes(event.id);
        const marker = new window.google.maps.Marker({
          position: { lat: event.lat, lng: event.lng },
          map: map,
          title: event.title,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: zoneColors[event.zone],
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2
          },
          zIndex: isInRoute ? 100 : 50
        });

        // Add click listener - show preview popup instead of going directly to detail
        marker.addListener('click', () => {
          setPreviewEvent(event);
          setShowPreviewPopup(true);
        });

        // Note: Route circles will be added in updateRoute function

        return marker;
      });

      // Add parking markers only when there are events
      if (events.length > 0) {
        parkingMarkersRef.current = parkingLocations.map((parking) => {
          const marker = new window.google.maps.Marker({
            position: { lat: parking.lat, lng: parking.lng },
            map: map,
            title: parking.name,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#10B981',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2
            },
            zIndex: 30
          });
          return marker;
        });
      } else {
        parkingMarkersRef.current = [];
      }

      // Watch for theme changes
      const observer = new MutationObserver(() => {
        const isDark = document.documentElement.classList.contains('dark') ||
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setOptions({
            styles: isDark ? darkMapStyles : lightMapStyles
          });
        }
      });

      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });

      observerRef.current = observer;
    }

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      initializeMap();
    } else {
      // Load Google Maps script if not already loaded
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        existingScript.addEventListener('load', initializeMap);
      } else {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onload = initializeMap;
        script.onerror = () => {
          console.error('Failed to load Google Maps API');
        };
        document.head.appendChild(script);
      }
    }

    return () => {
      // Cleanup
      markersRef.current.forEach(marker => marker.setMap(null));
      parkingMarkersRef.current.forEach(marker => marker.setMap(null));
      routeCirclesRef.current.forEach(circle => circle.setMap(null));
      if (currentLocationMarkerRef.current) {
        currentLocationMarkerRef.current.setMap(null);
      }
      if (routePolylineRef.current) {
        routePolylineRef.current.setMap(null);
      }
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [events, routeEvents, onEventClick]);

  // Separate effect to update route when routeEvents changes (after map is loaded)
  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current || !window.google) return;

    const routeEventObjects = events.filter(e => routeEvents.includes(e.id));

    // Remove existing route circles
    routeCirclesRef.current.forEach(circle => circle.setMap(null));
    routeCirclesRef.current = [];

    // Remove existing route polyline
    if (routePolylineRef.current) {
      routePolylineRef.current.setMap(null);
      routePolylineRef.current = null;
    }

    // Update markers and add route circles for route events
    markersRef.current.forEach((marker, idx) => {
      const event = events[idx];
      if (event) {
        const isInRoute = routeEvents.includes(event.id);
        // Update marker z-index for route events
        if (isInRoute) {
          marker.setZIndex(100);
          // Add ring for route events
          const circle = new window.google.maps.Circle({
            strokeColor: '#3B82F6',
            strokeOpacity: 0.8,
            strokeWeight: 3,
            fillColor: '#3B82F6',
            fillOpacity: 0.2,
            map: mapInstanceRef.current,
            center: { lat: event.lat, lng: event.lng },
            radius: 200
          });
          routeCirclesRef.current.push(circle);
        } else {
          marker.setZIndex(50);
        }
      }
    });

    // Draw route polyline if we have route events
    if (routeEventObjects.length > 1) {
      const routePath = routeEventObjects.map(event => ({
        lat: event.lat,
        lng: event.lng
      }));

      routePolylineRef.current = new window.google.maps.Polyline({
        path: routePath,
        geodesic: true,
        strokeColor: '#3B82F6',
        strokeOpacity: 0.8,
        strokeWeight: 4,
        map: mapInstanceRef.current,
        zIndex: 1
      });
    }
  }, [routeEvents, events, mapLoaded]);

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Map & Routes"
      showHeader={true}
      headerActions={
        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      }
    >
      <div className="relative h-full w-full">
        {/* Google Maps Container */}
        <div 
          ref={mapRef} 
          className="absolute inset-0 w-full h-full"
          style={{ minHeight: '100%', width: '100%', left: 0, right: 0 }}
        />

        {/* Loading Fallback */}
        {!mapLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">Loading map...</p>
            </div>
          </div>
        )}

        {/* Floating Action Buttons */}
        <div className="absolute bottom-40 right-4 sm:right-6 flex flex-col gap-4 z-50 pointer-events-auto">
          <button
            onClick={onFindNearestEvent}
            className="w-14 h-14 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full shadow-lg hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center justify-center pointer-events-auto"
          >
            <NavigationIcon className="w-6 h-6" />
          </button>
          <button 
            onClick={() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.setCenter(defaultCenter);
                mapInstanceRef.current.setZoom(13);
              }
            }}
            className="w-14 h-14 bg-white dark:bg-[#1e2a3a] text-gray-700 dark:text-gray-200 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-[#2d4a6f] transition-colors flex items-center justify-center border border-gray-200 dark:border-[#2d4a6f] pointer-events-auto"
          >
            <Locate className="w-6 h-6" />
          </button>
        </div>

        {/* Bottom Sheet */}
        {showBottomSheet && (
          <div className={`absolute bottom-0 left-0 right-0 bg-white dark:bg-[#1e2a3a] rounded-t-3xl shadow-2xl overflow-hidden border-t border-gray-200 dark:border-[#2d4a6f] transition-all duration-300 ease-in-out ${
            isCollapsed ? 'max-h-[60px]' : 'max-h-[60vh]'
          }`}>
            {/* Drag Handle */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`w-full flex justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-[#2d4a6f]/50 transition-colors active:bg-gray-100 dark:active:bg-gray-700/50 ${
                routeEventObjects.length === 0 ? 'pt-1.5 pb-1' : 'pt-3 pb-2'
              }`}
              aria-label={isCollapsed ? 'Expand bottom sheet' : 'Collapse bottom sheet'}
            >
              <div className={`bg-gray-300 dark:bg-gray-600 rounded-full ${
                routeEventObjects.length === 0 ? 'w-8 h-1' : 'w-12 h-1.5'
              }`} />
            </button>

            <div className={`px-4 pb-4 overflow-y-auto transition-all duration-300 ease-in-out ${
              isCollapsed ? 'max-h-0 opacity-0 overflow-hidden' : 'max-h-[calc(60vh-40px)] opacity-100'
            }`}>
              {routeEventObjects.length === 0 ? (
                <div className="py-6 text-center">
                  <RouteIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-0.5">No events selected</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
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
                            onClick={() => {
                              setPreviewEvent(event);
                              setShowPreviewPopup(true);
                            }}
                          />
                        </div>
                        <button
                          onClick={() => onRemoveFromRoute(event.id)}
                          className="absolute bottom-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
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
                      className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
                    >
                      Optimize Route
                    </button>
                    <button
                      onClick={() => {
                        routeEvents.forEach(id => onRemoveFromRoute(id));
                      }}
                      className="w-full border border-gray-300 dark:border-[#1e3a5f] text-gray-700 dark:text-gray-300 py-3 px-4 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-[#1e3a5f] transition-colors"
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

      {/* Event Preview Popup - Only on Maps Page */}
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
            setShowPreviewPopup(false);
            setPreviewEvent(null);
          }
        }}
      />
    </MobileLayout>
  );
}