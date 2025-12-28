import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, PanResponder } from 'react-native';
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
  const translateX = React.useRef(new Animated.Value(0)).current;
  const [swipeDirection, setSwipeDirection] = React.useState<'left' | 'right' | null>(null);

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
        if (gestureState.dx > 50) {
          setSwipeDirection('right');
        } else if (gestureState.dx < -50) {
          setSwipeDirection('left');
        } else {
          setSwipeDirection(null);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 100 && onAddToRoute) {
          // Swipe right - Add to route
          Animated.spring(translateX, {
            toValue: 300,
            useNativeDriver: true,
          }).start(() => {
            onAddToRoute();
            translateX.setValue(0);
            setSwipeDirection(null);
          });
        } else if (gestureState.dx < -100 && onSkip) {
          // Swipe left - Skip
          Animated.spring(translateX, {
            toValue: -300,
            useNativeDriver: true,
          }).start(() => {
            onSkip();
            translateX.setValue(0);
            setSwipeDirection(null);
          });
        } else {
          // Snap back
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
          setSwipeDirection(null);
        }
      },
    })
  ).current;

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

  const swipeActionOpacity = translateX.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: [1, 0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.cardContainer}>
      {/* Swipe Actions Background */}
      <View style={styles.swipeActions}>
        {onAddToRoute && (
          <View style={[styles.swipeAction, styles.addAction]}>
            <Text style={styles.swipeActionText}>Add to Route</Text>
          </View>
        )}
        {onSkip && (
          <View style={[styles.swipeAction, styles.skipAction]}>
            <Text style={styles.swipeActionText}>Skip</Text>
          </View>
        )}
      </View>

      {/* Card */}
      <Animated.View
        style={[
          styles.card,
          isSelected && styles.selectedCard,
          {
            transform: [{ translateX }],
          },
        ]}
        {...(onSkip || onAddToRoute ? panResponder.panHandlers : {})}
      >
        {/* Color-coded left border */}
        <View style={[styles.colorBorder, { backgroundColor: zoneColor }]} />

        <View style={styles.content}>
          <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            style={styles.cardContent}
          >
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
          </TouchableOpacity>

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
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: 16,
    marginVertical: 8,
    overflow: 'hidden',
  },
  swipeActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  swipeAction: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addAction: {
    backgroundColor: '#dbeafe',
  },
  skipAction: {
    backgroundColor: '#fee2e2',
  },
  swipeActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: '#457B9D',
  },
  colorBorder: {
    width: 1, // Updated to match Figma (1px instead of 4px)
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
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
    width: 8, // 2px in Figma = 8px in React Native (matches w-2 h-2)
    height: 8,
    borderRadius: 4,
    marginRight: 6, // gap-1.5 in Figma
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
    color: '#3b82f6', // Updated to match Figma primary blue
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
    color: '#3b82f6', // Updated to match Figma primary blue
    fontWeight: '600',
  },
});

