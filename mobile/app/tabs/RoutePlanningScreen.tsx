import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEvents } from '../../hooks/useEvents';
import { apiService } from '../../services/api';
import EventCard from '../../components/EventCard';
import { Event, StripZone } from '../../types';
import { zoneNames, zoneColors } from '../../constants/colors';
import { detectConflicts } from '../../utils/routeOptimizer';
import { shareRoute } from '../../utils/shareRoute';
import { analytics } from '../../services/analytics';
import LoadingSpinner from '../../components/LoadingSpinner';
import { MainTabParamList } from '../../types/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { useColorScheme } from 'react-native';
import { isSameDay, isTomorrow, startOfDay, endOfDay } from 'date-fns';
import { selectSmartRoute, SmartRouteResult } from '../../utils/smartRouteSelector';
import AnimatedModal from '../../components/AnimatedModal';
import { saveRouteEventIds } from '../../utils/routeStorage';
import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';

type TabNavigationProp = BottomTabNavigationProp<MainTabParamList>;

type GroupingMode = 'none' | 'time' | 'zone';
type FilterDate = 'all' | 'today' | 'tomorrow';

interface GroupedEvents {
  title: string;
  events: Event[];
}

export default function RoutePlanningScreen() {
  const tabNavigation = useNavigation<TabNavigationProp>();
  const route = useRoute();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const systemColorScheme = useColorScheme();
  const { events } = useEvents({ autoSync: true });
  const { user } = useAuth();
  const { scheduleEventNotifications, cancelAllNotifications } = useNotifications();
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set());
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedRoute, setOptimizedRoute] = useState<any>(null);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickSelect, setShowQuickSelect] = useState(false);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<StripZone | 'all'>('all');
  const [selectedDate, setSelectedDate] = useState<FilterDate>('all');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('none');
  
  // Smart Route state
  const [showSmartRouteMenu, setShowSmartRouteMenu] = useState(false);
  const [isSmartRouting, setIsSmartRouting] = useState(false);
  const [smartRouteResult, setSmartRouteResult] = useState<SmartRouteResult | null>(null);
  const [showSmartRouteSuggestions, setShowSmartRouteSuggestions] = useState(false);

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

  // Save route event IDs to storage whenever selection changes
  useEffect(() => {
    saveRouteEventIds(Array.from(selectedEventIds));
  }, [selectedEventIds]);

  // Schedule notifications for route events when selection changes
  useEffect(() => {
    const scheduleNotificationsForRoute = async () => {
      if (selectedEventIds.size === 0) {
        // Cancel all notifications if route is empty
        try {
          await cancelAllNotifications();
        } catch (error) {
          console.error('Error canceling notifications:', error);
        }
        return;
      }

      // Get route events that are in the future
      const routeEvents = events.filter(
        (e) => selectedEventIds.has(e.id) && new Date(e.startTime) > new Date()
      );

      if (routeEvents.length > 0) {
        try {
          // Cancel all existing notifications first to avoid duplicates
          await cancelAllNotifications();
          // Schedule notifications for route events
          await scheduleEventNotifications(routeEvents);
          console.log(`Scheduled notifications for ${routeEvents.length} route events`);
        } catch (error) {
          console.error('Error scheduling notifications:', error);
        }
      }
    };

    // Only schedule if we have events loaded
    if (events.length > 0) {
      scheduleNotificationsForRoute();
    }
  }, [selectedEventIds, events, scheduleEventNotifications, cancelAllNotifications]);

  // Filter and group events
  const filteredAndGroupedEvents = useMemo(() => {
    let filtered = events;

    // Filter out past events (endTime < now)
    const now = new Date();
    filtered = filtered.filter((e) => {
      const endTime = e.endTime instanceof Date ? e.endTime : new Date(e.endTime);
      return endTime >= now;
    });

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(query) ||
          e.location.toLowerCase().includes(query) ||
          e.description.toLowerCase().includes(query)
      );
    }

    // Zone filter
    if (selectedZone !== 'all') {
      filtered = filtered.filter((e) => e.zone === selectedZone);
    }

    // Date filter
    if (selectedDate === 'today') {
      const today = new Date();
      filtered = filtered.filter((e) => isSameDay(new Date(e.startTime), today));
    } else if (selectedDate === 'tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      filtered = filtered.filter((e) => isSameDay(new Date(e.startTime), tomorrow));
    }

    // Starred filter
    if (showStarredOnly) {
      filtered = filtered.filter((e) => e.starred);
    }

    // Sort: starred first, then by start time
    filtered.sort((a, b) => {
      if (a.starred && !b.starred) return -1;
      if (!a.starred && b.starred) return 1;
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });

    // Group events
    if (groupingMode === 'time') {
      const groups: GroupedEvents[] = [];
      const morning: Event[] = [];
      const afternoon: Event[] = [];
      const evening: Event[] = [];
      const night: Event[] = [];

      filtered.forEach((event) => {
        const hour = new Date(event.startTime).getHours();
        if (hour >= 6 && hour < 12) morning.push(event);
        else if (hour >= 12 && hour < 17) afternoon.push(event);
        else if (hour >= 17 && hour < 22) evening.push(event);
        else night.push(event);
      });

      if (morning.length > 0) groups.push({ title: 'Morning (6am - 12pm)', events: morning });
      if (afternoon.length > 0) groups.push({ title: 'Afternoon (12pm - 5pm)', events: afternoon });
      if (evening.length > 0) groups.push({ title: 'Evening (5pm - 10pm)', events: evening });
      if (night.length > 0) groups.push({ title: 'Night (10pm - 6am)', events: night });

      return groups;
    } else if (groupingMode === 'zone') {
      const groups: GroupedEvents[] = [];
      const zoneMap = new Map<StripZone, Event[]>();

      filtered.forEach((event) => {
        if (!zoneMap.has(event.zone)) {
          zoneMap.set(event.zone, []);
        }
        zoneMap.get(event.zone)!.push(event);
      });

      zoneMap.forEach((zoneEvents, zone) => {
        groups.push({ title: zoneNames[zone] || zone, events: zoneEvents });
      });

      return groups.sort((a, b) => a.title.localeCompare(b.title));
    }

    return [{ title: 'All Events', events: filtered }];
  }, [events, searchQuery, selectedZone, selectedDate, showStarredOnly, groupingMode]);

  const toggleEventSelection = (eventId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
    const newSelection = new Set(selectedEventIds);
    if (newSelection.has(eventId)) {
      newSelection.delete(eventId);
    } else {
      newSelection.add(eventId);
    }
    setSelectedEventIds(newSelection);
    setOptimizedRoute(null);
    setSmartRouteResult(null);
  };

  const handleSelectAll = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const allEventIds = new Set<string>();
    filteredAndGroupedEvents.forEach((group) => {
      group.events.forEach((event) => allEventIds.add(event.id));
    });
    setSelectedEventIds(allEventIds);
  };

  const handleDeselectAll = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedEventIds(new Set());
  };

  const handleQuickSelect = (zone: StripZone) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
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

  const handleSmartRoute = async (mode: 'auto-select' | 'suggest') => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setIsSmartRouting(true);
    setShowSmartRouteMenu(false);
    
    try {
      const result = selectSmartRoute(events, {
        minStayMinutes: 15,
        prioritizeStarred: true,
        mode,
      });

      setSmartRouteResult(result);

      if (mode === 'auto-select') {
        // Auto-select the suggested events
        const newSelection = new Set(selectedEventIds);
        result.selectedEvents.forEach((event) => {
          newSelection.add(event.id);
        });
        setSelectedEventIds(newSelection);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        showToast(
          `Selected ${result.selectedEvents.length} events for smart route`,
          'success',
          4000
        );
      } else {
        // Show suggestions for user review
        setShowSmartRouteSuggestions(true);
        if (Platform.OS !== 'web') {
          Haptics.selectionAsync();
        }
        showToast('Smart route suggestions ready', 'info');
      }
    } catch (error: any) {
      console.error('Smart Route error:', error);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      showToast(error.message || 'Failed to generate smart route', 'error');
    } finally {
      setIsSmartRouting(false);
    }
  };

  const handleApplySmartRouteSuggestions = () => {
    if (!smartRouteResult) return;
    
    const newSelection = new Set(selectedEventIds);
    smartRouteResult.selectedEvents.forEach((event) => {
      newSelection.add(event.id);
    });
    smartRouteResult.suggestedEvents.forEach((event) => {
      newSelection.add(event.id);
    });
    setSelectedEventIds(newSelection);
    setShowSmartRouteSuggestions(false);
    setSmartRouteResult(null);
  };

  const handleOptimize = async () => {
    if (selectedEventIds.size === 0) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setIsOptimizing(true);
    try {
      const result = await apiService.optimizeRoute(Array.from(selectedEventIds));
      
      // Validate result
      if (!result || !result.events || !Array.isArray(result.events)) {
        throw new Error('Invalid route optimization result');
      }
      
      setOptimizedRoute(result);
      
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      
      const savings = result.efficiencySavings || 0;
      const savingsText = savings > 0 ? ` (saves ${Math.round(savings)} min)` : '';
      showToast(`Route optimized${savingsText}`, 'success', 4000);
      
      // Track analytics
      analytics.trackRouteOptimization(
        selectedEventIds.size,
        result.efficiencySavings || 0,
        result.totalDistance || 0
      );
    } catch (error: any) {
      console.error('Route optimization error:', error);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      showToast(error.message || 'Failed to optimize route', 'error');
    } finally {
      setIsOptimizing(false);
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

  const selectedEvents = events.filter((e) => selectedEventIds.has(e.id));

  // Render event item
  const renderEventItem = ({ item: event }: { item: Event }) => {
    const isSelected = selectedEventIds.has(event.id);
    return (
      <View style={styles.eventRow}>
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
  };

  // Render group header
  const renderGroupHeader = (group: GroupedEvents) => (
    <View style={styles.groupHeader}>
      <Text style={[styles.groupHeaderText, dynamicStyles.groupHeaderText]}>
        {group.title} ({group.events.length})
      </Text>
    </View>
  );

  // Render list item (group or event)
  const renderListItem = ({ item }: { item: GroupedEvents | Event }) => {
    if ('events' in item) {
      // It's a group
      return (
        <View>
          {renderGroupHeader(item)}
          {item.events.map((event) => (
            <View key={event.id}>{renderEventItem({ item: event })}</View>
          ))}
        </View>
      );
    } else {
      // It's a single event
      return renderEventItem({ item });
    }
  };

  const allFilteredEventIds = useMemo(() => {
    const ids = new Set<string>();
    filteredAndGroupedEvents.forEach((group) => {
      group.events.forEach((event) => ids.add(event.id));
    });
    return ids;
  }, [filteredAndGroupedEvents]);

  const allFilteredSelected = useMemo(() => {
    if (allFilteredEventIds.size === 0) return false;
    return Array.from(allFilteredEventIds).every((id) => selectedEventIds.has(id));
  }, [allFilteredEventIds, selectedEventIds]);

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header */}
      <View style={[styles.header, dynamicStyles.header]}>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Plan Your Route</Text>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBar, dynamicStyles.searchBar]}>
        <Ionicons name="search-outline" size={20} color={isDark ? '#9ca3af' : '#6b7280'} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, dynamicStyles.searchInput]}
          placeholder="Search events..."
          placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={isDark ? '#9ca3af' : '#6b7280'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll}>
          {/* Zone Filter */}
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedZone !== 'all' && styles.filterChipActive,
              dynamicStyles.filterChip,
            ]}
            onPress={() => setSelectedZone(selectedZone === 'all' ? 'north' : 'all')}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedZone !== 'all' && styles.filterChipTextActive,
                dynamicStyles.filterChipText,
              ]}
            >
              {selectedZone === 'all' ? 'All Zones' : zoneNames[selectedZone]}
            </Text>
          </TouchableOpacity>

          {/* Date Filter */}
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedDate !== 'all' && styles.filterChipActive,
              dynamicStyles.filterChip,
            ]}
            onPress={() => {
              if (selectedDate === 'all') setSelectedDate('today');
              else if (selectedDate === 'today') setSelectedDate('tomorrow');
              else setSelectedDate('all');
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedDate !== 'all' && styles.filterChipTextActive,
                dynamicStyles.filterChipText,
              ]}
            >
              {selectedDate === 'all' ? 'All Dates' : selectedDate === 'today' ? 'Today' : 'Tomorrow'}
            </Text>
          </TouchableOpacity>

          {/* Starred Filter */}
          <TouchableOpacity
            style={[
              styles.filterChip,
              showStarredOnly && styles.filterChipActive,
              dynamicStyles.filterChip,
            ]}
            onPress={() => setShowStarredOnly(!showStarredOnly)}
          >
            <Ionicons
              name={showStarredOnly ? 'star' : 'star-outline'}
              size={16}
              color={showStarredOnly ? '#fbbf24' : (isDark ? '#9ca3af' : '#6b7280')}
            />
            <Text
              style={[
                styles.filterChipText,
                showStarredOnly && styles.filterChipTextActive,
                dynamicStyles.filterChipText,
              ]}
            >
              Starred
            </Text>
          </TouchableOpacity>

          {/* Grouping Toggle */}
          <TouchableOpacity
            style={[
              styles.filterChip,
              groupingMode !== 'none' && styles.filterChipActive,
              dynamicStyles.filterChip,
            ]}
            onPress={() => {
              if (groupingMode === 'none') setGroupingMode('time');
              else if (groupingMode === 'time') setGroupingMode('zone');
              else setGroupingMode('none');
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                groupingMode !== 'none' && styles.filterChipTextActive,
                dynamicStyles.filterChipText,
              ]}
            >
              {groupingMode === 'none' ? 'Group: None' : groupingMode === 'time' ? 'Group: Time' : 'Group: Zone'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Smart Route Button */}
      <View style={styles.smartRouteSection}>
        <TouchableOpacity
          style={[styles.smartRouteButton, isSmartRouting && styles.smartRouteButtonDisabled]}
          onPress={() => setShowSmartRouteMenu(true)}
          disabled={isSmartRouting}
        >
          {isSmartRouting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Ionicons name="sparkles" size={20} color="#ffffff" />
              <Text style={styles.smartRouteButtonText}>Smart Route</Text>
              <Ionicons name="chevron-down" size={16} color="#ffffff" />
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Selection Counter and Actions */}
      <View style={styles.selectionBar}>
        <Text style={[styles.selectionCounterText, dynamicStyles.selectionCounterText]}>
          {selectedEventIds.size} {selectedEventIds.size === 1 ? 'event' : 'events'} selected
        </Text>
        {allFilteredEventIds.size > 0 && (
          <View style={styles.selectionActions}>
            {allFilteredSelected ? (
              <TouchableOpacity onPress={handleDeselectAll}>
                <Text style={[styles.selectAllText, dynamicStyles.selectAllText]}>Deselect All</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSelectAll}>
                <Text style={[styles.selectAllText, dynamicStyles.selectAllText]}>Select All</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Conflict Warning */}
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
          </View>
        </View>
      )}

      {/* Events List with Virtual Scrolling */}
      <FlatList
        data={groupingMode === 'none' 
          ? filteredAndGroupedEvents[0]?.events || []
          : filteredAndGroupedEvents}
        keyExtractor={(item, index) => {
          if ('events' in item) {
            return `group-${item.title}-${index}`;
          }
          return item.id;
        }}
        renderItem={renderListItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons 
              name={searchQuery.trim().length > 0 ? "search-outline" : "calendar-outline"} 
              size={64} 
              color={isDark ? '#6b7280' : '#9ca3af'} 
              style={styles.emptyIcon} 
            />
            <Text style={[styles.emptyText, dynamicStyles.emptyText]}>
              {searchQuery.trim().length > 0 ? 'No events found' : 'No events available'}
            </Text>
            <Text style={[styles.emptySubtext, dynamicStyles.emptySubtext]}>
              {searchQuery.trim().length > 0 
                ? `No events match "${searchQuery}". Try different search terms or adjust filters.`
                : 'Try adjusting your filters or select events from the Events tab'}
            </Text>
          </View>
        }
        ListFooterComponent={
          selectedEventIds.size > 0 ? (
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
          ) : null
        }
      />

      {/* Smart Route Menu Modal */}
      <AnimatedModal
        visible={showSmartRouteMenu}
        onClose={() => setShowSmartRouteMenu(false)}
        animationType="scale"
      >
        <View style={[styles.modalContent, dynamicStyles.modalContent]}>
          <TouchableOpacity
            style={styles.modalMenuItem}
            onPress={() => handleSmartRoute('auto-select')}
          >
            <Ionicons name="flash" size={20} color="#2563eb" />
            <Text style={[styles.modalMenuItemText, dynamicStyles.modalMenuItemText]}>Auto-Select Events</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.modalMenuItem}
            onPress={() => handleSmartRoute('suggest')}
          >
            <Ionicons name="bulb" size={20} color="#2563eb" />
            <Text style={[styles.modalMenuItemText, dynamicStyles.modalMenuItemText]}>Suggest Events</Text>
          </TouchableOpacity>
        </View>
      </AnimatedModal>

      {/* Smart Route Suggestions Modal */}
      <AnimatedModal
        visible={showSmartRouteSuggestions}
        onClose={() => setShowSmartRouteSuggestions(false)}
        animationType="slide"
        slideFromBottom={true}
        contentStyle={[styles.suggestionsModalContent, dynamicStyles.modalContent]}
      >
        <View>
            <View style={styles.suggestionsModalHeader}>
              <Text style={[styles.suggestionsModalTitle, dynamicStyles.modalMenuItemText]}>Smart Route Suggestions</Text>
              <TouchableOpacity onPress={() => setShowSmartRouteSuggestions(false)}>
                <Ionicons name="close" size={24} color={isDark ? '#d1d5db' : '#374151'} />
              </TouchableOpacity>
            </View>
            
            {smartRouteResult && (
              <>
                <Text style={[styles.suggestionsSectionTitle, dynamicStyles.selectAllText]}>
                  Selected ({smartRouteResult.selectedEvents.length})
                </Text>
                <FlatList
                  data={smartRouteResult.selectedEvents}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <View style={styles.suggestionItem}>
                      <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                      <Text style={[styles.suggestionItemText, dynamicStyles.modalMenuItemText]}>{item.title}</Text>
                    </View>
                  )}
                />
                
                {smartRouteResult.suggestedEvents.length > 0 && (
                  <>
                    <Text style={[styles.suggestionsSectionTitle, dynamicStyles.selectAllText]}>
                      Suggested ({smartRouteResult.suggestedEvents.length})
                    </Text>
                    <FlatList
                      data={smartRouteResult.suggestedEvents}
                      keyExtractor={(item) => item.id}
                      renderItem={({ item }) => (
                        <View style={styles.suggestionItem}>
                          <Ionicons name="bulb" size={20} color="#f59e0b" />
                          <Text style={[styles.suggestionItemText, dynamicStyles.modalMenuItemText]}>{item.title}</Text>
                        </View>
                      )}
                    />
                  </>
                )}
                
                <TouchableOpacity
                  style={styles.applySuggestionsButton}
                  onPress={handleApplySmartRouteSuggestions}
                >
                  <Text style={styles.applySuggestionsButtonText}>Apply Suggestions</Text>
                </TouchableOpacity>
              </>
            )}
        </View>
      </AnimatedModal>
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
    searchBar: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    searchInput: {
      color: isDark ? '#ffffff' : '#111827',
    },
    filterChip: {
      backgroundColor: isDark ? '#1f2937' : '#ffffff',
      borderColor: isDark ? '#374151' : '#d1d5db',
    },
    filterChipText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    selectionCounterText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    selectAllText: {
      color: isDark ? '#60a5fa' : '#2563eb',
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
    groupHeaderText: {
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
    modalContent: {
      backgroundColor: isDark ? '#1f2937' : '#ffffff',
    },
    modalMenuItemText: {
      color: isDark ? '#ffffff' : '#111827',
    },
    emptyText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    emptySubtext: {
      color: isDark ? '#9ca3af' : '#6b7280',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filtersContainer: {
    marginBottom: 8,
  },
  filtersScroll: {
    paddingHorizontal: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#2563eb',
  },
  smartRouteSection: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  smartRouteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  smartRouteButtonDisabled: {
    opacity: 0.6,
  },
  smartRouteButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  selectionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  selectionCounterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectionActions: {
    flexDirection: 'row',
    gap: 16,
  },
  selectAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  conflictWarning: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    marginHorizontal: 16,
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
  },
  listContent: {
    padding: 16,
    paddingBottom: 96,
  },
  groupHeader: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
  },
  groupHeaderText: {
    fontSize: 16,
    fontWeight: '600',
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
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    color: '#9ca3af',
    textAlign: 'center',
    paddingHorizontal: 16,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 12,
    padding: 16,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  modalMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  modalMenuItemText: {
    fontSize: 16,
    fontWeight: '500',
  },
  suggestionsModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  suggestionsModalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  suggestionsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  suggestionsModalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  suggestionsSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 12,
  },
  suggestionItemText: {
    fontSize: 14,
    flex: 1,
  },
  applySuggestionsButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  applySuggestionsButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
