import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useEvents } from '../../hooks/useEvents';
import { zoneColors } from '../../constants/colors';
import { Event } from '../../types';

export default function MapScreen() {
  const navigation = useNavigation();
  const { events } = useEvents({ autoSync: true });
  const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [routeCoordinates, setRouteCoordinates] = useState<Array<{ latitude: number; longitude: number }>>([]);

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

  const getMarkerColor = (zone: string) => {
    return zoneColors[zone] || zoneColors['off-strip'];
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
        {events.map((event) => {
          if (!event.lat || !event.lng) return null;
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
            />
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

      {/* Bottom Sheet Placeholder */}
      <View style={styles.bottomSheet}>
        <View style={styles.bottomSheetHandle} />
        <Text style={styles.bottomSheetTitle}>Selected Events</Text>
        {selectedEvents.length === 0 ? (
          <Text style={styles.emptyText}>No events selected</Text>
        ) : (
          <Text style={styles.selectedCount}>{selectedEvents.length} events</Text>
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
    maxHeight: '50%',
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
});
