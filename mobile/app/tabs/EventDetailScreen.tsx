import React, { useState, useEffect, useRef } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { format, formatDistanceToNow } from 'date-fns';
import { locationService } from '../../services/location';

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
import { MainTabParamList } from '../../types/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import { formatEventDescription } from '../../utils/text';
import { useCountdown } from '../../hooks/useCountdown';
import SkeletonLoader from '../../components/SkeletonLoader';

type NavigationProp = BottomTabNavigationProp<MainTabParamList>;

export default function EventDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  
  // Validate route params
  const routeParams = route.params as { event?: Event } | undefined;
  const event = routeParams?.event;
  
  const [isLoading, setIsLoading] = useState(false);
  const [isInRoute, setIsInRoute] = useState(false);
  const [isStarred, setIsStarred] = useState(event?.starred || false);
  const [distance, setDistance] = useState<{ miles: number; driveTime: number; walkTime: number } | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const skipEventDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mapViewRef = useRef<any>(null);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    if (event) {
      checkRouteStatus();
      setIsStarred(event.starred || false);
      getCurrentLocationAndDistance();
      // Debug: Log calendar name
      console.log('[EventDetailScreen] Event calendarName:', event.calendarName);
    }
  }, [event]);

  // Calculate distance using Haversine formula
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getCurrentLocationAndDistance = async () => {
    if (!event?.lat || !event?.lng || isNaN(event.lat) || isNaN(event.lng)) {
      return;
    }

    setIsLoadingDistance(true);
    try {
      const status = await locationService.requestPermissionOnce();
      if (status !== 'granted') {
        setIsLoadingDistance(false);
        return;
      }

      const location = await locationService.getCurrentLocation();
      if (!location) {
        setIsLoadingDistance(false);
        return;
      }
      const userLat = location.coords.latitude;
      const userLng = location.coords.longitude;

      const miles = calculateDistance(userLat, userLng, event.lat, event.lng);
      const driveTime = Math.round(miles * 3); // ~3 minutes per mile driving
      const walkTime = Math.round(miles * 20); // ~20 minutes per mile walking

      setDistance({ miles, driveTime, walkTime });
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setIsLoadingDistance(false);
    }
  };

  const checkRouteStatus = async () => {
    // Check if event is in route
    setIsInRoute(false);
  };

  const handleGetDirections = () => {
    if (!event) {
      Alert.alert('Error', 'Event information is not available');
      return;
    }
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
    if (!event) return;
    navigation.navigate('Plan', { selectedEventId: event.id });
  };

  const handleSkipEvent = async () => {
    if (!event) return;
    
    // Clear any existing debounce timer
    if (skipEventDebounceRef.current) {
      clearTimeout(skipEventDebounceRef.current);
    }
    
    // Prevent multiple rapid calls
    if (isLoading) return;
    
    setIsLoading(true);
    
    // Debounce skip event to prevent duplicate calls
    skipEventDebounceRef.current = setTimeout(async () => {
      try {
        await apiService.skipEvent(event.id);
        navigation.goBack();
      } catch (error: any) {
        console.error('Error skipping event:', error);
        Alert.alert(
          'Error',
          error?.message || 'Failed to skip event. Please try again.',
          [{ text: 'OK' }]
        );
      } finally {
        setIsLoading(false);
        skipEventDebounceRef.current = null;
      }
    }, 300);
  };

  const handleToggleStar = async () => {
    if (!event) return;
    
    const newStarredState = !isStarred;
    setIsStarred(newStarredState);
    
    try {
      if (newStarredState) {
        await apiService.starEvent(event.id);
      } else {
        await apiService.unstarEvent(event.id);
      }
    } catch (error: any) {
      console.error('Error toggling star:', error);
      // Revert on error
      setIsStarred(!newStarredState);
      Alert.alert(
        'Error',
        error?.message || 'Failed to update priority. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  if (!event) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top', 'bottom']}>
        {isLoading ? (
          <View style={styles.skeletonContainer}>
            <SkeletonLoader width="80%" height={32} borderRadius={8} style={styles.skeletonTitle} />
            <SkeletonLoader width="60%" height={20} borderRadius={4} style={styles.skeletonSubtitle} />
            <SkeletonLoader width="100%" height={16} borderRadius={4} style={styles.skeletonLine} />
            <SkeletonLoader width="90%" height={16} borderRadius={4} style={styles.skeletonLine} />
            <SkeletonLoader width="70%" height={16} borderRadius={4} style={styles.skeletonLine} />
          </View>
        ) : (
          <Text style={styles.errorText}>Event not found</Text>
        )}
      </SafeAreaView>
    );
  }

  // Use convention color for Fontainebleau/Westgate even if zone is incorrectly set
  const getZoneColor = (zone: string, location?: string): string => {
    if (location) {
      const locationLower = location.toLowerCase();
      if (locationLower.includes('fontainebleau') || 
          locationLower.includes('fountain blue') ||
          locationLower.includes('fountainblue') ||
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
    if (location) {
      const locationLower = location.toLowerCase();
      if (locationLower.includes('fontainebleau') || 
          locationLower.includes('fountain blue') ||
          locationLower.includes('fountainblue') ||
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

  // Use countdown for events starting within 1 hour
  const startTime = new Date(event.startTime);
  const now = new Date();
  const diff = startTime.getTime() - now.getTime();
  const shouldShowCountdown = diff > 0 && diff <= 60 * 60 * 1000; // Within 1 hour

  const countdown = useCountdown({
    targetDate: startTime,
    updateInterval: shouldShowCountdown ? 1000 : undefined, // Only update every second if within 1 hour
  });

  const mapRegion = event.lat && event.lng
    ? {
        latitude: event.lat,
        longitude: event.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : null;

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top', 'bottom']}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Event Details</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            onPress={handleToggleStar} 
            style={styles.starButton}
            disabled={isLoading}
          >
            <Ionicons 
              name={isStarred ? "star" : "star-outline"} 
              size={24} 
              color={isStarred ? "#fbbf24" : (isDark ? '#d1d5db' : '#374151')} 
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton}>
            <Ionicons name="share-outline" size={20} color={isDark ? '#d1d5db' : '#374151'} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section - Matching Figma */}
        <View style={[styles.heroSection, { backgroundColor: zoneColor }]}>
          <View style={styles.heroContent}>
            <View style={[styles.heroIcon, { backgroundColor: zoneColor }]}>
              <Ionicons name="calendar" size={32} color="#ffffff" />
            </View>
          </View>
        </View>

        {/* Content - Matching Figma */}
        <View style={styles.content}>
          {/* Title & Zone - Matching Figma */}
          <View style={styles.titleSection}>
            <View style={styles.zoneRow}>
              <View style={[styles.zoneDot, { backgroundColor: zoneColor }]} />
              <Text style={[styles.zoneText, dynamicStyles.zoneText]}>{zoneName}</Text>
            </View>
            <Text style={[styles.title, dynamicStyles.title]}>{event.title}</Text>
          </View>

          {/* Time Info - Matching Figma */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={20} color="#9ca3af" style={styles.infoIcon} />
              <View style={styles.infoContent}>
                <Text style={[styles.infoTitle, dynamicStyles.infoTitle]}>
                  {format(event.startTime, 'EEEE, MMMM d')}
                </Text>
                <Text style={[styles.infoSubtitle, dynamicStyles.infoSubtitle]}>
                  {format(event.startTime, 'h:mm a')} - {format(event.endTime, 'h:mm a')}
                </Text>
                <Text style={styles.infoHighlight}>
                  {shouldShowCountdown && !countdown.isPast
                    ? `Starts in ${countdown.formatted}`
                    : `Starts ${formatDistanceToNow(event.startTime, { addSuffix: true })}`}
                </Text>
              </View>
            </View>

            {/* Location - Matching Figma */}
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={20} color="#9ca3af" style={styles.infoIcon} />
              <View style={styles.infoContent}>
                <TouchableOpacity
                  onPress={() => {
                    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
                    Linking.openURL(url).catch((err) => {
                      console.error('Error opening Google Maps:', err);
                      Alert.alert('Error', 'Could not open Google Maps');
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.infoTitle, dynamicStyles.infoTitle, styles.locationLink]}>
                    {event.location}
                  </Text>
                </TouchableOpacity>
                {event.address && event.address !== event.location && (
                  <Text style={[styles.infoSubtitle, dynamicStyles.infoSubtitle]}>{event.address}</Text>
                )}
              </View>
            </View>
          </View>

          {/* Distance Info - Above Directions Button */}
          {distance && !isLoadingDistance && (
            <View style={styles.distanceContainer}>
              <View style={styles.distanceRow}>
                <Ionicons name="car-outline" size={18} color="#6b7280" />
                <Text style={[styles.distanceText, dynamicStyles.distanceText]}>
                  {distance.miles.toFixed(1)} mi • {distance.driveTime} min drive
                </Text>
              </View>
              <View style={styles.distanceRow}>
                <Ionicons name="walk-outline" size={18} color="#6b7280" />
                <Text style={[styles.distanceText, dynamicStyles.distanceText]}>
                  {distance.miles.toFixed(1)} mi • {distance.walkTime} min walk
                </Text>
              </View>
            </View>
          )}

          {isLoadingDistance && (
            <View style={styles.distanceContainer}>
              <ActivityIndicator size="small" color="#6b7280" />
              <Text style={[styles.distanceText, dynamicStyles.distanceText, { marginLeft: 8 }]}>
                Calculating distance...
              </Text>
            </View>
          )}

          {/* Get Directions Button - Matching Figma */}
          <TouchableOpacity
            style={styles.directionsButton}
            onPress={handleGetDirections}
          >
            <Ionicons name="navigate" size={20} color="#ffffff" />
            <Text style={styles.directionsButtonText}>Get Directions</Text>
          </TouchableOpacity>

          {/* Mini Map Preview - Matching Figma */}
          {mapRegion && Platform.OS !== 'web' ? (
            <View style={[styles.mapContainer, dynamicStyles.mapContainer]}>
              <MapView
                ref={(ref: any) => {
                  if (ref) {
                    (mapViewRef as any).current = ref;
                  }
                }}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={mapRegion}
                scrollEnabled={true}
                zoomEnabled={true}
                showsZoomControls={Platform.OS === 'android'}
                showsMyLocationButton={false}
                showsUserLocation={false}
              >
                <Marker
                  coordinate={{ latitude: event.lat, longitude: event.lng }}
                  pinColor={zoneColor}
                >
                  {isStarred && (
                    <View style={styles.starredMarkerBorder}>
                      <View style={[styles.starredMarkerInner, { backgroundColor: zoneColor }]} />
                    </View>
                  )}
                </Marker>
              </MapView>
              {/* Custom Map Controls */}
              <View style={styles.mapControls}>
                {/* Zoom In Button */}
                <TouchableOpacity
                  style={[styles.mapControlButton, dynamicStyles.mapControlButton]}
                  onPress={() => {
                    if (mapViewRef.current) {
                      mapViewRef.current.getCamera().then((camera: any) => {
                        mapViewRef.current.setCamera({
                          ...camera,
                          zoom: (camera.zoom || 15) + 1,
                        });
                      });
                    }
                  }}
                >
                  <Ionicons name="add" size={20} color={isDark ? '#ffffff' : '#111827'} />
                </TouchableOpacity>
                {/* Zoom Out Button */}
                <TouchableOpacity
                  style={[styles.mapControlButton, dynamicStyles.mapControlButton]}
                  onPress={() => {
                    if (mapViewRef.current) {
                      mapViewRef.current.getCamera().then((camera: any) => {
                        mapViewRef.current.setCamera({
                          ...camera,
                          zoom: Math.max((camera.zoom || 15) - 1, 1),
                        });
                      });
                    }
                  }}
                >
                  <Ionicons name="remove" size={20} color={isDark ? '#ffffff' : '#111827'} />
                </TouchableOpacity>
                {/* Locate Button */}
                <TouchableOpacity
                  style={[styles.mapControlButton, dynamicStyles.mapControlButton]}
                  onPress={async () => {
                    try {
                      const status = await locationService.requestPermissionOnce();
                      if (status === 'granted' && mapViewRef.current) {
                        const location = await locationService.getCurrentLocation();
                        if (location) {
                          mapViewRef.current.animateToRegion({
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                            latitudeDelta: 0.01,
                            longitudeDelta: 0.01,
                          });
                        }
                      }
                    } catch (error) {
                      console.error('Error getting location:', error);
                    }
                  }}
                >
                  <Ionicons name="locate" size={20} color={isDark ? '#ffffff' : '#111827'} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[styles.mapContainer, dynamicStyles.mapContainer]}>
              <View style={[styles.mapPlaceholder, dynamicStyles.mapPlaceholder]}>
                <View
                  style={[
                    styles.mapMarker,
                    { backgroundColor: zoneColor },
                    isStarred && styles.starredMapMarker,
                  ]}
                >
                  <Ionicons name="location" size={20} color="#ffffff" />
                  {isStarred && (
                    <View style={styles.starredMapMarkerBorder} />
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Description - Matching Figma */}
          <View style={styles.descriptionSection}>
            <Text style={[styles.descriptionTitle, dynamicStyles.descriptionTitle]}>About This Event</Text>
            <Text style={[styles.descriptionText, dynamicStyles.descriptionText]}>
              {formatEventDescription(event.description)}
            </Text>
          </View>

          {/* Source - Calendar Name */}
          <View style={styles.sourceSection}>
            <Text style={[styles.sourceText, dynamicStyles.sourceText]}>
              Synced from {event.calendarName || 'Google Calendar'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Actions - Matching Figma */}
      <View style={[styles.bottomActions, dynamicStyles.bottomActions]}>
        {!isInRoute ? (
          <TouchableOpacity
            style={styles.addToRouteButton}
            onPress={handleAddToRoute}
          >
            <Text style={styles.addToRouteButtonText}>Add to Route</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.inRouteBanner}>
            <Text style={styles.inRouteText}>✓ Already in your route</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.skipButton, dynamicStyles.skipButton]}
          onPress={handleSkipEvent}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#6b7280" />
          ) : (
            <Text style={styles.skipButtonText}>Skip Event</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
    zoneText: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    title: {
      color: isDark ? '#ffffff' : '#111827',
    },
    infoTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    infoSubtitle: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    mapContainer: {
      backgroundColor: isDark ? '#374151' : '#e5e7eb',
    },
    mapPlaceholder: {
      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
    },
    descriptionTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    descriptionText: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    sourceText: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
    sourceSection: {
      borderTopColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    bottomActions: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderTopColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    skipButton: {
      borderColor: isDark ? '#7f1d1d' : '#ef4444',
    },
    distanceContainer: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
    },
    distanceText: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    mapControlButton: {
      backgroundColor: isDark ? '#374151' : '#ffffff',
      shadowColor: isDark ? '#000000' : '#000000',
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starButton: {
    padding: 8,
    borderRadius: 999,
  },
  shareButton: {
    padding: 8,
    borderRadius: 999,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  heroSection: {
    height: 192,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroContent: {
    alignItems: 'center',
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 24,
  },
  titleSection: {
    marginBottom: 24,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  zoneDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  zoneText: {
    fontSize: 14,
    fontWeight: '500',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  infoSection: {
    gap: 24,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  locationLink: {
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  infoSubtitle: {
    fontSize: 14,
    marginBottom: 4,
  },
  infoHighlight: {
    fontSize: 14,
    color: '#2563eb',
    marginTop: 4,
  },
  distanceContainer: {
    marginBottom: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    gap: 8,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  distanceText: {
    fontSize: 14,
    color: '#4b5563',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    marginBottom: 24,
  },
  directionsButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  mapContainer: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 24,
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    right: 12,
    top: 12,
    gap: 8,
  },
  mapControlButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  descriptionSection: {
    marginBottom: 24,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sourceSection: {
    marginTop: 8,
    marginBottom: 8,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  sourceText: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    gap: 12,
  },
  addToRouteButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  addToRouteButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  inRouteBanner: {
    backgroundColor: '#d1fae5',
    borderWidth: 1,
    borderColor: '#86efac',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  inRouteText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#065f46',
  },
  skipButton: {
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  skipButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 32,
  },
  skeletonContainer: {
    padding: 16,
    alignItems: 'center',
  },
  skeletonTitle: {
    marginBottom: 12,
  },
  skeletonSubtitle: {
    marginBottom: 24,
  },
  skeletonLine: {
    marginBottom: 12,
  },
  starredMarkerBorder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#fbbf24',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  starredMarkerInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  starredMapMarker: {
    borderWidth: 3,
    borderColor: '#fbbf24',
  },
  starredMapMarkerBorder: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
});
