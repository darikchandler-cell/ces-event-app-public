import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { format, formatDistanceToNow } from 'date-fns';
import { zoneColors, zoneNames } from '../constants/colors';
import { Event } from '../types';

interface EventCardProps {
  event: Event;
  onPress?: () => void;
  onSkip?: () => void;
  onAddToRoute?: () => void;
  showDistance?: boolean;
  distance?: number;
  isSelected?: boolean;
}

export default function EventCard({
  event,
  onPress,
  onSkip,
  onAddToRoute,
  showDistance = false,
  distance,
  isSelected = false,
}: EventCardProps) {
  const zoneColor = zoneColors[event.zone] || zoneColors['off-strip'];
  const zoneName = zoneNames[event.zone] || 'Off-Strip';

  const getTimeDisplay = () => {
    const now = new Date();
    const startTime = new Date(event.startTime);
    const diffHours = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffHours < 0) {
      return `Started ${formatDistanceToNow(startTime, { addSuffix: true })}`;
    } else if (diffHours < 24) {
      if (format(startTime, 'yyyy-MM-dd') === format(now, 'yyyy-MM-dd')) {
        return `Starts at ${format(startTime, 'h:mm a')}`;
      }
      return `In ${formatDistanceToNow(startTime, { addSuffix: false })}`;
    } else {
      return format(startTime, 'MMM d, h:mm a');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, isSelected && styles.selectedCard]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Color-coded left border */}
      <View style={[styles.colorBorder, { backgroundColor: zoneColor }]} />

      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {event.title}
          </Text>
          <View style={[styles.zoneBadge, { backgroundColor: zoneColor + '20' }]}>
            <View style={[styles.zoneDot, { backgroundColor: zoneColor }]} />
            <Text style={[styles.zoneText, { color: zoneColor }]}>{zoneName}</Text>
          </View>
        </View>

        {/* Location */}
        <Text style={styles.location} numberOfLines={1}>
          📍 {event.location}
        </Text>

        {/* Time and Distance */}
        <View style={styles.footer}>
          <Text style={styles.time}>{getTimeDisplay()}</Text>
          {showDistance && distance !== undefined && (
            <Text style={styles.distance}>
              {distance.toFixed(1)} miles • {Math.round(distance * 2)} min
            </Text>
          )}
        </View>

        {/* Actions */}
        {(onSkip || onAddToRoute) && (
          <View style={styles.actions}>
            {onSkip && (
              <TouchableOpacity
                style={[styles.actionButton, styles.skipButton]}
                onPress={onSkip}
              >
                <Text style={styles.skipButtonText}>Skip</Text>
              </TouchableOpacity>
            )}
            {onAddToRoute && (
              <TouchableOpacity
                style={[styles.actionButton, styles.addButton]}
                onPress={onAddToRoute}
              >
                <Text style={styles.addButtonText}>Add to Route</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: '#457B9D',
  },
  colorBorder: {
    width: 4,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginRight: 8,
  },
  zoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  zoneDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  zoneText: {
    fontSize: 12,
    fontWeight: '600',
  },
  location: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: {
    fontSize: 14,
    fontWeight: '600',
    color: '#457B9D',
  },
  distance: {
    fontSize: 12,
    color: '#6b7280',
  },
  actions: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  skipButton: {
    backgroundColor: '#fee2e2',
  },
  skipButtonText: {
    color: '#ef4444',
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: '#dbeafe',
  },
  addButtonText: {
    color: '#457B9D',
    fontWeight: '600',
  },
});

