import { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation as NavigationIcon, Route as RouteIcon, Locate, ParkingCircle, X } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event, zoneColors, parkingLocations } from '../../data/mockData';
import { EventCard } from '../EventCard';
import { AddEventButton } from '../AddEventButton';
import { MenuButton } from '../MenuButton';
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
  onSignOut?: () => void;
  onSettingsClick?: () => void;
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
  onTabChange,
  onSignOut,
  onSettingsClick
}: MapScreenProps) {
  // #region agent log
  const debugData = {location:'MapScreen.tsx:132',message:'MapScreen component rendered',data:{eventsCount:events.length,routeEventsCount:routeEvents.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'};
  console.log('[DEBUG]', debugData);
  fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
  // #endregion
  
  const [showBottomSheet, setShowBottomSheet] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [bottomSheetHeight, setBottomSheetHeight] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const markerToEventMap = useRef<Map<any, Event>>(new Map()); // Map to track marker -> event relationship
  const parkingMarkersRef = useRef<any[]>([]);
  const currentLocationMarkerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const routeCirclesRef = useRef<any[]>([]);
  const observerRef = useRef<MutationObserver | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const initializationAttemptedRef = useRef<boolean>(false);
  const bottomSheetRef = useRef<HTMLDivElement>(null);
  
  // Default center: Las Vegas Strip
  const defaultCenter = { lat: 36.1147, lng: -115.1728 };
  
  const routeEventObjects = events.filter(e => routeEvents.includes(e.id));
  const totalDistance = routeEventObjects.length > 1 ? routeEventObjects.length * 2.5 : 0;
  const totalTime = routeEventObjects.length > 1 ? routeEventObjects.length * 35 : 0;

  // Initialize Google Maps (only once)
  useEffect(() => {
    const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'REDACTED_GOOGLE_API_KEY';

    function initializeMap() {
      if (!mapRef.current) {
        console.error('Map container ref is not available');
        return;
      }

      if (!window.google || !window.google.maps) {
        console.error('Google Maps API is not loaded');
        return;
      }

      // Ensure map container has dimensions
      const container = mapRef.current;
      if (!container) {
        console.error('Map container is null');
        return;
      }

      // Check if container has dimensions, if not wait for layout
      if (container.offsetWidth === 0 || container.offsetHeight === 0) {
        console.warn('Map container has no dimensions, retrying in 100ms...', {
          width: container.offsetWidth,
          height: container.offsetHeight
        });
        setTimeout(initializeMap, 100);
        return;
      }

      // Don't reinitialize if map already exists
      if (mapInstanceRef.current) {
        console.log('[MapScreen] Map already initialized, skipping...');
        return;
      }

      try {
        // Detect dark mode
        const isDarkMode = document.documentElement.classList.contains('dark') ||
          window.matchMedia('(prefers-color-scheme: dark)').matches;

        // Create map centered on Las Vegas Strip
        const map = new window.google.maps.Map(container, {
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
        console.log('[MapScreen] Google Maps initialized successfully');
        setMapLoaded(true);
        
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:216',message:'Google Maps initialized',data:{mapLoaded:true},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'})}).catch(()=>{});
        // #endregion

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
      } catch (error) {
        console.error('Error initializing Google Maps:', error);
        setMapError('Failed to initialize map. Please refresh the page.');
      }
    }

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      console.log('[MapScreen] Google Maps API already loaded, initializing map...');
      // Small delay to ensure DOM is ready
      setTimeout(initializeMap, 100);
    } else {
      // Load Google Maps script if not already loaded
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        console.log('[MapScreen] Google Maps script found, waiting for load...');
        existingScript.addEventListener('load', () => {
          console.log('[MapScreen] Existing Google Maps script loaded');
          setTimeout(initializeMap, 100);
        });
        // Also check if it's already loaded
        if (window.google && window.google.maps) {
          setTimeout(initializeMap, 100);
        }
      } else {
        console.log('[MapScreen] Loading Google Maps API script...');
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places,geometry`;
        script.async = true;
        script.defer = true;
        script.onload = () => {
          console.log('[MapScreen] Google Maps API script loaded successfully');
          setTimeout(initializeMap, 100);
        };
        script.onerror = (error) => {
          console.error('[MapScreen] Failed to load Google Maps API:', error);
          console.error('[MapScreen] API Key used:', API_KEY ? `${API_KEY.substring(0, 10)}...` : 'NOT SET');
          setMapError('Failed to load Google Maps. Please check your API key and network connection.');
        };
        document.head.appendChild(script);
      }
    }

    return () => {
      // Cleanup only on unmount
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []); // Only run once on mount

  // Update markers when events change (after map is loaded)
  useEffect(() => {
    // #region agent log
    const debugData1 = {location:'MapScreen.tsx:316',message:'MapScreen useEffect triggered',data:{mapLoaded,hasMap:!!mapInstanceRef.current,hasGoogle:!!window.google,eventsCount:events.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'};
    console.log('[DEBUG]', debugData1);
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData1)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion
    
    if (!mapLoaded || !mapInstanceRef.current || !window.google) {
      console.log('[MapScreen] Map not ready yet, waiting...', { mapLoaded, hasMap: !!mapInstanceRef.current, hasGoogle: !!window.google });
      return;
    }

    console.log(`[MapScreen] Updating markers for ${events.length} events`);

    // #region agent log
    const debugData2 = {location:'MapScreen.tsx:322',message:'MapScreen received events',data:{eventsCount:events.length,eventIds:events.slice(0,5).map(e=>e.id)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'};
    console.log('[DEBUG]', debugData2);
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData2)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion

    // Remove existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markerToEventMap.current.clear();

    // Filter to only show future events (same as event list)
    // An event is past if its endTime has passed
    const now = new Date();
    const futureEvents = events.filter(event => event.endTime >= now);
    
    console.log(`[MapScreen] Filtered to ${futureEvents.length} future events (from ${events.length} total)`);
    
    // #region agent log
    const pastEvents = events.filter(event => event.endTime < now);
    const debugData3 = {location:'MapScreen.tsx:333',message:'Future event filter results',data:{totalEvents:events.length,futureCount:futureEvents.length,pastCount:pastEvents.length,now:now.toISOString(),samplePastEvents:pastEvents.slice(0,3).map(e=>({id:e.id,title:e.title.substring(0,30),endTime:e.endTime.toISOString()}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'};
    console.log('[DEBUG]', debugData3);
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData3)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion

    // Filter events with valid coordinates (Las Vegas area: lat ~36.1, lng ~-115.2)
    // Valid coordinates: lat between 34.5-37.5, lng between -116.5 to -114.5 (expanded bounds for wider metro area)
    const MIN_LAT = 34.5;
    const MAX_LAT = 37.5;
    const MIN_LNG = -116.5;
    const MAX_LNG = -114.5;

    // Categorize events for diagnostic logging
    const eventsWithMissingCoords: Event[] = [];
    const eventsWithZeroCoords: Event[] = [];
    const eventsOutOfBounds: Event[] = [];
    const eventsWithValidCoords: Event[] = [];

    futureEvents.forEach((event) => {
      // Check for null/undefined/NaN coordinates first
      if (event.lat === null || event.lat === undefined || isNaN(event.lat) || 
          event.lng === null || event.lng === undefined || isNaN(event.lng)) {
        eventsWithMissingCoords.push(event);
        return;
      }

      // Check for zero coordinates (from null transformation in App.tsx or missing data)
      if (event.lat === 0 || event.lng === 0) {
        eventsWithZeroCoords.push(event);
        return;
      }

      // Check for invalid numbers (NaN)
      if (isNaN(event.lat) || isNaN(event.lng)) {
        eventsWithMissingCoords.push(event);
        return;
      }

      // Check bounds
      const hasValidLat = event.lat >= MIN_LAT && event.lat <= MAX_LAT;
      const hasValidLng = event.lng >= MIN_LNG && event.lng <= MAX_LNG;

      if (hasValidLat && hasValidLng) {
        eventsWithValidCoords.push(event);
      } else {
        eventsOutOfBounds.push(event);
      }
    });

    // Comprehensive diagnostic logging
    console.log(`[MapScreen] 📊 Event Coordinate Analysis:`);
    console.log(`  Total events received: ${events.length}`);
    console.log(`  Future events (after filtering): ${futureEvents.length}`);
    console.log(`  ✅ Valid coordinates: ${eventsWithValidCoords.length}`);
    console.log(`  ❌ Missing coordinates: ${eventsWithMissingCoords.length}`);
    console.log(`  ❌ Zero coordinates: ${eventsWithZeroCoords.length}`);
    console.log(`  ❌ Out of bounds: ${eventsOutOfBounds.length}`);
    console.log(`  📍 Displayed on map: ${eventsWithValidCoords.length} of ${futureEvents.length} future events`);
    
    // #region agent log
    const debugData4 = {location:'MapScreen.tsx:386',message:'Coordinate validation results',data:{totalEvents:events.length,futureCount:futureEvents.length,validCoords:eventsWithValidCoords.length,missingCoords:eventsWithMissingCoords.length,zeroCoords:eventsWithZeroCoords.length,outOfBounds:eventsOutOfBounds.length,minLat:MIN_LAT,maxLat:MAX_LAT,minLng:MIN_LNG,maxLng:MAX_LNG,sampleMissing:eventsWithMissingCoords.slice(0,3).map(e=>({id:e.id,title:e.title.substring(0,30),lat:e.lat,lng:e.lng})),sampleOutOfBounds:eventsOutOfBounds.slice(0,3).map(e=>({id:e.id,title:e.title.substring(0,30),lat:e.lat,lng:e.lng}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'};
    console.log('[DEBUG]', debugData4);
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData4)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion

    // Log examples of filtered events
    if (eventsWithMissingCoords.length > 0) {
      const examples = eventsWithMissingCoords.slice(0, 3).map(e => ({ 
        id: e.id, 
        title: e.title.substring(0, 50), 
        lat: e.lat, 
        lng: e.lng 
      }));
      console.warn(`[MapScreen] ⚠️ ${eventsWithMissingCoords.length} events missing coordinates:`, examples);
    }

    if (eventsWithZeroCoords.length > 0) {
      const examples = eventsWithZeroCoords.slice(0, 3).map(e => ({ 
        id: e.id, 
        title: e.title.substring(0, 50), 
        lat: e.lat, 
        lng: e.lng 
      }));
      console.warn(`[MapScreen] ⚠️ ${eventsWithZeroCoords.length} events with zero coordinates (likely null in database):`, examples);
    }

    if (eventsOutOfBounds.length > 0) {
      const examples = eventsOutOfBounds.slice(0, 5).map(e => ({ 
        id: e.id, 
        title: e.title.substring(0, 50), 
        lat: e.lat, 
        lng: e.lng,
        reason: `lat ${e.lat < MIN_LAT ? '<' : '>'} ${e.lat < MIN_LAT ? MIN_LAT : MAX_LAT} or lng ${e.lng < MIN_LNG ? '<' : '>'} ${e.lng < MIN_LNG ? MIN_LNG : MAX_LNG}`
      }));
      console.warn(`[MapScreen] ⚠️ ${eventsOutOfBounds.length} events outside Las Vegas bounds (${MIN_LAT}-${MAX_LAT}, ${MIN_LNG}-${MAX_LNG}):`, examples);
    }

    // Add event markers only for events with valid coordinates
    // #region agent log
    const sampleEventCoords = eventsWithValidCoords.slice(0, 10).map(e => ({id: e.id, title: e.title.substring(0, 30), lat: e.lat, lng: e.lng}));
    console.log('[DEBUG] Sample event coordinates before marker creation:', sampleEventCoords);
    
    // Check for duplicate coordinates (indicates old hardcoded values)
    const coordMap = new Map<string, number>();
    eventsWithValidCoords.forEach(e => {
      const key = `${e.lat.toFixed(4)},${e.lng.toFixed(4)}`;
      coordMap.set(key, (coordMap.get(key) || 0) + 1);
    });
    const duplicateCoords = Array.from(coordMap.entries()).filter(([_, count]) => count > 1);
    if (duplicateCoords.length > 0) {
      console.warn(`[MapScreen] ⚠️ Found ${duplicateCoords.length} duplicate coordinate sets (likely old hardcoded values). Run sync to geocode all events.`);
      console.warn(`[MapScreen] Duplicate coordinates:`, duplicateCoords.slice(0, 5));
    }
    
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:455',message:'Event coordinates before marker creation',data:{sampleCoords:sampleEventCoords,totalValid:eventsWithValidCoords.length,duplicateCoordsCount:duplicateCoords.length,uniqueCoords:coordMap.size},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'G'})}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion
    
    markersRef.current = eventsWithValidCoords.map((event) => {
      const isInRoute = routeEvents.includes(event.id);
      const marker = new window.google.maps.Marker({
        position: { lat: event.lat, lng: event.lng },
        map: mapInstanceRef.current,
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

      // Store the event-to-marker relationship
      markerToEventMap.current.set(marker, event);

      // Add click listener - show preview popup instead of going directly to detail
      marker.addListener('click', () => {
        setPreviewEvent(event);
        setShowPreviewPopup(true);
      });

      return marker;
    });

    console.log(`[MapScreen] ✅ Created ${markersRef.current.length} markers on the map`);
    
    // #region agent log
    const debugData5 = {location:'MapScreen.tsx:427',message:'Markers created',data:{markersCreated:markersRef.current.length,validEventsCount:eventsWithValidCoords.length,markerPositions:markersRef.current.slice(0,5).map(m=>({lat:m.position.lat(),lng:m.position.lng()}))},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'};
    console.log('[DEBUG]', debugData5);
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(debugData5)}).catch((e)=>console.error('[DEBUG] Fetch failed:',e));
    // #endregion

    // Add parking markers only when there are events
    parkingMarkersRef.current.forEach(marker => marker.setMap(null));
    if (futureEvents.length > 0) {
      parkingMarkersRef.current = parkingLocations.map((parking) => {
        const marker = new window.google.maps.Marker({
          position: { lat: parking.lat, lng: parking.lng },
          map: mapInstanceRef.current,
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
  }, [events, routeEvents, mapLoaded]); // Update when events or routeEvents change (future filtering happens inside)

  // Separate effect to update route when routeEvents changes (after map is loaded)
  useEffect(() => {
    if (!mapLoaded || !mapInstanceRef.current || !window.google) return;

    // Filter to only future events (same as main marker filtering)
    const now = new Date();
    const futureEvents = events.filter(event => event.endTime >= now);

    // Filter route events to only include those with valid coordinates
    // Use same bounds as main marker filtering (34.5-37.5 lat, -116.5 to -114.5 lng)
    const MIN_LAT = 34.5;
    const MAX_LAT = 37.5;
    const MIN_LNG = -116.5;
    const MAX_LNG = -114.5;

    const routeEventObjects = futureEvents.filter(e => {
      if (!e.lat || !e.lng || e.lat === 0 || e.lng === 0 || isNaN(e.lat) || isNaN(e.lng)) {
        return false;
      }
      const hasValidLat = e.lat >= MIN_LAT && e.lat <= MAX_LAT;
      const hasValidLng = e.lng >= MIN_LNG && e.lng <= MAX_LNG;
      return routeEvents.includes(e.id) && hasValidLat && hasValidLng;
    });

    // Remove existing route circles
    routeCirclesRef.current.forEach(circle => circle.setMap(null));
    routeCirclesRef.current = [];

    // Remove existing route polyline
    if (routePolylineRef.current) {
      routePolylineRef.current.setMap(null);
      routePolylineRef.current = null;
    }

    // Update markers and add route circles for route events
    // Use the marker-to-event map to find the event for each marker
    markersRef.current.forEach((marker) => {
      const event = markerToEventMap.current.get(marker);
      if (!event) return;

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
    });

    // Draw route polyline if we have route events with valid coordinates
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

  // Track bottom sheet height to position controls above it
  useEffect(() => {
    if (!bottomSheetRef.current) return;

    const updateHeight = () => {
      if (bottomSheetRef.current) {
        const height = bottomSheetRef.current.offsetHeight;
        setBottomSheetHeight(height);
      }
    };

    // Initial measurement
    updateHeight();

    // Watch for height changes
    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(bottomSheetRef.current);

    // Also update when collapse state changes
    const timeoutId = setTimeout(updateHeight, 350); // Match transition duration

    return () => {
      resizeObserver.disconnect();
      clearTimeout(timeoutId);
    };
  }, [isCollapsed, showBottomSheet, routeEventObjects.length]);

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Map & Routes"
      showHeader={true}
      onSignOut={onSignOut}
      onSettingsClick={onSettingsClick}
      isMenuOpen={isMenuOpen}
      onMenuToggle={setIsMenuOpen}
    >
      <div className="relative w-full h-full" style={{ flex: 1, minHeight: 0 }}>
        {/* Google Maps Container */}
        <div 
          ref={mapRef} 
          className="absolute inset-0 w-full h-full"
          style={{ width: '100%', height: '100%' }}
        />

        {/* Loading Fallback */}
        {!mapLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center z-10 pointer-events-none">
            <div className="text-center px-4">
              {mapError ? (
                <>
                  <div className="text-red-500 text-4xl mb-4">⚠️</div>
                  <p className="text-red-600 dark:text-red-400 font-semibold mb-2">Map Loading Error</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{mapError}</p>
                  <button
                    onClick={() => {
                      setMapError(null);
                      setMapLoaded(false);
                      window.location.reload();
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Retry
                  </button>
                </>
              ) : (
                <>
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Loading map...</p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">This may take a few seconds</p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Floating Action Buttons - positioned above bottom sheet */}
        <div 
          className="absolute right-4 sm:right-6 flex flex-col gap-4 z-50 pointer-events-auto transition-all duration-300 ease-in-out"
          style={{ 
            bottom: `${bottomSheetHeight + 16}px` // 16px gap above bottom sheet
          }}
        >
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
            className="w-14 h-14 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 rounded-full shadow-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-center border border-gray-200 dark:border-gray-700 pointer-events-auto"
          >
            <Locate className="w-6 h-6" />
          </button>
        </div>

        {/* Bottom Sheet */}
        {showBottomSheet && (
          <div 
            ref={bottomSheetRef}
            className={`absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl overflow-hidden border-t border-gray-200 dark:border-gray-700 transition-all duration-300 ease-in-out ${
              isCollapsed ? 'max-h-[60px]' : 'max-h-[60vh]'
            }`}
          >
            {/* Drag Handle */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={`w-full flex justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors active:bg-gray-100 dark:active:bg-gray-700/50 ${
                routeEventObjects.length === 0 ? 'pt-1.5 pb-1' : 'pt-3 pb-2'
              }`}
              aria-label={isCollapsed ? 'Expand bottom sheet' : 'Collapse bottom sheet'}
            >
              <div className={`bg-gray-300 dark:bg-gray-600 rounded-full ${
                routeEventObjects.length === 0 ? 'w-8 h-1' : 'w-12 h-1.5'
              }`} />
            </button>

            <div className={`px-4 pb-4 overflow-y-auto overflow-x-hidden box-border transition-all duration-300 ease-in-out ${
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
                  <div className="bg-blue-50 dark:bg-gray-900/20 rounded-lg p-4 mb-4">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                      Route Summary
                    </h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-gray-400">
                          {routeEventObjects.length}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Events</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-gray-400">
                          {totalDistance.toFixed(1)}mi
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">Distance</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-blue-600 dark:text-gray-400">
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
                      className="w-full border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-[#1e3a5f] transition-colors"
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

      {/* Add Event Modal */}
      <AddEventModal
        isOpen={showAddEventModal}
        onClose={() => setShowAddEventModal(false)}
        onSuccess={() => {
          // Refresh events list after successful creation
          window.dispatchEvent(new CustomEvent('refreshEvents'));
        }}
      />

      {/* Floating Button Pair */}
      <MenuButton onClick={() => setIsMenuOpen(true)} />
      <AddEventButton onClick={() => setShowAddEventModal(true)} />
    </MobileLayout>
  );
}