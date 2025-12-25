import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../../services/api';
import EventCard from '../../components/EventCard';
import { Event } from '../../types';

export default function NearestEventScreen() {
  const navigation = useNavigation();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyEvents, setNearbyEvents] = useState<Array<Event & { distance: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [radius, setRadius] = useState(5);

  useEffect(() => {
    getLocationAndEvents();
  }, [radius]);

  const getLocationAndEvents = async () => {
    setIsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setIsLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };
      setUserLocation(coords);

      const response = await apiService.getNearbyEvents(coords.lat, coords.lng, radius);
      
      // Validate response
      if (!response || !response.events || !Array.isArray(response.events)) {
        setNearbyEvents([]);
        return;
      }
      
      // Transform and add distance
      const eventsWithDistance = response.events
        .filter((e: any) => e && e.id && e.title) // Filter invalid events
        .map((e: any) => ({
          id: e.id,
          title: e.title || 'Untitled Event',
          location: e.location || 'Location TBD',
          address: e.address || e.location || 'Location TBD',
          startTime: e.startTime ? new Date(e.startTime) : new Date(),
          endTime: e.endTime ? new Date(e.endTime) : new Date(),
          zone: e.zone || 'off-strip',
          description: e.description || '',
          lat: e.lat && !isNaN(parseFloat(e.lat)) ? parseFloat(e.lat) : 0,
          lng: e.lng && !isNaN(parseFloat(e.lng)) ? parseFloat(e.lng) : 0,
          distance: e.distance && !isNaN(parseFloat(e.distance)) ? parseFloat(e.distance) : 0,
        }));

      setNearbyEvents(eventsWithDistance);
    } catch (error) {
      console.error('Error getting nearby events:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigate = (event: Event) => {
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

  const radiusOptions = [1, 3, 5, 10];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Events Near Me</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Radius Selector */}
      <View style={styles.radiusSelector}>
        <Text style={styles.radiusLabel}>Search Radius:</Text>
        <View style={styles.radiusButtons}>
          {radiusOptions.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.radiusButton, radius === r && styles.radiusButtonActive]}
              onPress={() => setRadius(r)}
            >
              <Text
                style={[
                  styles.radiusButtonText,
                  radius === r && styles.radiusButtonTextActive,
                ]}
              >
                {r} mi
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Current Location */}
      {userLocation && (
        <View style={styles.locationInfo}>
          <Ionicons name="location" size={16} color="#457B9D" />
          <Text style={styles.locationText}>
            Current location: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
          </Text>
        </View>
      )}

      {/* Events List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#457B9D" />
          <Text style={styles.loadingText}>Finding nearby events...</Text>
        </View>
      ) : (
        <FlatList
          data={nearbyEvents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.eventCard}>
              <EventCard
                event={item}
                showDistance={true}
                distance={item.distance}
                onPress={() => handleNavigate(item)}
              />
              <TouchableOpacity
                style={styles.navigateButton}
                onPress={() => handleNavigate(item)}
              >
                <Ionicons name="navigate" size={20} color="#ffffff" />
                <Text style={styles.navigateButtonText}>Navigate</Text>
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="location-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>No events nearby</Text>
              <Text style={styles.emptySubtext}>Try increasing search radius</Text>
            </View>
          }
        />
      )}
    </View>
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
  radiusSelector: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  radiusLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  radiusButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  radiusButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  radiusButtonActive: {
    backgroundColor: '#457B9D',
    borderColor: '#457B9D',
  },
  radiusButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  radiusButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#dbeafe',
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  locationText: {
    fontSize: 12,
    color: '#1e40af',
    marginLeft: 8,
  },
  eventCard: {
    marginHorizontal: 16,
    marginVertical: 8,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#457B9D',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  navigateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
  },
});

