import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';

// Conditionally import react-native-maps only on native platforms
let MapView: any;
let Marker: any;
let Polyline: any;
let PROVIDER_GOOGLE: any;

if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
  Polyline = Maps.Polyline;
  PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
}
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Location from 'expo-location';
import { locationService } from '../../services/location';
import { Ionicons } from '@expo/vector-icons';
import { useEvents } from '../../hooks/useEvents';
import { apiService } from '../../services/api';
import { zoneColors } from '../../constants/colors';
import { Event } from '../../types';
import EventCard from '../../components/EventCard';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import { RootStackParamList } from '../../types/navigation';

type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function MapScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const { events } = useEvents({ autoSync: true });
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [optimizedRoute, setOptimizedRoute] = useState<any>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [showBottomSheet] = useState(true);
  
  // Bottom sheet animation
  const bottomSheetTranslateY = useSharedValue(300);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  // Animate bottom sheet on mount and when content changes
  useEffect(() => {
    bottomSheetTranslateY.value = withSpring(0, {
      damping: 20,
      stiffness: 100,
    });
  }, [selectedEvents.length]);

  const bottomSheetAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: bottomSheetTranslateY.value }],
    };
  });

  // Load route from navigation params
  useEffect(() => {
    const routeData = (route.params as any)?.route;
    if (routeData) {
      setOptimizedRoute(routeData);
      // Set route coordinates for polyline
      if (routeData.events && Array.isArray(routeData.events)) {
        const coords = routeData.events
          .filter((e: Event) => e && e.lat && e.lng && !isNaN(e.lat) && !isNaN(e.lng))
          .map((e: Event) => ({
            latitude: e.lat,
            longitude: e.lng,
          }));
        setRouteCoordinates(coords);
        setSelectedEvents(routeData.events);
      }
    }
  }, [route.params]);

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    try {
      const status = await locationService.requestPermissionOnce();
      if (status !== 'granted') {
        console.warn('Location permission not granted, using default region');
        // Don't show alert immediately - let map show with default region
        // User can still interact with the map
        return;
      }

      const location = await locationService.getCurrentLocation();
      if (location) {
        setUserLocation(location);
      }
    } catch (error) {
      console.error('Error getting location:', error);
      // Map will still show with default Las Vegas region
    }
  };

  const handleFindNextEvent = () => {
    navigation.navigate('NearestEvent');
  };

  const handleOptimizeRoute = async () => {
    if (selectedEvents.length === 0) return;

    setIsOptimizing(true);
    try {
      const eventIds = selectedEvents.map((e) => e.id);
      const currentLocation = userLocation
        ? { lat: userLocation.coords.latitude, lng: userLocation.coords.longitude }
        : undefined;

      const result = await apiService.optimizeRoute(eventIds, currentLocation);
      setOptimizedRoute(result);

      // Set route coordinates
      if (result.events && Array.isArray(result.events)) {
        const coords = result.events
          .filter((e: Event) => e && e.lat && e.lng && !isNaN(e.lat) && !isNaN(e.lng))
          .map((e: Event) => ({
            latitude: e.lat,
            longitude: e.lng,
          }));
        setRouteCoordinates(coords);
      }
    } catch (error) {
      console.error('Route optimization error:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleRemoveEvent = (eventId: string) => {
    setSelectedEvents((prev) => prev.filter((e) => e.id !== eventId));
    setOptimizedRoute(null);
    setRouteCoordinates([]);
  };

  const handleClearRoute = () => {
    setSelectedEvents([]);
    setOptimizedRoute(null);
    setRouteCoordinates([]);
  };

  const getMarkerColor = (zone: string) => {
    const validZone = zone as keyof typeof zoneColors;
    return zoneColors[validZone] || zoneColors['off-strip'];
  };

  const totalDistance = optimizedRoute?.totalDistance || (selectedEvents.length > 1 ? selectedEvents.length * 2.5 : 0);
  const totalTime = optimizedRoute?.totalTime || (selectedEvents.length > 1 ? selectedEvents.length * 35 : 0);

  const region = userLocation
    ? {
        latitude: userLocation.coords.latitude,
        longitude: userLocation.coords.longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      }
    : {
        latitude: 36.1147, // Las Vegas Strip center
        longitude: -115.1728,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };

  // Web-compatible map view
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, dynamicStyles.container]}>
        {/* Header - Matching Figma */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Map & Routes</Text>
        </View>

        {/* Map Area - Matching Figma */}
        <View style={[styles.map, dynamicStyles.map]}>
          {/* Current Location Marker */}
          <View style={styles.currentLocationMarker}>
            <View style={styles.currentLocationDot} />
            <View style={styles.currentLocationPulse} />
          </View>

          {/* Event Markers */}
          {events.slice(0, 8).map((event, idx) => {
            const isSelected = selectedEvents.some((e) => e.id === event.id);
            return (
              <TouchableOpacity
                key={event.id}
                style={[
                  styles.eventMarker,
                  {
                    top: `${30 + (idx * 8) % 60}%`,
                    left: `${35 + (idx * 11) % 50}%`,
                  },
                ]}
                onPress={() => {
                  if (isSelected) {
                    handleRemoveEvent(event.id);
                  } else {
                    setSelectedEvents((prev) => [...prev, event]);
                  }
                }}
              >
                <View
                  style={[
                    styles.markerCircle,
                    { backgroundColor: getMarkerColor(event.zone) },
                    isSelected && styles.selectedMarker,
                    (event.starred || false) && styles.starredMarker,
                  ]}
                >
                  <Ionicons name="location" size={20} color="#ffffff" />
                  {(event.starred || false) && (
                    <View style={styles.starredMarkerBorder} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Floating Action Buttons - Matching Figma */}
        <View style={styles.fabContainer}>
          <TouchableOpacity
            style={styles.fab}
            onPress={handleFindNextEvent}
          >
            <Ionicons name="navigate" size={24} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.fab, styles.fabSecondary, dynamicStyles.fabSecondary]}>
            <Ionicons name="locate" size={24} color={isDark ? '#d1d5db' : '#374151'} />
          </TouchableOpacity>
        </View>

        {/* Bottom Sheet - Matching Figma */}
        {showBottomSheet && (
          <Animated.View style={[styles.bottomSheet, dynamicStyles.bottomSheet, bottomSheetAnimatedStyle]}>
            {/* Drag Handle - Matching Figma */}
            <View style={styles.dragHandleContainer}>
              <View style={[styles.dragHandle, dynamicStyles.dragHandle]} />
            </View>

            <ScrollView
              style={styles.bottomSheetContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.bottomSheetScrollContent}
            >
              {selectedEvents.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="git-merge" size={48} color="#9ca3af" />
                  <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No events selected</Text>
                  <Text style={[styles.emptyStateSubtitle, dynamicStyles.emptyStateSubtitle]}>
                    Tap events on map or add from list
                  </Text>
                </View>
              ) : (
                <>
                  {/* Route Summary - Matching Figma */}
                  <View style={[styles.routeSummary, dynamicStyles.routeSummary]}>
                    <Text style={[styles.routeSummaryTitle, dynamicStyles.routeSummaryTitle]}>Route Summary</Text>
                    <View style={styles.routeSummaryGrid}>
                      <View style={styles.routeSummaryItem}>
                        <Text style={styles.routeSummaryValue}>{selectedEvents.length}</Text>
                        <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Events</Text>
                      </View>
                      <View style={styles.routeSummaryItem}>
                        <Text style={styles.routeSummaryValue}>{totalDistance.toFixed(1)}mi</Text>
                        <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Distance</Text>
                      </View>
                      <View style={styles.routeSummaryItem}>
                        <Text style={styles.routeSummaryValue}>
                          {Math.floor(totalTime / 60)}h {totalTime % 60}m
                        </Text>
                        <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Total Time</Text>
                      </View>
                    </View>
                  </View>

                  {/* Selected Events - Matching Figma */}
                  <Text style={[styles.selectedEventsTitle, dynamicStyles.selectedEventsTitle]}>Selected Events</Text>
                  <View style={styles.selectedEventsList}>
                    {selectedEvents.map((event, idx) => (
                      <View key={event.id} style={styles.selectedEventItem}>
                        <View style={styles.eventNumberBadge}>
                          <Text style={styles.eventNumberText}>{idx + 1}</Text>
                        </View>
                        <View style={styles.selectedEventCard}>
                          <EventCard event={event} compact={true} />
                        </View>
                        <TouchableOpacity
                          style={styles.removeEventButton}
                          onPress={() => handleRemoveEvent(event.id)}
                        >
                          <Ionicons name="close" size={12} color="#ffffff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>

                  {/* Actions - Matching Figma */}
                  <View style={styles.actionsContainer}>
                    <TouchableOpacity
                      style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
                      onPress={handleOptimizeRoute}
                      disabled={isOptimizing}
                    >
                      {isOptimizing ? (
                        <ActivityIndicator color="#ffffff" />
                      ) : (
                        <Text style={styles.optimizeButtonText}>Optimize Route</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.clearButton, dynamicStyles.clearButton]}
                      onPress={handleClearRoute}
                    >
                      <Text style={[styles.clearButtonText, dynamicStyles.clearButtonText]}>Clear Route</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </Animated.View>
        )}
      </View>
    );
  }

  // Native map view
  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Map & Routes</Text>
      </View>

      <MapView
        style={styles.map}
        initialRegion={region}
        region={userLocation ? {
          latitude: userLocation.coords.latitude,
          longitude: userLocation.coords.longitude,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        } : undefined}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={!!userLocation}
        showsMyLocationButton={false}
        loadingEnabled={true}
        onMapReady={() => {
          console.log('Map is ready');
        }}
        onError={(error: any) => {
          console.error('Map error:', error);
        }}
      >
        {/* Event Markers */}
        {events
          .filter((event) => event && event.lat && event.lng && !isNaN(event.lat) && !isNaN(event.lng))
          .map((event) => {
            const isSelected = selectedEvents.some((e) => e && e.id === event.id);
            const isStarred = event.starred || false;
            return (
              <Marker
                key={event.id}
                coordinate={{
                  latitude: event.lat,
                  longitude: event.lng,
                }}
                title={event.title}
                description={event.location}
                onPress={() => {
                  if (isSelected) {
                    handleRemoveEvent(event.id);
                  } else {
                    setSelectedEvents((prev) => [...prev, event]);
                  }
                }}
              >
                <View style={styles.starredMarkerContainer}>
                  {isStarred ? (
                    <View style={[styles.starredMarkerBorder, { borderColor: '#fbbf24' }]}>
                      <View style={[styles.starredMarkerInner, { backgroundColor: getMarkerColor(event.zone) }]}>
                        <Ionicons name="location" size={20} color="#ffffff" />
                      </View>
                    </View>
                  ) : (
                    <View style={[styles.markerCircle, { backgroundColor: getMarkerColor(event.zone) }, isSelected && styles.selectedMarker]}>
                      <Ionicons name="location" size={20} color="#ffffff" />
                    </View>
                  )}
                </View>
              </Marker>
            );
          })}

        {/* Route Line */}
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#3b82f6"
            strokeWidth={3}
            lineDashPattern={[5, 5]}
          />
        )}
      </MapView>

      {/* Floating Action Buttons - Matching Figma */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={styles.fab}
          onPress={handleFindNextEvent}
        >
          <Ionicons name="navigate" size={24} color="#ffffff" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.fab, styles.fabSecondary, dynamicStyles.fabSecondary]}>
          <Ionicons name="locate" size={24} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
      </View>

      {/* Bottom Sheet - Matching Figma */}
      {showBottomSheet && (
        <Animated.View style={[styles.bottomSheet, dynamicStyles.bottomSheet, bottomSheetAnimatedStyle]}>
          {/* Drag Handle - Matching Figma */}
          <View style={styles.dragHandleContainer}>
            <View style={[styles.dragHandle, dynamicStyles.dragHandle]} />
          </View>

          <ScrollView
            style={styles.bottomSheetContent}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bottomSheetScrollContent}
          >
            {selectedEvents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="git-merge" size={48} color="#9ca3af" />
                <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No events selected</Text>
                <Text style={[styles.emptyStateSubtitle, dynamicStyles.emptyStateSubtitle]}>
                  Tap events on map or add from list
                </Text>
              </View>
            ) : (
              <>
                {/* Route Summary - Matching Figma */}
                <View style={[styles.routeSummary, dynamicStyles.routeSummary]}>
                  <Text style={[styles.routeSummaryTitle, dynamicStyles.routeSummaryTitle]}>Route Summary</Text>
                  <View style={styles.routeSummaryGrid}>
                    <View style={styles.routeSummaryItem}>
                      <Text style={styles.routeSummaryValue}>{selectedEvents.length}</Text>
                      <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Events</Text>
                    </View>
                    <View style={styles.routeSummaryItem}>
                      <Text style={styles.routeSummaryValue}>{totalDistance.toFixed(1)}mi</Text>
                      <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Distance</Text>
                    </View>
                    <View style={styles.routeSummaryItem}>
                      <Text style={styles.routeSummaryValue}>
                        {Math.floor(totalTime / 60)}h {totalTime % 60}m
                      </Text>
                      <Text style={[styles.routeSummaryLabel, dynamicStyles.routeSummaryLabel]}>Total Time</Text>
                    </View>
                  </View>
                </View>

                {/* Selected Events - Matching Figma */}
                <Text style={[styles.selectedEventsTitle, dynamicStyles.selectedEventsTitle]}>Selected Events</Text>
                <View style={styles.selectedEventsList}>
                  {selectedEvents.map((event, idx) => (
                    <View key={event.id} style={styles.selectedEventItem}>
                      <View style={styles.eventNumberBadge}>
                        <Text style={styles.eventNumberText}>{idx + 1}</Text>
                      </View>
                      <View style={styles.selectedEventCard}>
                        <EventCard event={event} compact={true} />
                      </View>
                      <TouchableOpacity
                        style={styles.removeEventButton}
                        onPress={() => handleRemoveEvent(event.id)}
                      >
                        <Ionicons name="close" size={12} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                {/* Actions - Matching Figma */}
                <View style={styles.actionsContainer}>
                  <TouchableOpacity
                    style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
                    onPress={handleOptimizeRoute}
                    disabled={isOptimizing}
                  >
                    {isOptimizing ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text style={styles.optimizeButtonText}>Optimize Route</Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.clearButton, dynamicStyles.clearButton]}
                    onPress={handleClearRoute}
                  >
                    <Text style={[styles.clearButtonText, dynamicStyles.clearButtonText]}>Clear Route</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </Animated.View>
      )}
      </View>
    );
  }

function getDynamicStyles(isDark: boolean) {
  return {
    container: {
      backgroundColor: isDark ? '#0a0a0f' : '#f9fafb',
    },
    header: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderBottomColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    headerTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    map: {
      backgroundColor: isDark ? '#374151' : '#e5e7eb',
    },
    fabSecondary: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    bottomSheet: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderTopColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    dragHandle: {
      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
    },
    emptyStateTitle: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    emptyStateSubtitle: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
    routeSummary: {
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe',
      borderColor: isDark ? 'rgba(59, 130, 246, 0.5)' : '#bfdbfe',
    },
    routeSummaryTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    routeSummaryLabel: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    selectedEventsTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    clearButton: {
      borderColor: isDark ? '#4b5563' : '#d1d5db',
    },
    clearButtonText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  map: {
    flex: 1,
  },
  currentLocationMarker: {
    position: 'absolute',
    top: '45%',
    left: '48%',
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    borderWidth: 4,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  currentLocationPulse: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    opacity: 0.75,
  },
  eventMarker: {
    position: 'absolute',
    transform: [{ translateX: -20 }, { translateY: -40 }],
  },
  markerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  selectedMarker: {
    borderWidth: 4,
    borderColor: '#60a5fa',
  },
  markerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  starredMarker: {
    borderWidth: 3,
    borderColor: '#fbbf24',
  },
  starredMarkerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starredMarkerBorder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#fbbf24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 5,
  },
  starredMarkerInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 128,
    gap: 12,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabSecondary: {
    borderWidth: 1,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  dragHandleContainer: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  dragHandle: {
    width: 48,
    height: 6,
    borderRadius: 3,
  },
  bottomSheetContent: {
    flex: 1,
  },
  bottomSheetScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyState: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateSubtitle: {
    fontSize: 14,
  },
  routeSummary: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  routeSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  routeSummaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  routeSummaryItem: {
    alignItems: 'center',
  },
  routeSummaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 4,
  },
  routeSummaryLabel: {
    fontSize: 12,
  },
  selectedEventsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  selectedEventsList: {
    gap: 8,
    marginBottom: 16,
  },
  selectedEventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  eventNumberBadge: {
    position: 'absolute',
    left: -12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  eventNumberText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  selectedEventCard: {
    flex: 1,
    marginLeft: 12,
  },
  removeEventButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsContainer: {
    gap: 8,
  },
  optimizeButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  optimizeButtonDisabled: {
    opacity: 0.6,
  },
  optimizeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  clearButton: {
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
