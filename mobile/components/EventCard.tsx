import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, PanResponder, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, formatDistanceToNow, isToday, isTomorrow } from 'date-fns';
import { zoneColors, zoneNames } from '../constants/colors';
import { Event } from '../types';
import { useCountdown } from '../hooks/useCountdown';

interface EventCardProps {
  event: Event;
  onPress?: () => void;
  onSkip?: () => void;
  onAddToRoute?: () => void;
  onStar?: () => void;
  showDistance?: boolean;
  distance?: number;
  isSelected?: boolean;
  compact?: boolean;
  showActions?: boolean;
}

export default function EventCard({
  event,
  onPress,
  onSkip,
  onAddToRoute,
  onStar,
  showDistance = false,
  distance,
  isSelected = false,
  compact = false,
  showActions = false,
}: EventCardProps) {
  const zoneColor = zoneColors[event.zone] || zoneColors['off-strip'];
  // Special handling for LVCC - show "LVCC" instead of "Convention Center"
  const getZoneDisplayName = (zone: string, location?: string): string => {
    if (zone === 'convention' && location) {
      const locationLower = location.toLowerCase();
      if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
        return 'LVCC';
      }
    }
    return zoneNames[zone] || 'Off-Strip';
  };
  const zoneName = getZoneDisplayName(event.zone, event.location);
  const translateX = React.useRef(new Animated.Value(0)).current;
  const [swipeDirection, setSwipeDirection] = React.useState<'left' | 'right' | null>(null);
  
  // Pulse animation for events starting in 30 minutes
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const pulseOpacity = React.useRef(new Animated.Value(0.8)).current;
  
  // Check if event is starting within the next 30 minutes
  // Update every minute to recalculate as time passes
  const [currentTime, setCurrentTime] = React.useState(new Date());
  
  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);
  
  const isStartingSoon = React.useMemo(() => {
    const startTime = event.startTime instanceof Date ? event.startTime : new Date(event.startTime);
    const diff = startTime.getTime() - currentTime.getTime();
    const minutesUntil = diff / (60 * 1000);
    // Pulse if event starts within the next 30 minutes and hasn't started yet
    return minutesUntil > 0 && minutesUntil <= 30;
  }, [event.startTime, currentTime]);
  
  // Start pulse animation if event is starting soon
  React.useEffect(() => {
    if (isStartingSoon) {
      const pulse = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.03,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(pulseOpacity, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseOpacity, {
              toValue: 0.8,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
      pulse.start();
      return () => {
        pulse.stop();
        pulseAnim.setValue(1);
        pulseOpacity.setValue(0.8);
      };
    }
  }, [isStartingSoon, pulseAnim, pulseOpacity]);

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
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          Animated.spring(translateX, {
            toValue: 300,
            useNativeDriver: Platform.OS !== 'web',
          }).start(() => {
            onAddToRoute();
            translateX.setValue(0);
            setSwipeDirection(null);
          });
        } else if (gestureState.dx < -100 && onSkip) {
          // Swipe left - Skip
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          }
          Animated.spring(translateX, {
            toValue: -300,
            useNativeDriver: Platform.OS !== 'web',
          }).start(() => {
            onSkip();
            translateX.setValue(0);
            setSwipeDirection(null);
          });
        } else {
          // Snap back
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
          setSwipeDirection(null);
        }
      },
    })
  ).current;

  // Use countdown for events starting within 1 hour
  const startTime = new Date(event.startTime);
  const now = new Date();
  const diff = startTime.getTime() - now.getTime();
  const shouldShowCountdown = diff > 0 && diff <= 60 * 60 * 1000; // Within 1 hour

  const countdown = useCountdown({
    targetDate: startTime,
    updateInterval: shouldShowCountdown ? 1000 : undefined, // Only update every second if within 1 hour
  });

  const getTimeDisplay = () => {
    if (shouldShowCountdown && !countdown.isPast) {
      return `Starts in ${countdown.formatted}`;
    }
    
    const now = new Date();
    const startTime = new Date(event.startTime);
    const diff = startTime.getTime() - now.getTime();

    if (diff < 0) {
      return 'Started';
    } else if (diff < 60 * 60 * 1000) {
      return `In ${Math.round(diff / (60 * 1000))} min`;
    } else if (diff < 24 * 60 * 60 * 1000) {
      return `In ${Math.round(diff / (60 * 60 * 1000))}h`;
    } else {
      return formatDistanceToNow(startTime, { addSuffix: false });
    }
  };

  const formatEventTime = (date: Date) => {
    if (isToday(date)) {
      return `Starts at ${format(date, 'h:mm a')}`;
    } else if (isTomorrow(date)) {
      return `Tomorrow at ${format(date, 'h:mm a')}`;
    } else {
      return format(date, 'MMM d • h:mm a');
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
          isStartingSoon && {
            borderWidth: 2,
            borderColor: '#f97316', // orange-500
            shadowColor: '#f97316',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: isStartingSoon ? pulseOpacity : 0.3,
            shadowRadius: 8,
            elevation: 8,
          },
          {
            transform: [
              { translateX },
              { scale: isStartingSoon ? pulseAnim : 1 },
            ],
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
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={2}>
                  {event.title}
                </Text>
              </View>
              <View style={styles.headerRight}>
                {onStar && (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync();
                      }
                      onStar();
                    }}
                    style={styles.starButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={event.starred ? "star" : "star-outline"}
                      size={22}
                      color={event.starred ? "#fbbf24" : "#9ca3af"}
                    />
                  </TouchableOpacity>
                )}
                <View style={[styles.zoneBadge, { backgroundColor: zoneColor + '20' }]}>
                  <View style={[styles.zoneDot, { backgroundColor: zoneColor }]} />
                  <Text style={[styles.zoneText, { color: zoneColor }]}>{zoneName}</Text>
                </View>
              </View>
            </View>

            {/* Location - Matching Figma */}
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color="#6b7280" />
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                  Linking.openURL(url).catch((err) => {
                    console.error('Error opening Google Maps:', err);
                  });
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.location, styles.locationLink]} numberOfLines={1}>
                  {event.location}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Time and Distance - Matching Figma */}
            <View style={styles.footer}>
              <View style={styles.timeRow}>
                <Ionicons name="time-outline" size={16} color="#3b82f6" />
                <Text style={styles.time}>{getTimeDisplay()}</Text>
              </View>
              <Text style={styles.timeDetail}>
                {formatEventTime(event.startTime)}
              </Text>
            </View>

            {showDistance && distance !== undefined && (
              <View style={styles.distanceRow}>
                <Ionicons name="navigate-outline" size={16} color="#6b7280" />
                <Text style={styles.distance}>
                  {distance.toFixed(1)} miles • {Math.round(distance * 3)} min drive
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Actions */}
          {showActions && (onSkip || onAddToRoute) && (
            <View style={styles.actions}>
              {onSkip && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.skipButton]}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    }
                    onSkip();
                  }}
                >
                  <Text style={styles.skipButtonText}>Skip</Text>
                </TouchableOpacity>
              )}
              {onAddToRoute && (
                <TouchableOpacity
                  style={[styles.actionButton, styles.addButton]}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                    onAddToRoute();
                  }}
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
    borderRadius: 8, // rounded-lg in Figma
    borderWidth: 1,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardContent: {
    flex: 1,
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: '#3b82f6', // blue-500 in Figma
  },
  colorBorder: {
    width: 4, // w-1 in Figma = 4px in React Native
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  content: {
    flex: 1,
    padding: 16, // p-4 in Figma
    paddingLeft: 12, // Account for color border
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleRow: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 18, // text-lg in Figma
    fontWeight: '600', // font-semibold in Figma
    color: '#111827', // text-gray-900 in Figma
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starButton: {
    padding: 4,
  },
  zoneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  zoneDot: {
    width: 8, // w-2 in Figma = 8px
    height: 8,
    borderRadius: 4,
    marginRight: 6, // gap-1.5 in Figma
  },
  zoneText: {
    fontSize: 12,
    fontWeight: '600',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  location: {
    fontSize: 14, // text-sm in Figma
    color: '#6b7280', // text-gray-600 in Figma
    flex: 1,
  },
  locationLink: {
    color: '#2563eb', // blue-600 for link
    textDecorationLine: 'underline',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  time: {
    fontSize: 14, // text-sm in Figma
    fontWeight: '600', // font-semibold in Figma
    color: '#3b82f6', // text-blue-600 in Figma
  },
  timeDetail: {
    fontSize: 14, // text-sm in Figma
    color: '#6b7280', // text-gray-500 in Figma
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  distance: {
    fontSize: 14, // text-sm in Figma
    color: '#6b7280', // text-gray-600 in Figma
  },
  actions: {
    flexDirection: 'row',
    marginTop: 12, // mt-3 in Figma
    gap: 8, // gap-2 in Figma
  },
  actionButton: {
    flex: 1,
    paddingVertical: 6, // py-1.5 in Figma
    paddingHorizontal: 12, // px-3 in Figma
    borderRadius: 6, // rounded-md in Figma
    alignItems: 'center',
  },
  skipButton: {
    borderWidth: 1,
    borderColor: '#ef4444', // border-red-500 in Figma
    backgroundColor: 'transparent',
  },
  skipButtonText: {
    color: '#ef4444', // text-red-500 in Figma
    fontSize: 14, // text-sm in Figma
    fontWeight: '600', // font-medium in Figma
  },
  addButton: {
    backgroundColor: '#3b82f6', // bg-blue-500 in Figma
  },
  addButtonText: {
    color: '#ffffff', // text-white in Figma
    fontSize: 14, // text-sm in Figma
    fontWeight: '600', // font-medium in Figma
  },
});

