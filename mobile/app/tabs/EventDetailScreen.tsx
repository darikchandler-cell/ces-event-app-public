import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

// Conditionally import react-native-maps only on native platforms
let MapView: any;
let Marker: any;
let PROVIDER_GOOGLE: any;

if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
  PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
}
import { apiService } from '../../services/api';
import { zoneColors, zoneNames } from '../../constants/colors';
import { Event } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { MainTabParamList } from '../../types/navigation';

type NavigationProp = BottomTabNavigationProp<MainTabParamList>;

export default function EventDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { user } = useAuth();
  const event = (route.params as any)?.event as Event;
  
  const [isSkipped, setIsSkipped] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notificationTiming, setNotificationTiming] = useState(user?.notificationPreferenceMinutes || 30);

  useEffect(() => {
    checkSkippedStatus();
  }, [event]);

  const checkSkippedStatus = async () => {
    // Check if event is skipped (would need API endpoint)
    // For now, just set to false
    setIsSkipped(false);
  };

  const handleGetDirections = () => {
    if (!event.lat || !event.lng || isNaN(event.lat) || isNaN(event.lng)) {
      Alert.alert('Error', 'Event location is not available');
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`;
    Linking.openURL(url).catch((error) => {
      console.error('Error opening Maps:', error);
      Alert.alert('Error', 'Could not open Maps app');
    });
  };

  const handleAddToRoute = () => {
    navigation.navigate('Plan', { selectedEventId: event.id });
  };

  const handleSkipEvent = async () => {
    setIsLoading(true);
    try {
      await apiService.skipEvent(event.id);
      setIsSkipped(true);
      navigation.goBack();
    } catch (error) {
      console.error('Error skipping event:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetNotification = async (minutes: number) => {
    setNotificationTiming(minutes);
    // Schedule notification (would need to implement)
    console.log(`Notification set for ${minutes} minutes before event`);
  };

  if (!event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Event not found</Text>
      </View>
    );
  }

  const zoneColor = zoneColors[event.zone] || zoneColors['off-strip'];
  const zoneName = zoneNames[event.zone] || 'Off-Strip';

  const mapRegion = event.lat && event.lng
    ? {
        latitude: event.lat,
        longitude: event.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : null;

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Event Details</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Event Title */}
      <View style={styles.titleSection}>
        <Text style={styles.title}>{event.title}</Text>
        <View style={[styles.zoneBadge, { backgroundColor: zoneColor + '20' }]}>
          <View style={[styles.zoneDot, { backgroundColor: zoneColor }]} />
          <Text style={[styles.zoneText, { color: zoneColor }]}>{zoneName}</Text>
        </View>
      </View>

      {/* Date & Time */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="time-outline" size={20} color="#457B9D" />
          <Text style={styles.sectionTitle}>Date & Time</Text>
        </View>
        <Text style={styles.dateText}>
          {format(event.startTime, 'EEEE, MMMM d, yyyy')}
        </Text>
        <Text style={styles.timeText}>
          {format(event.startTime, 'h:mm a')} - {format(event.endTime, 'h:mm a')}
        </Text>
        <Text style={styles.timezoneText}>Local time</Text>
      </View>

      {/* Location */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="location-outline" size={20} color="#457B9D" />
          <Text style={styles.sectionTitle}>Location</Text>
        </View>
        <Text style={styles.locationName}>{event.location}</Text>
        {event.address && event.address !== event.location && (
          <Text style={styles.address}>{event.address}</Text>
        )}

        {/* Map Preview */}
        {mapRegion && (
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              provider={PROVIDER_GOOGLE}
              initialRegion={mapRegion}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker
                coordinate={{ latitude: event.lat, longitude: event.lng }}
                pinColor={zoneColor}
              />
            </MapView>
          </View>
        )}

        <TouchableOpacity style={styles.directionsButton} onPress={handleGetDirections}>
          <Ionicons name="navigate" size={20} color="#ffffff" />
          <Text style={styles.directionsButtonText}>Get Directions</Text>
        </TouchableOpacity>
      </View>

      {/* Description */}
      {event.description && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text-outline" size={20} color="#457B9D" />
            <Text style={styles.sectionTitle}>Description</Text>
          </View>
          <Text style={styles.description}>{event.description}</Text>
        </View>
      )}

      {/* Notification Settings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="notifications-outline" size={20} color="#457B9D" />
          <Text style={styles.sectionTitle}>Notification</Text>
        </View>
        <Text style={styles.notificationLabel}>Notify me before event starts</Text>
        <View style={styles.timingButtons}>
          {[15, 30, 45, 60].map((minutes) => (
            <TouchableOpacity
              key={minutes}
              style={[
                styles.timingButton,
                notificationTiming === minutes && styles.timingButtonActive,
              ]}
              onPress={() => handleSetNotification(minutes)}
            >
              <Text
                style={[
                  styles.timingButtonText,
                  notificationTiming === minutes && styles.timingButtonTextActive,
                ]}
              >
                {minutes} min
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.addButton]}
          onPress={handleAddToRoute}
        >
          <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
          <Text style={styles.actionButtonText}>Add to Route</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.skipButton]}
          onPress={handleSkipEvent}
          disabled={isLoading || isSkipped}
        >
          {isLoading ? (
            <ActivityIndicator color="#ef4444" />
          ) : (
            <>
              <Ionicons name="close-circle-outline" size={20} color="#ef4444" />
              <Text style={[styles.actionButtonText, styles.skipButtonText]}>
                Skip Event
              </Text>
            </>
          )}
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
  titleSection: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
  },
  zoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  zoneDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  zoneText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  dateText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  timezoneText: {
    fontSize: 12,
    color: '#6b7280',
  },
  locationName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  mapContainer: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  map: {
    flex: 1,
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#457B9D',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  directionsButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  notificationLabel: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 12,
  },
  timingButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  timingButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  timingButtonActive: {
    backgroundColor: '#457B9D',
    borderColor: '#457B9D',
  },
  timingButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  timingButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  actions: {
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  addButton: {
    backgroundColor: '#457B9D',
  },
  skipButton: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButtonText: {
    color: '#ef4444',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 32,
  },
});

