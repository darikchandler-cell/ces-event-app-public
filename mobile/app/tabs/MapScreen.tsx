import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Linking,
  Platform,
} from 'react-native';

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
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useEvents } from '../../hooks/useEvents';
import { apiService } from '../../services/api';
import { zoneColors } from '../../constants/colors';
import { Event } from '../../types';
import EventCard from '../../components/EventCard';

export default function MapScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { events } = useEvents({ autoSync: true });
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [optimizedRoute, setOptimizedRoute] = useState<any>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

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
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return;
    }

    const location = await Location.getCurrentPositionAsync({});
    setUserLocation(location);
  };

  const handleFindNextEvent = () => {
    navigation.navigate('NearestEvent' as never);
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

  const getMarkerColor = (zone: string) => {
    const validZone = zone as keyof typeof zoneColors;
    return zoneColors[validZone] || zoneColors['off-strip'];
  };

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
      <View style={styles.container}>
        <View style={[styles.map, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }]}>
          <Text style={{ fontSize: 18, color: '#6b7280', marginBottom: 8 }}>🗺️ Map View</Text>
          <Text style={{ fontSize: 14, color: '#9ca3af', textAlign: 'center', paddingHorizontal: 20 }}>
            Map functionality is available on iOS and Android.{'\n'}
            Use the Events tab to view and manage your events.
          </Text>
          {events.length > 0 && (
            <View style={{ marginTop: 20, width: '100%', paddingHorizontal: 20 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#111827' }}>
                Nearby Events ({events.length})
              </Text>
              <ScrollView style={{ maxHeight: 300 }}>
                {events.slice(0, 5).map((event) => (
                  <TouchableOpacity
                    key={event.id}
                    style={styles.webEventItem}
                    onPress={() => {
                      if (selectedEvents.some((e) => e.id === event.id)) {
                        handleRemoveEvent(event.id);
                      } else {
                        setSelectedEvents((prev) => [...prev, event]);
                      }
                    }}
                  >
                    <View style={[styles.webEventDot, { backgroundColor: getMarkerColor(event.zone) }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.webEventTitle}>{event.title}</Text>
                      <Text style={styles.webEventLocation}>{event.location}</Text>
                    </View>
                    {selectedEvents.some((e) => e.id === event.id) && (
                      <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        {/* Bottom Sheet - same as native */}
        <View style={styles.bottomSheet}>
          <View style={styles.bottomSheetHandle} />
          <Text style={styles.bottomSheetTitle}>
            {optimizedRoute ? 'Optimized Route' : 'Selected Events'}
          </Text>

          {optimizedRoute && (
            <View style={styles.routeSummary}>
              <View style={styles.summaryRow}>
                <Ionicons name="time-outline" size={16} color="#457B9D" />
                <Text style={styles.summaryText}>{optimizedRoute.totalTime} min</Text>
              </View>
              <View style={styles.summaryRow}>
                <Ionicons name="navigate-outline" size={16} color="#457B9D" />
                <Text style={styles.summaryText}>{optimizedRoute.totalDistance} miles</Text>
              </View>
              {optimizedRoute.efficiencySavings && (
                <View style={styles.summaryRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                  <Text style={styles.summaryText}>
                    Saves {optimizedRoute.efficiencySavings} min
                  </Text>
                </View>
              )}
            </View>
          )}

          {selectedEvents.length === 0 ? (
            <Text style={styles.emptyText}>Tap events to add to route</Text>
          ) : (
            <ScrollView style={styles.eventsList} showsVerticalScrollIndicator={false}>
              {selectedEvents.map((event, index) => (
                <View key={event.id} style={styles.eventItem}>
                  <View style={styles.eventNumber}>
                    <Text style={styles.eventNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.eventCardWrapper}>
                    <EventCard event={event} />
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => handleRemoveEvent(event.id)}
                  >
                    <Ionicons name="close-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {selectedEvents.length > 0 && !optimizedRoute && (
            <TouchableOpacity
              style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
              onPress={handleOptimizeRoute}
              disabled={isOptimizing}
            >
              {isOptimizing ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="navigate" size={20} color="#ffffff" />
                  <Text style={styles.optimizeButtonText}>Optimize Route</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {optimizedRoute && selectedEvents.length > 0 && selectedEvents[0]?.lat && selectedEvents[0]?.lng && (
            <TouchableOpacity
              style={styles.startNavigationButton}
              onPress={() => {
                const firstEvent = selectedEvents[0];
                if (firstEvent && firstEvent.lat && firstEvent.lng) {
                  const url = `https://www.google.com/maps/dir/?api=1&destination=${firstEvent.lat},${firstEvent.lng}`;
                  Linking.openURL(url).catch((error) => {
                    console.error('Error opening Maps:', error);
                  });
                }
              }}
            >
              <Ionicons name="navigate" size={20} color="#ffffff" />
              <Text style={styles.startNavigationButtonText}>Start Navigation</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  // Native map view
  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={region}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={true}
        showsMyLocationButton={false}
      >
        {/* Event Markers */}
        {events
          .filter((event) => event && event.lat && event.lng && !isNaN(event.lat) && !isNaN(event.lng))
          .map((event) => {
            const isSelected = selectedEvents.some((e) => e && e.id === event.id);
            return (
              <Marker
                key={event.id}
                coordinate={{
                  latitude: event.lat,
                  longitude: event.lng,
                }}
                pinColor={getMarkerColor(event.zone)}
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
                {isSelected && (
                  <View style={styles.selectedMarker}>
                    <View style={[styles.markerDot, { backgroundColor: getMarkerColor(event.zone) }]} />
                  </View>
                )}
              </Marker>
            );
          })}

        {/* Route Line */}
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#457B9D"
            strokeWidth={3}
          />
        )}
      </MapView>

      {/* Floating Action Buttons */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={styles.fab}
          onPress={handleFindNextEvent}
        >
          <Ionicons name="location" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Bottom Sheet */}
      <View style={styles.bottomSheet}>
        <View style={styles.bottomSheetHandle} />
        <Text style={styles.bottomSheetTitle}>
          {optimizedRoute ? 'Optimized Route' : 'Selected Events'}
        </Text>

        {optimizedRoute && (
          <View style={styles.routeSummary}>
            <View style={styles.summaryRow}>
              <Ionicons name="time-outline" size={16} color="#457B9D" />
              <Text style={styles.summaryText}>{optimizedRoute.totalTime} min</Text>
            </View>
            <View style={styles.summaryRow}>
              <Ionicons name="navigate-outline" size={16} color="#457B9D" />
              <Text style={styles.summaryText}>{optimizedRoute.totalDistance} miles</Text>
            </View>
            {optimizedRoute.efficiencySavings && (
              <View style={styles.summaryRow}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.summaryText}>
                  Saves {optimizedRoute.efficiencySavings} min
                </Text>
              </View>
            )}
          </View>
        )}

        {selectedEvents.length === 0 ? (
          <Text style={styles.emptyText}>Tap events on map to add to route</Text>
        ) : (
          <ScrollView style={styles.eventsList} showsVerticalScrollIndicator={false}>
            {selectedEvents.map((event, index) => (
              <View key={event.id} style={styles.eventItem}>
                <View style={styles.eventNumber}>
                  <Text style={styles.eventNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.eventCardWrapper}>
                  <EventCard event={event} />
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveEvent(event.id)}
                >
                  <Ionicons name="close-circle" size={24} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}

        {selectedEvents.length > 0 && !optimizedRoute && (
          <TouchableOpacity
            style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
            onPress={handleOptimizeRoute}
            disabled={isOptimizing}
          >
            {isOptimizing ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name="navigate" size={20} color="#ffffff" />
                <Text style={styles.optimizeButtonText}>Optimize Route</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {optimizedRoute && selectedEvents.length > 0 && selectedEvents[0]?.lat && selectedEvents[0]?.lng && (
          <TouchableOpacity
            style={styles.startNavigationButton}
            onPress={() => {
              // Open Maps app with route
              const firstEvent = selectedEvents[0];
              if (firstEvent && firstEvent.lat && firstEvent.lng) {
                const url = `https://www.google.com/maps/dir/?api=1&destination=${firstEvent.lat},${firstEvent.lng}`;
                Linking.openURL(url).catch((error) => {
                  console.error('Error opening Maps:', error);
                });
              }
            }}
          >
            <Ionicons name="navigate" size={20} color="#ffffff" />
            <Text style={styles.startNavigationButtonText}>Start Navigation</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  fabContainer: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    gap: 12,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#457B9D',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '60%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#d1d5db',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  bottomSheetTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
  },
  selectedCount: {
    fontSize: 16,
    color: '#457B9D',
    fontWeight: '600',
  },
  routeSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    marginBottom: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  summaryText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  eventsList: {
    maxHeight: 200,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#457B9D',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  eventNumberText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  eventCardWrapper: {
    flex: 1,
  },
  removeButton: {
    padding: 8,
  },
  optimizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#457B9D',
    padding: 14,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  optimizeButtonDisabled: {
    opacity: 0.6,
  },
  optimizeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  startNavigationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    padding: 14,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  startNavigationButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#457B9D',
  },
  markerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  webEventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  webEventDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  webEventTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  webEventLocation: {
    fontSize: 12,
    color: '#6b7280',
  },
});
