import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, PanResponder, Platform, Linking, Pressable } from 'react-native';
import AnimatedReanimated, { useSharedValue, useAnimatedStyle, withTiming, interpolateColor } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, formatDistanceToNow, isToday, isTomorrow } from 'date-fns';
import { zoneColors, zoneNames } from '../constants/colors';
import { Event } from '../types';
import { useCountdown } from '../hooks/useCountdown';
import { apiService } from '../services/api';
import { usePressAnimation, ANIMATION_DURATION, EASING } from '../utils/animations';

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
  // Use convention color for Fontainebleau/Westgate even if zone is incorrectly set
  const getZoneColor = (zone: string, location?: string): string => {
    if (location) {
      const locationLower = location.toLowerCase().trim();
      // More robust matching
      if (locationLower.includes('fontainebleau') ||
          locationLower.includes('fontainbleau') || // common typo
          locationLower.includes('fountain blue') ||
          locationLower.includes('fountainblue') ||
          locationLower.includes('fountain-blue') ||
          locationLower.includes('westgate')) {
        return zoneColors['convention'];
      }
    }
    // Use type assertion to allow string indexing with fallback
    return (zoneColors as Record<string, string>)[zone] || zoneColors['off-strip'];
  };
  // Use location or address field (some events might have location in address)
  const locationString = event.location || event.address || '';
  const zoneColor = getZoneColor(event.zone, locationString);
  // Special handling for LVCC and nearby locations using coordinate-based proximity
  const getZoneDisplayName = (zone: string, location?: string, lat?: number, lng?: number): string => {
    // Check for Fontainebleau/Westgate even if zone is incorrectly set to 'off-strip'
    // This handles cases where database hasn't been updated yet
    if (location) {
      const locationLower = location.toLowerCase().trim();
      // More robust matching - check for fontainebleau anywhere in the string
      if (locationLower.includes('fontainebleau') ||
          locationLower.includes('fontainbleau') || // common typo
          locationLower.includes('fountain blue') ||
          locationLower.includes('fountainblue') ||
          locationLower.includes('fountain-blue') ||
          locationLower.includes('westgate')) {
        // These should be convention zone - check proximity to LVCC
        const LVCC_LAT = 36.1330;
        const LVCC_LNG = -115.1545;
        const LVCC_RADIUS_MILES = 1.5;
        
        if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
          const R = 3959;
          const dLat = ((LVCC_LAT - lat) * Math.PI) / 180;
          const dLng = ((LVCC_LNG - lng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat * Math.PI) / 180) *
              Math.cos((LVCC_LAT * Math.PI) / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const distance = R * c;
          
          if (distance <= LVCC_RADIUS_MILES) {
            return 'LVCC Area';
          }
        } else {
          // No coordinates, but we know it's Fontainebleau/Westgate
          return 'LVCC Area';
        }
      }
    }
    
    if (zone === 'convention') {
      // LVCC coordinates (approximately)
      const LVCC_LAT = 36.1330;
      const LVCC_LNG = -115.1545;
      const LVCC_RADIUS_MILES = 1.5; // Show "LVCC Area" if within 1.5 miles of LVCC
      
      if (location) {
        const locationLower = location.toLowerCase();
        // Specific LVCC location
        if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
          return 'LVCC';
        }
      }
      
      // Check proximity using coordinates if available
      if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
        const R = 3959; // Earth radius in miles
        const dLat = ((LVCC_LAT - lat) * Math.PI) / 180;
        const dLng = ((LVCC_LNG - lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat * Math.PI) / 180) *
            Math.cos((LVCC_LAT * Math.PI) / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        
        if (distance <= LVCC_RADIUS_MILES) {
          return 'LVCC Area';
        }
      }
      
      // Fallback: check location string for known nearby venues
      if (location) {
        const locationLower = location.toLowerCase();
        if (locationLower.includes('fountain blue') || 
            locationLower.includes('fountainblue') ||
            locationLower.includes('fontainebleau') ||
            locationLower.includes('westgate')) {
          return 'LVCC Area';
        }
      }
      
      // Fallback to generic convention center
      return 'Convention Center';
    }
    return zoneNames[zone] || 'Off-Strip';
  };
  // Reuse locationString declared above
  const zoneName = getZoneDisplayName(event.zone, locationString, event.lat, event.lng);
  const translateX = React.useRef(new Animated.Value(0)).current;
  const [swipeDirection, setSwipeDirection] = React.useState<'left' | 'right' | null>(null);
  
  // Parking information state
  const [parkingInfo, setParkingInfo] = React.useState<{
    name: string;
    distance: number;
    isMGM: boolean;
  } | null>(null);
  
  // Pulse animation for events starting in 30 minutes and ongoing events
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const pulseOpacity = React.useRef(new Animated.Value(0.8)).current;
  
  // Update every 10 seconds to recalculate as time passes (more frequent for better detection)
  const [currentTime, setCurrentTime] = React.useState(new Date());
  
  React.useEffect(() => {
    // Update immediately on mount
    setCurrentTime(new Date());
    
    // Then update every 10 seconds
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000); // Update every 10 seconds for more responsive detection
    
    return () => clearInterval(interval);
  }, []);
  
  // Detect event status: ongoing, starting soon, or normal
  const eventStatus = React.useMemo(() => {
    const now = currentTime.getTime();
    const startTime = event.startTime instanceof Date ? event.startTime : new Date(event.startTime);
    const endTime = event.endTime instanceof Date ? event.endTime : new Date(event.endTime);
    const startTimeMs = startTime.getTime();
    const endTimeMs = endTime.getTime();
    
    // Check if event is currently ongoing
    const isOngoing = startTimeMs <= now && now < endTimeMs;
    
    // Check if event is starting within the next 30 minutes (but not yet started)
    const diff = startTimeMs - now;
    const minutesUntil = diff / (60 * 1000);
    const isStartingSoon = diff > 0 && minutesUntil <= 30;
    
    return { isOngoing, isStartingSoon };
  }, [event.startTime, event.endTime, currentTime]);
  
  // Start pulse animation for ongoing events (yellow) or starting soon events (orange)
  React.useEffect(() => {
    const shouldPulse = eventStatus.isOngoing || eventStatus.isStartingSoon;
    
    if (shouldPulse) {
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
    } else {
      // Reset animation values when not pulsing
      pulseAnim.setValue(1);
      pulseOpacity.setValue(0.8);
    }
  }, [eventStatus, pulseAnim, pulseOpacity]);

  // Fetch closest parking when event coordinates or address are available
  React.useEffect(() => {
    // Use coordinates if available, otherwise use address
    const hasCoordinates = event.lat && event.lng && !isNaN(event.lat) && !isNaN(event.lng);
    const hasAddress = event.address || event.location;
    
    if (!hasCoordinates && !hasAddress) {
      console.log('[EventCard Mobile] Missing both coordinates and address:', { 
        lat: event.lat, 
        lng: event.lng, 
        address: event.address,
        location: event.location 
      });
      return;
    }

    const fetchParking = async () => {
      try {
        let data;
        if (hasCoordinates) {
          console.log('[EventCard Mobile] Fetching parking for coordinates:', { lat: event.lat, lng: event.lng });
          data = await apiService.getClosestParking(event.lat, event.lng);
        } else {
          const addressToUse = event.address || event.location;
          console.log('[EventCard Mobile] Fetching parking for address:', addressToUse);
          data = await apiService.getClosestParking(undefined, undefined, addressToUse);
        }
        
        console.log('[EventCard Mobile] Parking response:', data);
        if (data.parking) {
          setParkingInfo({
            name: data.parking.name,
            distance: data.parking.distance,
            isMGM: data.parking.isMGM,
          });
          console.log('[EventCard Mobile] Parking info set:', data.parking);
        } else {
          console.log('[EventCard Mobile] No parking found in response');
        }
      } catch (error) {
        console.error('[EventCard Mobile] Failed to fetch parking info:', error);
      }
    };

    fetchParking();
  }, [event.lat, event.lng, event.address, event.location]);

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
    } else if (diff < 24 * 60 * 60 * 1000) {
      const totalMinutes = Math.round(diff / (60 * 1000));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      
      if (hours === 0) {
        // Less than 1 hour: show minutes only
        return `In ${minutes}m`;
      } else {
        // 1 hour or more: show hours and minutes
        return minutes > 0 ? `In ${hours}h ${minutes}m` : `In ${hours}h`;
      }
    } else {
      return formatDistanceToNow(startTime, { addSuffix: false });
    }
  };

  const formatEventTime = (date: Date) => {
    if (isToday(date)) {
      return `Today at ${format(date, 'h:mm a')}`;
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
          // Ongoing events: yellow border with pulse (priority)
          // Only top, right, and bottom borders to avoid interfering with zone color on left
          eventStatus.isOngoing && {
            borderTopWidth: 2,
            borderRightWidth: 2,
            borderBottomWidth: 2,
            borderLeftWidth: 0,
            borderTopColor: '#fbbf24', // yellow-400
            borderRightColor: '#fbbf24',
            borderBottomColor: '#fbbf24',
            shadowColor: '#fbbf24',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: pulseOpacity,
            shadowRadius: 8,
            elevation: 8,
          },
          // Starting soon events: orange border with pulse (only if not ongoing)
          // Only top, right, and bottom borders to avoid interfering with zone color on left
          !eventStatus.isOngoing && eventStatus.isStartingSoon && {
            borderTopWidth: 2,
            borderRightWidth: 2,
            borderBottomWidth: 2,
            borderLeftWidth: 0,
            borderTopColor: '#f97316', // orange-500
            borderRightColor: '#f97316',
            borderBottomColor: '#f97316',
            shadowColor: '#f97316',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: pulseOpacity,
            shadowRadius: 8,
            elevation: 8,
          },
          {
            transform: [
              { translateX },
              { scale: (eventStatus.isOngoing || eventStatus.isStartingSoon) ? pulseAnim : 1 },
            ],
          },
        ]}
        {...(onSkip || onAddToRoute ? panResponder.panHandlers : {})}
      >
        {/* Color-coded left border */}
        <View style={[styles.colorBorder, { backgroundColor: zoneColor }]} />

        <View style={styles.content}>
          <PressableCardContent onPress={onPress} style={styles.cardContent}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={2}>
                  {event.title}
                </Text>
              </View>
              <View style={styles.headerRight}>
                {onStar && (
                  <AnimatedStarButton
                    starred={event.starred || false}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (Platform.OS !== 'web') {
                        Haptics.selectionAsync();
                      }
                      onStar();
                    }}
                    style={styles.starButton}
                  />
                )}
                <View style={styles.zoneBadgeContainer}>
                  <View style={[styles.zoneBadge, { backgroundColor: zoneColor + '20' }]}>
                    <View style={[styles.zoneDot, { backgroundColor: zoneColor }]} />
                    <Text style={[styles.zoneText, { color: zoneColor }]}>{zoneName}</Text>
                  </View>
                  {/* Parking Info - micro text below zone badge */}
                  {parkingInfo && (
                    <View style={styles.parkingRowCompact}>
                      <Ionicons name="car-outline" size={10} color="#9ca3af" />
                      <Text style={styles.parkingTextCompact}>
                        {parkingInfo.isMGM ? 'MGM' : 'Free'}: {parkingInfo.name} ({parkingInfo.distance}mi)
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Location - Matching Figma */}
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color="#6b7280" />
              <AnimatedLocationLink
                location={event.location}
                onPress={(e) => {
                  e.stopPropagation();
                  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                  Linking.openURL(url).catch((err) => {
                    console.error('Error opening Google Maps:', err);
                  });
                }}
              />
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

          {/* Actions */}
          {showActions && (onSkip || onAddToRoute) && (
            <View style={styles.actions}>
              {onSkip && (
                <AnimatedActionButton
                  style={[styles.actionButton, styles.skipButton]}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    }
                    onSkip();
                  }}
                >
                  <Text style={styles.skipButtonText}>Skip</Text>
                </AnimatedActionButton>
              )}
              {onAddToRoute && (
                <AnimatedActionButton
                  style={[styles.actionButton, styles.addButton]}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                    onAddToRoute();
                  }}
                >
                  <Text style={styles.addButtonText}>Add to Route</Text>
                </AnimatedActionButton>
              )}
            </View>
          )}
          </PressableCardContent>
        </View>
      </Animated.View>
    </View>
  );
}

// Animated button components
function PressableCardContent({ onPress, style, children }: { onPress?: () => void; style: any; children: React.ReactNode }) {
  const { animatedStyle, pressHandlers } = usePressAnimation(0.98, ANIMATION_DURATION.QUICK);
  
  return (
    <Pressable onPress={onPress} {...pressHandlers}>
      <AnimatedReanimated.View style={[style, animatedStyle]}>
        {children}
      </AnimatedReanimated.View>
    </Pressable>
  );
}

function AnimatedStarButton({ starred, onPress, style }: { starred: boolean; onPress: (e: any) => void; style: any }) {
  const { animatedStyle, pressHandlers } = usePressAnimation(0.85, ANIMATION_DURATION.QUICK);
  const starProgress = useSharedValue(starred ? 1 : 0);

  React.useEffect(() => {
    starProgress.value = withTiming(starred ? 1 : 0, {
      duration: ANIMATION_DURATION.NORMAL,
      easing: EASING.STANDARD,
    });
  }, [starred]);

  const iconAnimatedStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      starProgress.value,
      [0, 1],
      ['#9ca3af', '#fbbf24']
    );
    return { color };
  });

  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      {...pressHandlers}
    >
      <AnimatedReanimated.View style={[style, animatedStyle]}>
        <AnimatedReanimated.View style={iconAnimatedStyle as any}>
          <Ionicons
            name={starred ? "star" : "star-outline"}
            size={22}
            color={starred ? "#fbbf24" : "#9ca3af"}
          />
        </AnimatedReanimated.View>
      </AnimatedReanimated.View>
    </Pressable>
  );
}

function AnimatedLocationLink({ location, onPress }: { location: string; onPress: (e: any) => void }) {
  const { animatedStyle, pressHandlers } = usePressAnimation(0.95, ANIMATION_DURATION.QUICK);

  return (
    <Pressable onPress={onPress} {...pressHandlers}>
      <AnimatedReanimated.View style={animatedStyle}>
        <Text style={[styles.location, styles.locationLink]} numberOfLines={1}>
          {location}
        </Text>
      </AnimatedReanimated.View>
    </Pressable>
  );
}

function AnimatedActionButton({ style, onPress, children }: { style: any; onPress: () => void; children: React.ReactNode }) {
  const { animatedStyle, pressHandlers } = usePressAnimation(0.95, ANIMATION_DURATION.QUICK);

  return (
    <Pressable onPress={onPress} {...pressHandlers}>
      <AnimatedReanimated.View style={[style, animatedStyle]}>
        {children}
      </AnimatedReanimated.View>
    </Pressable>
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
  zoneBadgeContainer: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 2,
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
  parkingRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  parkingTextCompact: {
    fontSize: 10, // micro text
    color: '#9ca3af', // text-gray-400
    lineHeight: 12,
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
  parkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  parkingText: {
    fontSize: 12, // text-xs
    color: '#6b7280', // text-gray-600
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
    borderRadius: Platform.OS === 'ios' ? 4 : 6, // Smaller radius on iOS to prevent cut-off
    alignItems: 'center',
  },
  skipButton: {
    borderWidth: 1,
    borderColor: '#6b7280', // border-grey-500
    backgroundColor: 'transparent',
  },
  skipButtonText: {
    color: '#6b7280', // text-grey-500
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

