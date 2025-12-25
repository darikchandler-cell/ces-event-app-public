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
import { zoneNames } from '../../constants/colors';
import { detectConflicts } from '../../utils/routeOptimizer';
import { shareRoute } from '../../utils/shareRoute';
import { analytics } from '../../services/analytics';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MainTabParamList, RootStackParamList } from '../../types/navigation';

type TabNavigationProp = BottomTabNavigationProp<MainTabParamList>;
type StackNavigationProp = StackNavigationProp<RootStackParamList>;

export default function RoutePlanningScreen() {
  const tabNavigation = useNavigation<TabNavigationProp>();
  const stackNavigation = useNavigation<StackNavigationProp>();
  const route = useRoute();
  const { events } = useEvents({ autoSync: true });
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set());
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedRoute, setOptimizedRoute] = useState<any>(null);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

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

  const selectAllInZone = (zone: string) => {
    const zoneEvents = events.filter((e) => e.zone === zone);
    const newSelection = new Set(selectedEventIds);
    zoneEvents.forEach((e) => newSelection.add(e.id));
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
      // Show error to user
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
    tabNavigation.navigate('Map', { route: optimizedRoute });
  };

  const selectedEvents = events.filter((e) => selectedEventIds.has(e.id));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Plan Your Route</Text>
        <Text style={styles.headerSubtitle}>Select events to optimize</Text>
      </View>

      {/* Quick Actions */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickActions}
        contentContainerStyle={styles.quickActionsContent}
      >
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => selectAllInZone('north')}
        >
          <Text style={styles.quickActionText}>Select All North Strip</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => selectAllInZone('central')}
        >
          <Text style={styles.quickActionText}>Select All Central Strip</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => selectAllInZone('south')}
        >
          <Text style={styles.quickActionText}>Select All South Strip</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Selected Count */}
      {selectedEventIds.size > 0 && (
        <View style={styles.selectedCount}>
          <Text style={styles.selectedCountText}>
            {selectedEventIds.size} events selected
          </Text>
        </View>
      )}

      {/* Conflict Warning */}
      {conflicts.length > 0 && (
        <View style={styles.conflictWarning}>
          <Ionicons name="warning" size={20} color="#f59e0b" />
          <View style={styles.conflictWarningContent}>
            <Text style={styles.conflictWarningText}>
              {conflicts.length} conflict{conflicts.length > 1 ? 's' : ''} detected
            </Text>
            <TouchableOpacity
              onPress={() => {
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
              }}
            >
              <Text style={styles.resolveConflictText}>Resolve Conflicts</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Optimized Route Results */}
      {optimizedRoute && (
        <View style={styles.optimizedRoute}>
          <View style={styles.routeHeader}>
            <Ionicons name="checkmark-circle" size={24} color="#10b981" />
            <Text style={styles.routeTitle}>Route Optimized</Text>
          </View>
          <View style={styles.routeStats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{optimizedRoute.totalTime}m</Text>
              <Text style={styles.statLabel}>Total Time</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{optimizedRoute.totalDistance} mi</Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
            {optimizedRoute.efficiencySavings && (
              <View style={styles.stat}>
                <Text style={styles.statValue}>-{optimizedRoute.efficiencySavings}m</Text>
                <Text style={styles.statLabel}>Time Saved</Text>
              </View>
            )}
          </View>
          <View style={styles.routeActions}>
            <TouchableOpacity
              style={[styles.viewMapButton, styles.actionButtonHalf]}
              onPress={handleViewOnMap}
            >
              <Text style={styles.viewMapButtonText}>View on Map</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.shareButton, styles.actionButtonHalf]}
              onPress={handleShareRoute}
            >
              <Ionicons name="share-outline" size={20} color="#ffffff" />
              <Text style={styles.shareButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Events List */}
      {isLoading ? (
        <LoadingSpinner message="Loading events..." />
      ) : (
        <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.eventWrapper}>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => toggleEventSelection(item.id)}
            >
              <Ionicons
                name={selectedEventIds.has(item.id) ? 'checkbox' : 'square-outline'}
                size={24}
                color={selectedEventIds.has(item.id) ? '#457B9D' : '#9ca3af'}
              />
            </TouchableOpacity>
            <View style={styles.eventCardWrapper}>
              <EventCard
                event={item}
                isSelected={selectedEventIds.has(item.id)}
              />
            </View>
          </View>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No events available</Text>
          </View>
        }
        />
      )}

      {/* Optimize Button */}
      {selectedEventIds.size > 0 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.optimizeButton, isOptimizing && styles.optimizeButtonDisabled]}
            onPress={handleOptimize}
            disabled={isOptimizing}
          >
            {isOptimizing ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name="navigate" size={20} color="#ffffff" />
                <Text style={styles.optimizeButtonText}>Optimize Route</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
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
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  quickActions: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  quickActionsContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  quickActionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  quickActionText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  selectedCount: {
    backgroundColor: '#dbeafe',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  selectedCountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#457B9D',
    textAlign: 'center',
  },
  optimizedRoute: {
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  routeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginLeft: 8,
  },
  routeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#457B9D',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  routeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButtonHalf: {
    flex: 1,
  },
  viewMapButton: {
    backgroundColor: '#457B9D',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewMapButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  shareButton: {
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  eventWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
  },
  checkbox: {
    padding: 16,
  },
  eventCardWrapper: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#6b7280',
  },
  footer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  optimizeButton: {
    backgroundColor: '#457B9D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  optimizeButtonDisabled: {
    opacity: 0.6,
  },
  optimizeButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  conflictWarning: {
    flexDirection: 'row',
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    margin: 16,
    padding: 12,
    borderRadius: 8,
  },
  conflictWarningContent: {
    flex: 1,
    marginLeft: 12,
  },
  conflictWarningText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 4,
  },
  resolveConflictText: {
    fontSize: 14,
    color: '#d97706',
    fontWeight: '600',
  },
});
