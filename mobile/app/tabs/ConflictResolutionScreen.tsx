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
import { format, differenceInMinutes } from 'date-fns';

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
import { zoneColors, zoneNames } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';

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
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const conflicts = (route.params as any)?.conflicts as Conflict[];
  const onResolve = (route.params as any)?.onResolve as (eventId: string) => void;

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);

  if (!conflicts || conflicts.length === 0) {
    return (
      <View style={[styles.container, dynamicStyles.container]}>
        <Text style={styles.errorText}>No conflicts to resolve</Text>
      </View>
    );
  }

  const conflict = conflicts[0];
  const { event1, event2, overlapMinutes, travelTime, distance } = conflict;

  const handleKeepEvent = (eventId: string) => {
    setSelectedEvent(eventId);
    if (onResolve) {
      onResolve(eventId);
    }
    navigation.goBack();
  };

  const handleSkipBoth = () => {
    navigation.goBack();
  };

  const mapRegion =
    event1.lat &&
    event1.lng &&
    event2.lat &&
    event2.lng &&
    !isNaN(event1.lat) &&
    !isNaN(event1.lng) &&
    !isNaN(event2.lat) &&
    !isNaN(event2.lng)
      ? {
          latitude: (event1.lat + event2.lat) / 2,
          longitude: (event1.lng + event2.lng) / 2,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }
      : {
          latitude: 36.1147,
          longitude: -115.1728,
          latitudeDelta: 0.1,
          longitudeDelta: 0.1,
        };

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Resolve Conflict</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Warning Banner - Matching Figma */}
        <View style={[styles.warningBanner, dynamicStyles.warningBanner]}>
          <Ionicons name="warning" size={24} color="#dc2626" style={styles.warningIcon} />
          <View style={styles.warningContent}>
            <Text style={[styles.warningTitle, dynamicStyles.warningTitle]}>Event Conflict Detected</Text>
            <Text style={[styles.warningText, dynamicStyles.warningText]}>
              These events overlap by {overlapMinutes} minutes
            </Text>
            {travelTime > 30 && (
              <Text style={[styles.warningText, dynamicStyles.warningText]}>
                Also {Math.round(travelTime)} minutes apart by car
              </Text>
            )}
          </View>
        </View>

        {/* Conflict Details - Matching Figma */}
        <View style={styles.conflictDetails}>
          <Text style={[styles.conflictDetailsText, dynamicStyles.conflictDetailsText]}>
            Choose which event to keep in your route
          </Text>
        </View>

        {/* Event 1 - Matching Figma */}
        <View style={styles.eventContainer}>
          <View style={styles.eventNumberBadge}>
            <Text style={styles.eventNumberText}>1</Text>
          </View>
          <View
            style={[
              styles.eventCard,
              selectedEvent === event1.id && styles.eventCardSelected,
              dynamicStyles.eventCard,
            ]}
          >
            <View
              style={[
                styles.zoneBar,
                { backgroundColor: zoneColors[event1.zone] || zoneColors['off-strip'] },
              ]}
            />
            <View style={styles.eventCardContent}>
              <View style={styles.eventHeader}>
                <View style={styles.zoneRow}>
                  <View
                    style={[
                      styles.zoneDot,
                      { backgroundColor: zoneColors[event1.zone] || zoneColors['off-strip'] },
                    ]}
                  />
                  <Text style={[styles.zoneText, dynamicStyles.zoneText]}>
                    {zoneNames[event1.zone] || 'Off-Strip'}
                  </Text>
                </View>
                <Text style={[styles.eventTitle, dynamicStyles.eventTitle]} numberOfLines={2}>
                  {event1.title}
                </Text>
              </View>

              <View style={styles.eventDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                  <Text style={[styles.detailText, dynamicStyles.detailText]}>
                    {format(new Date(event1.startTime), 'h:mm a')} - {format(new Date(event1.endTime), 'h:mm a')}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                  <Text style={[styles.detailText, dynamicStyles.detailText]} numberOfLines={1}>
                    {event1.location}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.keepButton}
                onPress={() => handleKeepEvent(event1.id)}
              >
                <Text style={styles.keepButtonText}>Keep This Event</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* VS Divider - Matching Figma */}
        <View style={styles.dividerContainer}>
          <View style={[styles.divider, dynamicStyles.divider]} />
          <Text style={[styles.dividerText, dynamicStyles.dividerText]}>OR</Text>
          <View style={[styles.divider, dynamicStyles.divider]} />
        </View>

        {/* Event 2 - Matching Figma */}
        <View style={styles.eventContainer}>
          <View style={styles.eventNumberBadge}>
            <Text style={styles.eventNumberText}>2</Text>
          </View>
          <View
            style={[
              styles.eventCard,
              selectedEvent === event2.id && styles.eventCardSelected,
              dynamicStyles.eventCard,
            ]}
          >
            <View
              style={[
                styles.zoneBar,
                { backgroundColor: zoneColors[event2.zone] || zoneColors['off-strip'] },
              ]}
            />
            <View style={styles.eventCardContent}>
              <View style={styles.eventHeader}>
                <View style={styles.zoneRow}>
                  <View
                    style={[
                      styles.zoneDot,
                      { backgroundColor: zoneColors[event2.zone] || zoneColors['off-strip'] },
                    ]}
                  />
                  <Text style={[styles.zoneText, dynamicStyles.zoneText]}>
                    {zoneNames[event2.zone] || 'Off-Strip'}
                  </Text>
                </View>
                <Text style={[styles.eventTitle, dynamicStyles.eventTitle]} numberOfLines={2}>
                  {event2.title}
                </Text>
              </View>

              <View style={styles.eventDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                  <Text style={[styles.detailText, dynamicStyles.detailText]}>
                    {format(new Date(event2.startTime), 'h:mm a')} - {format(new Date(event2.endTime), 'h:mm a')}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="location-outline" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
                  <Text style={[styles.detailText, dynamicStyles.detailText]} numberOfLines={1}>
                    {event2.location}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.keepButton}
                onPress={() => handleKeepEvent(event2.id)}
              >
                <Text style={styles.keepButtonText}>Keep This Event</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Map Preview - Matching Figma */}
        {event1.lat &&
          event1.lng &&
          event2.lat &&
          event2.lng &&
          !isNaN(event1.lat) &&
          !isNaN(event1.lng) &&
          !isNaN(event2.lat) &&
          !isNaN(event2.lng) &&
          Platform.OS !== 'web' ? (
          <View style={[styles.mapContainer, dynamicStyles.mapContainer]}>
            <MapView
              style={styles.map}
              provider={PROVIDER_GOOGLE}
              initialRegion={mapRegion}
              scrollEnabled={false}
              zoomEnabled={false}
            >
              <Marker
                coordinate={{ latitude: event1.lat, longitude: event1.lng }}
                pinColor={zoneColors[event1.zone] || zoneColors['off-strip']}
                title={event1.title}
              />
              <Marker
                coordinate={{ latitude: event2.lat, longitude: event2.lng }}
                pinColor={zoneColors[event2.zone] || zoneColors['off-strip']}
                title={event2.title}
              />
              <Polyline
                coordinates={[
                  { latitude: event1.lat, longitude: event1.lng },
                  { latitude: event2.lat, longitude: event2.lng },
                ]}
                strokeColor="#ef4444"
                strokeWidth={2}
                lineDashPattern={[4, 4]}
              />
            </MapView>
            <View style={[styles.mapLabel, dynamicStyles.mapLabel]}>
              <Ionicons name="navigate" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
              <Text style={[styles.mapLabelText, dynamicStyles.mapLabelText]}>
                {distance.toFixed(1)} mi • {Math.round(travelTime)} min
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.mapContainer, dynamicStyles.mapContainer]}>
            <View style={[styles.mapPlaceholder, dynamicStyles.mapPlaceholder]}>
              <View
                style={[
                  styles.mapMarker1,
                  { backgroundColor: zoneColors[event1.zone] || zoneColors['off-strip'] },
                ]}
              >
                <Ionicons name="location" size={20} color="#ffffff" />
              </View>
              <View
                style={[
                  styles.mapMarker2,
                  { backgroundColor: zoneColors[event2.zone] || zoneColors['off-strip'] },
                ]}
              >
                <Ionicons name="location" size={20} color="#ffffff" />
              </View>
            </View>
            <View style={[styles.mapLabel, dynamicStyles.mapLabel]}>
              <Ionicons name="navigate" size={16} color={isDark ? '#9ca3af' : '#6b7280'} />
              <Text style={[styles.mapLabelText, dynamicStyles.mapLabelText]}>
                {distance.toFixed(1)} mi • {Math.round(travelTime)} min
              </Text>
            </View>
          </View>
        )}

        {/* Skip Both Button - Matching Figma */}
        <TouchableOpacity
          style={[styles.skipBothButton, dynamicStyles.skipBothButton]}
          onPress={handleSkipBoth}
        >
          <Text style={styles.skipBothText}>Skip Both Events</Text>
        </TouchableOpacity>
      </ScrollView>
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
    warningBanner: {
      backgroundColor: isDark ? 'rgba(220, 38, 38, 0.2)' : '#fef2f2',
      borderColor: isDark ? 'rgba(220, 38, 38, 0.5)' : '#fecaca',
    },
    warningTitle: {
      color: isDark ? '#fca5a5' : '#991b1b',
    },
    warningText: {
      color: isDark ? '#f87171' : '#dc2626',
    },
    conflictDetailsText: {
      color: isDark ? '#9ca3af' : '#4b5563',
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
    detailText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    divider: {
      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
    },
    dividerText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    mapContainer: {
      backgroundColor: isDark ? '#374151' : '#e5e7eb',
    },
    mapPlaceholder: {
      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
    },
    mapLabel: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    mapLabelText: {
      color: isDark ? '#ffffff' : '#111827',
    },
    skipBothButton: {
      borderColor: isDark ? '#7f1d1d' : '#ef4444',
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    gap: 12,
  },
  warningIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 14,
    marginBottom: 2,
  },
  conflictDetails: {
    alignItems: 'center',
    marginBottom: 16,
  },
  conflictDetailsText: {
    fontSize: 14,
  },
  eventContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  eventNumberBadge: {
    position: 'absolute',
    left: -16,
    top: 24,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  eventNumberText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  eventCard: {
    borderRadius: 8,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  eventCardSelected: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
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
  eventDetails: {
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    flex: 1,
  },
  keepButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 12,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 12,
  },
  mapContainer: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapPlaceholder: {
    flex: 1,
    position: 'relative',
  },
  mapMarker1: {
    position: 'absolute',
    top: '30%',
    left: '35%',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateX: -16 }, { translateY: -16 }],
  },
  mapMarker2: {
    position: 'absolute',
    top: '60%',
    left: '65%',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateX: -16 }, { translateY: -16 }],
  },
  mapLabel: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -12 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  mapLabelText: {
    fontSize: 14,
    fontWeight: '500',
  },
  skipBothButton: {
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  skipBothText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 32,
  },
});
