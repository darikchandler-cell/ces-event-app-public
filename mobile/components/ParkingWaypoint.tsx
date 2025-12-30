import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Linking } from 'react-native';

interface ParkingLocation {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  isFree: boolean;
  rating?: number;
  userRatingsTotal?: number;
  vicinity?: string;
}

interface ParkingWaypointProps {
  parking: ParkingLocation;
  onPress?: () => void;
}

export default function ParkingWaypoint({ parking, onPress }: ParkingWaypointProps) {
  const handleNavigate = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${parking.coordinates.lat},${parking.coordinates.lng}`;
    Linking.openURL(url);
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress || handleNavigate}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons
          name={parking.isFree ? 'car-outline' : 'car-sport-outline'}
          size={24}
          color={parking.isFree ? '#10b981' : '#457B9D'}
        />
      </View>
      <View style={styles.content}>
        <Text style={styles.name}>{parking.name}</Text>
        {parking.vicinity && (
          <Text style={styles.vicinity} numberOfLines={1}>
            {parking.vicinity}
          </Text>
        )}
        {parking.rating && (
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color="#fbbf24" />
            <Text style={styles.ratingText}>
              {parking.rating.toFixed(1)}
              {parking.userRatingsTotal && ` (${parking.userRatingsTotal})`}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.badge}>
        {parking.isFree ? (
          <Text style={styles.freeBadge}>Free</Text>
        ) : (
          <Text style={styles.paidBadge}>Paid</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  vicinity: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    color: '#6b7280',
  },
  badge: {
    marginRight: 8,
  },
  freeBadge: {
    backgroundColor: '#d1fae5',
    color: '#065f46',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  paidBadge: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
});


