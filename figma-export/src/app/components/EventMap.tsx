import { useEffect, useRef, useState } from 'react';
import { Navigation } from 'lucide-react';
import { toast } from 'sonner';
import { zoneColors, getZoneColor, StripZone } from '../data/mockData';

interface EventMapProps {
  lat?: number;
  lng?: number;
  title?: string;
  className?: string;
  zone?: StripZone;
  location?: string;
  address?: string;
}

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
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

export function EventMap({ lat, lng, title, className = '', zone, location, address }: EventMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const userLocationMarkerRef = useRef<any>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    // Google Maps API key - can be moved to environment variable
    const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'REDACTED_GOOGLE_API_KEY';

    // Determine if we have valid event coordinates
    const hasEventLocation = lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng);

    // Get user's current location if no event location is provided
    function getUserLocation(callback: (location: { lat: number; lng: number }) => void) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLat = position.coords.latitude;
            const userLng = position.coords.longitude;
            const location = { lat: userLat, lng: userLng };
            setUserLocation(location);
            callback(location);
          },
          (error) => {
            console.log('Location error:', error);
            if (error.code === 1) {
              setLocationError('Location permission denied');
            } else {
              setLocationError('Location unavailable');
            }
            // Fallback to Las Vegas Strip if geolocation fails
            const fallbackLocation = { lat: 36.1147, lng: -115.1728 };
            callback(fallbackLocation);
          },
          {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
          }
        );
      } else {
        // Fallback to Las Vegas Strip if geolocation is not supported
        const fallbackLocation = { lat: 36.1147, lng: -115.1728 };
        callback(fallbackLocation);
      }
    }

    function initializeMap(center: { lat: number; lng: number }, showEventMarker: boolean) {
      if (!mapRef.current || !window.google) return;

      // Detect dark mode
      const isDarkMode = document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches;

      // Create map centered on determined location
      const map = new window.google.maps.Map(mapRef.current, {
        center: center,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false, // Use custom zoom controls instead
        gestureHandling: 'auto', // Enable pinch-to-zoom and scroll-to-zoom
        disableDefaultUI: false, // Keep default UI controls
        clickableIcons: true,
        keyboardShortcuts: true,
        styles: isDarkMode ? darkMapStyles : lightMapStyles
      });

      mapInstanceRef.current = map;

      // Only add event marker if we have valid event coordinates
      if (showEventMarker) {
        // Determine zone color for marker
        const zoneColor = zone ? getZoneColor(zone, location || address) : '#ef4444'; // Default to red if no zone
        
        // Add marker for event location with zone color
        const marker = new window.google.maps.Marker({
          position: { lat: lat!, lng: lng! },
          map: map,
          title: title || 'Event Location',
          animation: window.google.maps.Animation.DROP,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: zoneColor,
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2
          }
        });

        markerRef.current = marker;
      }

      // Always show user location marker if available
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const userLat = position.coords.latitude;
            const userLng = position.coords.longitude;
            setUserLocation({ lat: userLat, lng: userLng });

            // Add user location marker
            if (mapInstanceRef.current) {
              const userMarker = new window.google.maps.Marker({
                position: { lat: userLat, lng: userLng },
                map: mapInstanceRef.current,
                icon: {
                  path: window.google.maps.SymbolPath.CIRCLE,
                  scale: 8,
                  fillColor: '#4285F4',
                  fillOpacity: 1,
                  strokeColor: '#FFFFFF',
                  strokeWeight: 2
                },
                title: 'Your Location',
                zIndex: 1000
              });
              userLocationMarkerRef.current = userMarker;
            }
          },
          (error) => {
            console.log('Location error:', error);
            if (error.code === 1) {
              setLocationError('Location permission denied');
            } else {
              setLocationError('Location unavailable');
            }
          },
          {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
          }
        );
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

    // Determine map center: use event location if available, otherwise get user location
    if (hasEventLocation) {
      // Use event location
      const center = { lat: lat!, lng: lng! };
      
      // Check if Google Maps is already loaded
      if (window.google && window.google.maps) {
        initializeMap(center, true);
      } else {
        // Load Google Maps script if not already loaded
        const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
        if (existingScript) {
          existingScript.addEventListener('load', () => initializeMap(center, true));
        } else {
          const script = document.createElement('script');
          script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places`;
          script.async = true;
          script.defer = true;
          script.onload = () => initializeMap(center, true);
          script.onerror = () => {
            console.error('Failed to load Google Maps API');
          };
          document.head.appendChild(script);
        }
      }
    } else {
      // No event location - get user location first, then initialize map
      getUserLocation((center) => {
        // Check if Google Maps is already loaded
        if (window.google && window.google.maps) {
          initializeMap(center, false);
        } else {
          // Load Google Maps script if not already loaded
          const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
          if (existingScript) {
            existingScript.addEventListener('load', () => initializeMap(center, false));
          } else {
            const script = document.createElement('script');
            script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places`;
            script.async = true;
            script.defer = true;
            script.onload = () => initializeMap(center, false);
            script.onerror = () => {
              console.error('Failed to load Google Maps API');
            };
            document.head.appendChild(script);
          }
        }
      });
    }

    return () => {
      // Cleanup
      if (markerRef.current) {
        markerRef.current.setMap(null);
      }
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.setMap(null);
      }
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [lat, lng, title, zone, location, address]);

  const handleCenterOnUserLocation = () => {
    if (userLocation && mapInstanceRef.current) {
      mapInstanceRef.current.setCenter(userLocation);
      mapInstanceRef.current.setZoom(15);
    } else if (navigator.geolocation) {
      // Request location if not already available
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;
          const location = { lat: userLat, lng: userLng };
          setUserLocation(location);

          if (mapInstanceRef.current) {
            mapInstanceRef.current.setCenter(location);
            mapInstanceRef.current.setZoom(15);

            // Add marker if it doesn't exist
            if (!userLocationMarkerRef.current) {
              const userMarker = new window.google.maps.Marker({
                position: location,
                map: mapInstanceRef.current,
                icon: {
                  path: window.google.maps.SymbolPath.CIRCLE,
                  scale: 8,
                  fillColor: '#4285F4',
                  fillOpacity: 1,
                  strokeColor: '#FFFFFF',
                  strokeWeight: 2
                },
                title: 'Your Location',
                zIndex: 1000
              });
              userLocationMarkerRef.current = userMarker;
            }
          }
        },
        (error) => {
          if (error.code === 1) {
            toast.error('Location permission denied. Please enable location access in your browser settings.');
          } else {
            toast.error('Unable to get your location. Please check your device settings.');
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      toast.error('Geolocation is not supported by your browser.');
    }
  };

  return (
    <div 
      className={`w-full h-full relative ${className}`}
      style={{ minHeight: '200px', position: 'relative' }}
    >
      <div 
        ref={mapRef} 
        className="w-full h-full"
        style={{ position: 'relative' }}
      />
      {/* Custom Map Controls Overlay - Positioned outside map container to avoid overflow clipping */}
      <div 
        className="absolute top-3 right-3 flex flex-col gap-2" 
        style={{ 
          pointerEvents: 'none',
          zIndex: 10000,
          position: 'absolute'
        }}
      >
        {/* Zoom In Button */}
        <button
          onClick={() => {
            if (mapInstanceRef.current) {
              const currentZoom = mapInstanceRef.current.getZoom() || 15;
              mapInstanceRef.current.setZoom(currentZoom + 1);
            }
          }}
          className="bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg p-2 shadow-lg border border-gray-200 dark:border-gray-700 transition-all hover:scale-110 active:scale-95"
          style={{ pointerEvents: 'auto', cursor: 'pointer' }}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
        
        {/* Zoom Out Button */}
        <button
          onClick={() => {
            if (mapInstanceRef.current) {
              const currentZoom = mapInstanceRef.current.getZoom() || 15;
              mapInstanceRef.current.setZoom(Math.max(currentZoom - 1, 1));
            }
          }}
          className="bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg p-2 shadow-lg border border-gray-200 dark:border-gray-700 transition-all hover:scale-110 active:scale-95"
          style={{ pointerEvents: 'auto', cursor: 'pointer' }}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        
        {/* My Location Button */}
        <button
          onClick={handleCenterOnUserLocation}
          className="bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg p-2 shadow-lg border border-gray-200 dark:border-gray-700 transition-all hover:scale-110 active:scale-95"
          style={{ pointerEvents: 'auto', cursor: 'pointer' }}
          aria-label="Center on my location"
          title="Center on my location"
        >
          <Navigation className="w-5 h-5" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

