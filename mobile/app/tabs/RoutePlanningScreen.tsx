import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useEvents } from '../../hooks/useEvents';
import { apiService } from '../../services/api';
import EventCard from '../../components/EventCard';
import { Event } from '../../types';
import { zoneNames, zoneColors } from '../../constants/colors';
import { detectConflicts } from '../../utils/routeOptimizer';
import { shareRoute } from '../../utils/shareRoute';
import { analytics } from '../../services/analytics';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MainTabParamList, RootStackParamList } from '../../types/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import { isSameDay } from 'date-fns';

type TabNavigationProp = BottomTabNavigationProp<MainTabParamList>;
type StackNavProp = StackNavigationProp<RootStackParamList>;

export default function RoutePlanningScreen() {
  const tabNavigation = useNavigation<TabNavigationProp>();
  const stackNavigation = useNavigation<StackNavProp>();
  const route = useRoute();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const { events } = useEvents({ autoSync: true });
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set());
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedRoute, setOptimizedRoute] = useState<any>(null);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickSelect, setShowQuickSelect] = useState(false);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  // Pre-select event if passed from navigation
  useEffect(() => {
    const selectedEventId = (route.params as any)?.selectedEventId;
    if (selectedEventId) {
      setSelectedEventIds(new Set([selectedEventId]));
    }
  }, [route.params]);

  // Detect conflicts when selection changes
  useEffect(() => {
    if (selectedEventIds.size > 1) {
      const selectedEvents = events.filter((e) => selectedEventIds.has(e.id));
      const detectedConflicts = detectConflicts(selectedEvents);
      setConflicts(detectedConflicts);
    } else {
      setConflicts([]);
    }
  }, [selectedEventIds, events]);

  const toggleEventSelection = (eventId: string) => {
    const newSelection = new Set(selectedEventIds);
    if (newSelection.has(eventId)) {
      newSelection.delete(eventId);
    } else {
      newSelection.add(eventId);
    }
    setSelectedEventIds(newSelection);
    setOptimizedRoute(null);
  };

  const handleQuickSelect = (zone: 'north' | 'central' | 'south' | 'off-strip') => {
    const zoneEvents = events.filter((e) => e.zone === zone);
    const newSelection = new Set(selectedEventIds);
    zoneEvents.forEach((e) => {
      if (!newSelection.has(e.id)) {
        newSelection.add(e.id);
      }
    });
    setSelectedEventIds(newSelection);
  };

  const handleSelectToday = () => {
    const today = new Date();
    const todayEvents = events.filter((e) => isSameDay(new Date(e.startTime), today));
    const newSelection = new Set(selectedEventIds);
    todayEvents.forEach((e) => {
      if (!newSelection.has(e.id)) {
        newSelection.add(e.id);
      }
    });
    setSelectedEventIds(newSelection);
  };

  const handleOptimize = async () => {
    if (selectedEventIds.size === 0) return;

    setIsOptimizing(true);
    try {
      const result = await apiService.optimizeRoute(Array.from(selectedEventIds));
      
      // Validate result
      if (!result || !result.events || !Array.isArray(result.events)) {
        throw new Error('Invalid route optimization result');
      }
      
      setOptimizedRoute(result);
      
      // Track analytics
      analytics.trackRouteOptimization(
        selectedEventIds.size,
        result.efficiencySavings || 0,
        result.totalDistance || 0
      );
    } catch (error: any) {
      console.error('Route optimization error:', error);
      Alert.alert('Error', error.message || 'Failed to optimize route');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleShareRoute = async () => {
    if (!optimizedRoute) return;
    
    try {
      await shareRoute({
        name: 'My Route',
        events: optimizedRoute.events,
        totalTime: optimizedRoute.totalTime,
        totalDistance: optimizedRoute.totalDistance,
      });
      analytics.trackEvent('route_shared');
    } catch (error) {
      console.error('Error sharing route:', error);
    }
  };

  const handleViewOnMap = () => {
    try {
      tabNavigation.navigate('Map', { route: optimizedRoute });
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Unable to open map. Please try again.');
    }
  };

  const handleResolveConflicts = () => {
    if (conflicts.length > 0) {
      stackNavigation.navigate('ConflictResolution', {
        conflicts,
        onResolve: (eventId: string) => {
          setSelectedEventIds((prev) => {
            const newSet = new Set(prev);
            conflicts.forEach((conflict) => {
              if (conflict.event1.id !== eventId) newSet.delete(conflict.event1.id);
              if (conflict.event2.id !== eventId) newSet.delete(conflict.event2.id);
            });
            return newSet;
          });
        },
      } as never);
    }
  };

  const selectedEvents = events.filter((e) => selectedEventIds.has(e.id));

  // Detect clusters (multiple events in same zone on same day)
  const clusters = new Map<string, Event[]>();
  selectedEvents.forEach((event) => {
    const key = `${event.zone}-${new Date(event.startTime).toDateString()}`;
    if (!clusters.has(key)) {
      clusters.set(key, []);
    }
    clusters.get(key)!.push(event);
  });

  const significantClusters = Array.from(clusters.entries())
    .filter(([_, events]) => events.length >= 3)
    .map(([key, events]) => ({ zone: events[0].zone, events }));

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Plan Your Route</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Select Actions - Matching Figma */}
        <View style={styles.quickSelectSection}>
          <TouchableOpacity
            onPress={() => setShowQuickSelect(!showQuickSelect)}
            style={styles.quickSelectToggle}
          >
            <Text style={[styles.quickSelectToggleText, dynamicStyles.quickSelectToggleText]}>
              {showQuickSelect ? 'Hide Quick Select' : 'Show Quick Select'}
            </Text>
          </TouchableOpacity>

          {showQuickSelect && (
            <View style={styles.quickSelectGrid}>
              <TouchableOpacity
                style={[styles.quickSelectButton, styles.quickSelectNorth]}
                onPress={() => handleQuickSelect('north')}
              >
                <Text style={styles.quickSelectButtonText}>North Strip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickSelectButton, styles.quickSelectCentral]}
                onPress={() => handleQuickSelect('central')}
              >
                <Text style={styles.quickSelectButtonText}>Central Strip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickSelectButton, styles.quickSelectSouth]}
                onPress={() => handleQuickSelect('south')}
              >
                <Text style={styles.quickSelectButtonText}>South Strip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.quickSelectButton, styles.quickSelectToday]}
                onPress={handleSelectToday}
              >
                <Text style={styles.quickSelectButtonText}>Today's Events</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Selection Counter - Matching Figma */}
        <View style={styles.selectionCounter}>
          <Text style={[styles.selectionCounterText, dynamicStyles.selectionCounterText]}>
            {selectedEventIds.size} {selectedEventIds.size === 1 ? 'event' : 'events'} selected
          </Text>
        </View>

        {/* Conflict Warning - Matching Figma */}
        {conflicts.length > 0 && (
          <View style={[styles.conflictWarning, dynamicStyles.conflictWarning]}>
            <Ionicons name="warning" size={20} color="#dc2626" style={styles.conflictIcon} />
            <View style={styles.conflictContent}>
              <Text style={[styles.conflictTitle, dynamicStyles.conflictTitle]}>
                ⚠️ {conflicts.length} event {conflicts.length === 1 ? 'conflict' : 'conflicts'} detected
              </Text>
              <Text style={[styles.conflictSubtitle, dynamicStyles.conflictSubtitle]}>
                Some events have overlapping times
              </Text>
              <TouchableOpacity onPress={handleResolveConflicts}>
                <Text style={styles.resolveConflictText}>Resolve Conflicts</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Cluster Suggestion - Matching Figma */}
        {significantClusters.length > 0 && (
          <View style={[styles.clusterSuggestion, dynamicStyles.clusterSuggestion]}>
            <Ionicons name="trending-up" size={20} color="#2563eb" style={styles.clusterIcon} />
            <View style={styles.clusterContent}>
              <Text style={[styles.clusterTitle, dynamicStyles.clusterTitle]}>
                💡 {significantClusters[0].events.length} events in {zoneNames[significantClusters[0].zone]} can be grouped together
              </Text>
              <Text style={[styles.clusterSubtitle, dynamicStyles.clusterSubtitle]}>
                These events are close to each other and will save travel time
              </Text>
            </View>
          </View>
        )}

        {/* Events List with Checkboxes - Matching Figma */}
        <View style={styles.eventsSection}>
          <Text style={[styles.eventsSectionTitle, dynamicStyles.eventsSectionTitle]}>Select Events</Text>
          
          {events.map((event) => {
            const isSelected = selectedEventIds.has(event.id);
            return (
              <View key={event.id} style={styles.eventRow}>
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => toggleEventSelection(event.id)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      isSelected && styles.checkboxSelected,
                    ]}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark" size={14} color="#ffffff" />
                    )}
                  </View>
                </TouchableOpacity>
                <View style={styles.eventCardContainer}>
                  <EventCard
                    event={event}
                    isSelected={isSelected}
                    onPress={() => toggleEventSelection(event.id)}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {/* Selected Events Preview - Matching Figma */}
        {selectedEventIds.size > 0 && (
          <View style={[styles.routePreview, dynamicStyles.routePreview]}>
            <Text style={[styles.routePreviewTitle, dynamicStyles.routePreviewTitle]}>Your Route Preview</Text>
            <View style={styles.routePreviewList}>
              {selectedEvents.map((event, idx) => (
                <View key={event.id} style={styles.routePreviewItem}>
                  <View style={styles.routePreviewNumber}>
                    <Text style={styles.routePreviewNumberText}>{idx + 1}</Text>
                  </View>
                  <View style={styles.routePreviewContent}>
                    <Text style={[styles.routePreviewEventTitle, dynamicStyles.routePreviewEventTitle]} numberOfLines={1}>
                      {event.title}
                    </Text>
                    <Text style={[styles.routePreviewEventLocation, dynamicStyles.routePreviewEventLocation]} numberOfLines={1}>
                      {event.location}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            
            <Text style={[styles.routePreviewStats, dynamicStyles.routePreviewStats]}>
              Total: ~{selectedEventIds.size * 2.5}mi • ~{selectedEventIds.size * 35}min
            </Text>

            <View style={styles.routePreviewActions}>
              <TouchableOpacity
                style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
                onPress={handleOptimize}
                disabled={isOptimizing}
              >
                {isOptimizing ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.optimizeButtonText}>Optimize Route</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewMapButton, dynamicStyles.viewMapButton]}
                onPress={handleViewOnMap}
              >
                <Ionicons name="map-outline" size={16} color={isDark ? '#d1d5db' : '#374151'} />
                <Text style={[styles.viewMapButtonText, dynamicStyles.viewMapButtonText]}>View on Map</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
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
    quickSelectToggleText: {
      color: isDark ? '#60a5fa' : '#2563eb',
    },
    selectionCounterText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    conflictWarning: {
      backgroundColor: isDark ? 'rgba(220, 38, 38, 0.2)' : '#fef2f2',
      borderColor: isDark ? 'rgba(220, 38, 38, 0.5)' : '#fecaca',
    },
    conflictTitle: {
      color: isDark ? '#fca5a5' : '#991b1b',
    },
    conflictSubtitle: {
      color: isDark ? '#f87171' : '#dc2626',
    },
    clusterSuggestion: {
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#dbeafe',
      borderColor: isDark ? 'rgba(37, 99, 235, 0.5)' : '#bfdbfe',
    },
    clusterTitle: {
      color: isDark ? '#bfdbfe' : '#1e40af',
    },
    clusterSubtitle: {
      color: isDark ? '#93c5fd' : '#2563eb',
    },
    eventsSectionTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    routePreview: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
    },
    routePreviewTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    routePreviewEventTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    routePreviewEventLocation: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    routePreviewStats: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    viewMapButton: {
      borderColor: isDark ? '#4b5563' : '#d1d5db',
    },
    viewMapButtonText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 96,
  },
  quickSelectSection: {
    marginBottom: 16,
  },
  quickSelectToggle: {
    marginBottom: 12,
  },
  quickSelectToggleText: {
    fontSize: 14,
    fontWeight: '500',
  },
  quickSelectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickSelectButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickSelectNorth: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  quickSelectCentral: {
    backgroundColor: '#dbeafe',
    borderColor: '#bfdbfe',
  },
  quickSelectSouth: {
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
  },
  quickSelectToday: {
    backgroundColor: '#faf5ff',
    borderColor: '#e9d5ff',
  },
  quickSelectButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  selectionCounter: {
    marginBottom: 16,
  },
  selectionCounterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  conflictWarning: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  conflictIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  conflictContent: {
    flex: 1,
    marginLeft: 12,
  },
  conflictTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  conflictSubtitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  resolveConflictText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#dc2626',
  },
  clusterSuggestion: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  clusterIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  clusterContent: {
    flex: 1,
    marginLeft: 12,
  },
  clusterTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  clusterSubtitle: {
    fontSize: 12,
  },
  eventsSection: {
    marginBottom: 16,
  },
  eventsSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  checkboxContainer: {
    paddingTop: 16,
    paddingRight: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 4,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  eventCardContainer: {
    flex: 1,
  },
  routePreview: {
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  routePreviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  routePreviewList: {
    gap: 8,
    marginBottom: 16,
  },
  routePreviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routePreviewNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  routePreviewNumberText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  routePreviewContent: {
    flex: 1,
  },
  routePreviewEventTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  routePreviewEventLocation: {
    fontSize: 12,
  },
  routePreviewStats: {
    fontSize: 14,
    marginBottom: 16,
  },
  routePreviewActions: {
    gap: 8,
  },
  optimizeButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  optimizeButtonDisabled: {
    opacity: 0.6,
  },
  optimizeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  viewMapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    minHeight: 40,
  },
  viewMapButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
