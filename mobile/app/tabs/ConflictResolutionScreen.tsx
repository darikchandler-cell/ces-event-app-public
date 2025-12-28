import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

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
import EventCard from '../../components/EventCard';
import { Event } from '../../types';
import { zoneColors } from '../../constants/colors';

interface Conflict {
  event1: Event;
  event2: Event;
  overlapMinutes: number;
  travelTime: number;
  distance: number;
}

export default function ConflictResolutionScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const conflicts = (route.params as any)?.conflicts as Conflict[];
  const onResolve = (route.params as any)?.onResolve as (eventId: string) => void;

  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);

  if (!conflicts || conflicts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No conflicts to resolve</Text>
      </View>
    );
  }

  const conflict = conflicts[0]; // Handle first conflict
  const { event1, event2, overlapMinutes, travelTime, distance } = conflict;

  const handleKeepEvent = (eventId: string) => {
    setSelectedEvent(eventId);
    if (onResolve) {
      onResolve(eventId);
    }
    navigation.goBack();
  };

  const handleSkipBoth = () => {
    // Skip both events
    navigation.goBack();
  };

  const mapRegion = (event1.lat && event1.lng && event2.lat && event2.lng &&
                     !isNaN(event1.lat) && !isNaN(event1.lng) && !isNaN(event2.lat) && !isNaN(event2.lng))
    ? {
        latitude: (event1.lat + event2.lat) / 2,
        longitude: (event1.lng + event2.lng) / 2,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }
    : {
        latitude: 36.1147, // Las Vegas Strip center fallback
        longitude: -115.1728,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resolve Conflicts</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Conflict Info */}
      <View style={styles.conflictInfo}>
        <View style={styles.warningBanner}>
          <Ionicons name="warning" size={24} color="#f59e0b" />
          <View style={styles.warningContent}>
            <Text style={styles.warningTitle}>Events Conflict</Text>
            <Text style={styles.warningText}>
              These events overlap by {overlapMinutes} minutes
            </Text>
            <Text style={styles.warningText}>
              Travel time: {Math.round(travelTime)} minutes ({distance.toFixed(1)} miles)
            </Text>
          </View>
        </View>
      </View>

        {/* Map Preview */}
      {event1.lat && event1.lng && event2.lat && event2.lng &&
       !isNaN(event1.lat) && !isNaN(event1.lng) && !isNaN(event2.lat) && !isNaN(event2.lng) && (
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={mapRegion}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            <Marker
              coordinate={{ latitude: event1.lat, longitude: event1.lng }}
              pinColor={zoneColors[event1.zone]}
              title={event1.title}
            />
            <Marker
              coordinate={{ latitude: event2.lat, longitude: event2.lng }}
              pinColor={zoneColors[event2.zone]}
              title={event2.title}
            />
            <Polyline
              coordinates={[
                { latitude: event1.lat, longitude: event1.lng },
                { latitude: event2.lat, longitude: event2.lng },
              ]}
              strokeColor="#f59e0b"
              strokeWidth={2}
            />
          </MapView>
        </View>
      )}

      {/* Event Cards */}
      <View style={styles.eventsContainer}>
        <Text style={styles.chooseText}>Choose which event to keep:</Text>

        {/* Event 1 */}
        <TouchableOpacity
          style={[
            styles.eventCardWrapper,
            selectedEvent === event1.id && styles.eventCardSelected,
          ]}
          onPress={() => handleKeepEvent(event1.id)}
        >
          <View style={styles.eventCardHeader}>
            <Text style={styles.eventNumber}>Event 1</Text>
            {selectedEvent === event1.id && (
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            )}
          </View>
          <EventCard event={event1} />
          <View style={styles.eventDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={16} color="#6b7280" />
              <Text style={styles.detailText}>
                {format(event1.startTime, 'h:mm a')} - {format(event1.endTime, 'h:mm a')}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color="#6b7280" />
              <Text style={styles.detailText}>{event1.location}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Event 2 */}
        <TouchableOpacity
          style={[
            styles.eventCardWrapper,
            selectedEvent === event2.id && styles.eventCardSelected,
          ]}
          onPress={() => handleKeepEvent(event2.id)}
        >
          <View style={styles.eventCardHeader}>
            <Text style={styles.eventNumber}>Event 2</Text>
            {selectedEvent === event2.id && (
              <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            )}
          </View>
          <EventCard event={event2} />
          <View style={styles.eventDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="time-outline" size={16} color="#6b7280" />
              <Text style={styles.detailText}>
                {format(event2.startTime, 'h:mm a')} - {format(event2.endTime, 'h:mm a')}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color="#6b7280" />
              <Text style={styles.detailText}>{event2.location}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.skipBothButton}
          onPress={handleSkipBoth}
        >
          <Text style={styles.skipBothText}>Skip Both Events</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  placeholder: {
    width: 24,
  },
  conflictInfo: {
    padding: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 16,
  },
  warningContent: {
    flex: 1,
    marginLeft: 12,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 14,
    color: '#78350f',
    marginBottom: 2,
  },
  mapContainer: {
    height: 250,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  map: {
    flex: 1,
  },
  eventsContainer: {
    padding: 16,
  },
  chooseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 16,
  },
  eventCardWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  eventCardSelected: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  eventCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  eventDetails: {
    marginTop: 8,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6b7280',
  },
  actions: {
    padding: 16,
  },
  skipBothButton: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
  },
  skipBothText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 32,
  },
});

