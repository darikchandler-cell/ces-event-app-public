import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
  Platform,
  FlatList,
  Animated,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { locationService } from '../../services/location';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../../services/api';
import EventCard from '../../components/EventCard';
import { Event } from '../../types';
import { zoneColors, zoneNames } from '../../constants/colors';
import { formatDistanceToNow } from 'date-fns';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import EventPreviewPopup from '../../components/EventPreviewPopup';

// Component for pulsing event card in nearest events list
function PulsingEventCard({ 
  event, 
  index, 
  isDark, 
  dynamicStyles, 
  onNavigate, 
  onDetails,
  onPreview
}: { 
  event: Event & { distance: number; walkTime: number; driveTime: number };
  index: number;
  isDark: boolean;
  dynamicStyles: any;
  onNavigate: (event: Event) => void;
  onDetails: (event: Event) => void;
  onPreview: (event: Event) => void;
}) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.8)).current;
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Update current time every 10 seconds (more frequent for better detection)
  useEffect(() => {
    // Update immediately on mount
    setCurrentTime(new Date());
    
    // Then update every 10 seconds
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000); // Update every 10 seconds for more responsive detection
    
    return () => clearInterval(interval);
  }, []);
  
  // Detect event status: ongoing, starting soon, or normal
  const eventStatus = useMemo(() => {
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
  useEffect(() => {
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

  return (
    <Animated.View
      style={[
        styles.eventCard,
        dynamicStyles.eventCard,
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
            { scale: (eventStatus.isOngoing || eventStatus.isStartingSoon) ? pulseAnim : 1 },
          ],
        },
      ]}
    >
      {/* Rank Badge - Matching Figma */}
      <View style={styles.rankBadge}>
        <Text style={styles.rankBadgeText}>{index + 1}</Text>
      </View>

      {/* Zone Color Bar - Matching Figma */}
      <View
        style={[
          styles.zoneBar,
          { backgroundColor: zoneColors[event.zone] || zoneColors['off-strip'] },
        ]}
      />

      <View style={styles.eventCardContent}>
        {/* Title & Zone - Matching Figma */}
        <View style={styles.eventHeader}>
          <View style={styles.zoneRow}>
            <View
              style={[
                styles.zoneDot,
                { backgroundColor: (() => {
                  // Use convention color for Fontainebleau/Westgate even if zone is incorrectly set
                  const locationString = event.location || event.address || '';
                  if (locationString) {
                    const locationLower = locationString.toLowerCase();
                    if (locationLower.includes('fontainebleau') || 
                        locationLower.includes('fountain blue') ||
                        locationLower.includes('fountainblue') ||
                        locationLower.includes('westgate')) {
                      return zoneColors['convention'];
                    }
                  }
                  return zoneColors[event.zone] || zoneColors['off-strip'];
                })() },
              ]}
            />
            <Text style={[styles.zoneText, dynamicStyles.zoneText]}>
              {(() => {
                // Check for Fontainebleau/Westgate even if zone is incorrectly set to 'off-strip'
                const locationString = event.location || event.address || '';
                if (locationString) {
                  const locationLower = locationString.toLowerCase();
                  if (locationLower.includes('fontainebleau') || 
                      locationLower.includes('fountain blue') ||
                      locationLower.includes('fountainblue') ||
                      locationLower.includes('westgate')) {
                    // These should be convention zone - check proximity to LVCC
                    const LVCC_LAT = 36.1330;
                    const LVCC_LNG = -115.1545;
                    const LVCC_RADIUS_MILES = 1.5;
                    
                    if (event.lat !== undefined && event.lng !== undefined && !isNaN(event.lat) && !isNaN(event.lng)) {
                      const R = 3959;
                      const dLat = ((LVCC_LAT - event.lat) * Math.PI) / 180;
                      const dLng = ((LVCC_LNG - event.lng) * Math.PI) / 180;
                      const a =
                        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                        Math.cos((event.lat * Math.PI) / 180) *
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
                
                if (event.zone === 'convention') {
                  // LVCC coordinates (approximately)
                  const LVCC_LAT = 36.1330;
                  const LVCC_LNG = -115.1545;
                  const LVCC_RADIUS_MILES = 1.5; // Show "LVCC Area" if within 1.5 miles of LVCC
                  
                  if (event.location) {
                    const locationLower = event.location.toLowerCase();
                    // Specific LVCC location
                    if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
                      return 'LVCC';
                    }
                  }
                  
                  // Check proximity using coordinates if available
                  if (event.lat !== undefined && event.lng !== undefined && !isNaN(event.lat) && !isNaN(event.lng)) {
                    const R = 3959; // Earth radius in miles
                    const dLat = ((LVCC_LAT - event.lat) * Math.PI) / 180;
                    const dLng = ((LVCC_LNG - event.lng) * Math.PI) / 180;
                    const a =
                      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                      Math.cos((event.lat * Math.PI) / 180) *
                        Math.cos((LVCC_LAT * Math.PI) / 180) *
                        Math.sin(dLng / 2) * Math.sin(dLng / 2);
                    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                    const distance = R * c;
                    
                    if (distance <= LVCC_RADIUS_MILES) {
                      return 'LVCC Area';
                    }
                  }
                  
                  // Fallback: check location string for known nearby venues
                  if (event.location) {
                    const locationLower = event.location.toLowerCase();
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
                return zoneNames[event.zone] || 'Off-Strip';
              })()}
            </Text>
          </View>
          <Text style={[styles.eventTitle, dynamicStyles.eventTitle]} numberOfLines={2}>
            {event.title}
          </Text>
        </View>

        {/* Location & Time - Matching Figma */}
        <View style={styles.eventInfo}>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={16} color={isDark ? '#9ca3af' : '#4b5563'} />
            <TouchableOpacity
              onPress={() => {
                const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                Linking.openURL(url).catch((err) => {
                  console.error('Error opening Google Maps:', err);
                });
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.infoText, dynamicStyles.infoText, styles.locationLink]} numberOfLines={1}>
                {event.location}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={16} color="#2563eb" />
            <Text style={styles.infoTextHighlight}>
              Starts {formatDistanceToNow(new Date(event.startTime), { addSuffix: true })}
            </Text>
          </View>
        </View>

        {/* Distance Info - Matching Figma */}
        <View style={[styles.distanceInfo, dynamicStyles.distanceInfo]}>
          <View style={styles.distanceItem}>
            <Text style={[styles.distanceLabel, dynamicStyles.distanceLabel]}>Distance</Text>
            <Text style={[styles.distanceValue, dynamicStyles.distanceValue]}>
              {event.distance.toFixed(1)} miles
            </Text>
          </View>
          <View style={styles.distanceItem}>
            <Text style={[styles.distanceLabel, dynamicStyles.distanceLabel]}>Drive Time</Text>
            <Text style={[styles.distanceValue, dynamicStyles.distanceValue]}>
              {event.driveTime} min
            </Text>
          </View>
        </View>

        {/* Actions - Matching Figma */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.navigateButton}
            onPress={() => onNavigate(event)}
          >
            <Ionicons name="navigate" size={16} color="#ffffff" />
            <Text style={styles.navigateButtonText}>Navigate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.detailsButton, dynamicStyles.detailsButton]}
            onPress={() => onPreview(event)}
          >
            <Text style={[styles.detailsButtonText, dynamicStyles.detailsButtonText]}>Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

export default function NearestEventScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyEvents, setNearbyEvents] = useState<Array<Event & { distance: number; walkTime: number; driveTime: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [proximityRadius, setProximityRadius] = useState(5);
  const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    let cancelled = false;
    getLocationAndEvents().catch((error) => {
      if (!cancelled) {
        console.error('Error in getLocationAndEvents:', error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [proximityRadius]);

  const getLocationAndEvents = async () => {
    setIsLoading(true);
    try {
      const status = await locationService.requestPermissionOnce();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'Please enable location permissions in your device settings to find nearby events.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() }
          ]
        );
        setIsLoading(false);
        return;
      }

      const location = await locationService.getCurrentLocation();
      if (!location) {
        setIsLoading(false);
        return;
      }
      
      const coords = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };
      setUserLocation(coords);

      const response = await apiService.getNearbyEvents(coords.lat, coords.lng, proximityRadius);
      
      if (!response || !response.events || !Array.isArray(response.events)) {
        setNearbyEvents([]);
        return;
      }
      
      const now = new Date();
      const eventsWithDistance = response.events
        .filter((e: any) => e && e.id && e.title)
        .map((e: any) => {
          const distance = e.distance && !isNaN(parseFloat(e.distance)) ? parseFloat(e.distance) : 0;
          const walkTime = Math.round(distance * 20);
          const driveTime = Math.round(distance * 3);
          // Validate and parse dates
          const startTime = e.startTime ? new Date(e.startTime) : new Date();
          const endTime = e.endTime ? new Date(e.endTime) : new Date();
          const validStartTime = isNaN(startTime.getTime()) ? new Date() : startTime;
          const validEndTime = isNaN(endTime.getTime()) ? new Date() : endTime;
          
          return {
            id: e.id,
            title: e.title || 'Untitled Event',
            location: e.location || 'Location TBD',
            address: e.address || e.location || 'Location TBD',
            startTime: validStartTime,
            endTime: validEndTime,
            zone: e.zone || 'off-strip',
            description: e.description || '',
            lat: e.lat && !isNaN(parseFloat(e.lat)) ? parseFloat(e.lat) : 0,
            lng: e.lng && !isNaN(parseFloat(e.lng)) ? parseFloat(e.lng) : 0,
            distance,
            walkTime,
            driveTime,
          };
        })
        .filter((event) => {
          // Filter out past events (endTime < now)
          return event.endTime >= now;
        })
        .sort((a, b) => a.distance - b.distance);

      setNearbyEvents(eventsWithDistance);
    } catch (error: any) {
      console.error('Error getting nearby events:', error);
      Alert.alert(
        'Error',
        error?.message || 'Failed to load nearby events. Please check your connection and try again.',
        [{ text: 'OK' }]
      );
      setNearbyEvents([]);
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

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Next Event Near Me</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Map View - Matching Figma */}
      <View style={[styles.mapView, dynamicStyles.mapView]}>
        {/* Current Location Marker */}
        <View style={styles.currentLocationMarker}>
          <View style={styles.currentLocationDot} />
          <View style={styles.currentLocationPulse} />
        </View>

        {/* Nearby Event Markers */}
        {nearbyEvents.slice(0, 5).map((event, idx) => (
          <TouchableOpacity
            key={event.id}
            style={[
              styles.eventMarker,
              {
                top: `${40 + (idx * 10) % 40}%`,
                left: `${35 + (idx * 15) % 50}%`,
              },
            ]}
            onPress={() => {
              (navigation as any).navigate('EventDetail', { event });
            }}
          >
            <View
              style={[
                styles.markerCircle,
                { backgroundColor: zoneColors[event.zone] || zoneColors['off-strip'] },
              ]}
            >
              <Ionicons name="location" size={16} color="#ffffff" />
            </View>
          </TouchableOpacity>
        ))}

        {/* Proximity Circle Indicator */}
        <View
          style={[
            styles.proximityCircle,
            {
              width: proximityRadius * 30,
              height: proximityRadius * 30,
            },
          ]}
        />
      </View>

      <FlatList
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        data={nearbyEvents}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            {/* Current Location Info - Matching Figma */}
            <View style={[styles.locationInfo, dynamicStyles.locationInfo]}>
              <Ionicons name="locate" size={20} color="#2563eb" style={styles.locationIcon} />
              <View style={styles.locationContent}>
                <Text style={[styles.locationTitle, dynamicStyles.locationTitle]}>Current Location</Text>
                <Text style={[styles.locationSubtitle, dynamicStyles.locationSubtitle]}>
                  Las Vegas Strip • Using GPS
                </Text>
              </View>
            </View>

            {/* Proximity Radius Selector - Matching Figma */}
            <View style={[styles.radiusSelector, dynamicStyles.radiusSelector]}>
              <Text style={[styles.radiusLabel, dynamicStyles.radiusLabel]}>
                Search Radius: {proximityRadius} miles
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={proximityRadius}
                onValueChange={setProximityRadius}
                minimumTrackTintColor="#2563eb"
                maximumTrackTintColor={isDark ? '#4b5563' : '#d1d5db'}
                thumbTintColor="#2563eb"
              />
              <View style={styles.sliderLabels}>
                <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>1 mile</Text>
                <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>10 miles</Text>
              </View>
            </View>

            {/* Results Header - Matching Figma */}
            <View style={styles.resultsHeader}>
              <Text style={[styles.resultsTitle, dynamicStyles.resultsTitle]}>
                {nearbyEvents.length === 0
                  ? 'No events nearby'
                  : `${nearbyEvents.length} event${nearbyEvents.length === 1 ? '' : 's'} nearby`}
              </Text>
            </View>
          </>
        }
        renderItem={({ item, index }) => (
          <PulsingEventCard
            event={item}
            index={index}
            isDark={isDark}
            dynamicStyles={dynamicStyles}
            onNavigate={handleNavigate}
            onDetails={(event) => {
              (navigation as any).navigate('EventDetail', { event });
            }}
            onPreview={(event) => {
              setPreviewEvent(event);
              setShowPreviewPopup(true);
            }}
          />
        )}
        ListEmptyComponent={
          <View style={[styles.emptyContainer, dynamicStyles.emptyContainer]}>
            <Ionicons name="location-outline" size={48} color={isDark ? '#6b7280' : '#9ca3af'} />
            <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No events found</Text>
            <Text style={[styles.emptySubtext, dynamicStyles.emptySubtext]}>
              Try increasing the search radius
            </Text>
          </View>
        }
      />
      <EventPreviewPopup
        event={previewEvent}
        visible={showPreviewPopup}
        onClose={() => {
          setShowPreviewPopup(false);
          setPreviewEvent(null);
        }}
        onView={() => {
          if (previewEvent) {
            (navigation as any).navigate('EventDetail', { event: previewEvent });
          }
        }}
        isDark={isDark}
      />
    </View>
  );
}

function getDynamicStyles(isDark: boolean) {
  return {
    container: {
      backgroundColor: isDark ? '#0a0a0f' : '#f9fafb',
    },
    header: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderBottomColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    headerTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    mapView: {
      backgroundColor: isDark ? '#374151' : '#e5e7eb',
    },
    locationInfo: {
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#dbeafe',
      borderColor: isDark ? 'rgba(37, 99, 235, 0.5)' : '#bfdbfe',
    },
    locationTitle: {
      color: isDark ? '#bfdbfe' : '#1e40af',
    },
    locationSubtitle: {
      color: isDark ? '#93c5fd' : '#2563eb',
    },
    radiusSelector: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    radiusLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    sliderLabel: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    resultsTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    eventCard: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    zoneText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    eventTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    infoText: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    distanceInfo: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
    },
    distanceLabel: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    distanceValue: {
      color: isDark ? '#ffffff' : '#111827',
    },
    detailsButton: {
      borderColor: isDark ? '#4b5563' : '#d1d5db',
    },
    detailsButtonText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    emptyContainer: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    emptyText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    emptySubtext: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
    borderRadius: 999,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  placeholder: {
    width: 40,
  },
  mapView: {
    height: 256,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentLocationMarker: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 16,
    height: 16,
    transform: [{ translateX: -8 }, { translateY: -8 }],
  },
  currentLocationDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    borderWidth: 4,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  currentLocationPulse: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    opacity: 0.75,
  },
  eventMarker: {
    position: 'absolute',
    transform: [{ translateX: -16 }, { translateY: -32 }],
  },
  markerCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  proximityCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: '#60a5fa',
    borderStyle: 'dashed',
    opacity: 0.3,
    transform: [{ translateX: -1 }, { translateY: -1 }],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    gap: 12,
  },
  locationIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  locationContent: {
    flex: 1,
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  locationSubtitle: {
    fontSize: 12,
  },
  radiusSelector: {
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  radiusLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sliderLabel: {
    fontSize: 12,
  },
  resultsHeader: {
    marginBottom: 12,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  eventCard: {
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  rankBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  rankBadgeText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  zoneBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  eventCardContent: {
    padding: 16,
    paddingRight: 48,
    paddingLeft: 20,
  },
  eventHeader: {
    marginBottom: 12,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  zoneDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  zoneText: {
    fontSize: 12,
    fontWeight: '500',
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  eventInfo: {
    gap: 8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    flex: 1,
  },
  locationLink: {
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  infoTextHighlight: {
    fontSize: 14,
    color: '#2563eb',
  },
  distanceInfo: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  distanceItem: {
    flex: 1,
  },
  distanceLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  distanceValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  navigateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  navigateButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  detailsButton: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
});
