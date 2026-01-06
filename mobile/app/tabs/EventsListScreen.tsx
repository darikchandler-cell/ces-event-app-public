import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import Animated, { useAnimatedStyle, withTiming, withDelay, withSpring } from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { format, isSameDay } from 'date-fns';
import { useEvents } from '../../hooks/useEvents';
import AnimatedEventCard from '../../components/AnimatedEventCard';
import EventCardSkeleton from '../../components/EventCardSkeleton';
import FilterButton from '../../components/FilterButton';
import { Event } from '../../types';
import { apiService } from '../../services/api';
import { useAnalytics } from '../../hooks/useAnalytics';
import { analytics } from '../../services/analytics';
import EventPreviewPopup from '../../components/EventPreviewPopup';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { useColorScheme } from 'react-native';
import { MainTabParamList, RootStackParamList } from '../../types/navigation';
import { getRecentSearches, saveRecentSearch } from '../../utils/recentSearches';
import { getRouteEventIds } from '../../utils/routeStorage';
import { useVisibilityAnimation, useFadeInAnimation, ANIMATION_DURATION } from '../../utils/animations';

type TabNavigationProp = BottomTabNavigationProp<MainTabParamList>;
type StackNavProp = StackNavigationProp<RootStackParamList>;

export default function EventsListScreen() {
  const tabNavigation = useNavigation<TabNavigationProp>();
  const stackNavigation = useNavigation<StackNavProp>();
  useAnalytics('EventsList');
  const [searchQuery, setSearchQuery] = useState('');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [showSkippedEvents, setShowSkippedEvents] = useState(true); // Default to true to show all events
  const [showTodayOnly, setShowTodayOnly] = useState(false);
  const [showRouteOnly, setShowRouteOnly] = useState(false);
  const [routeEventIds, setRouteEventIds] = useState<string[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<string[]>([]);
  const searchInputRef = useRef<TextInput>(null);
  const [previewEvent, setPreviewEvent] = useState<Event | null>(null);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);
  const skipEventDebounceRef = useRef<{ [key: string]: ReturnType<typeof setTimeout> }>({});
  const [currentTime, setCurrentTime] = useState(new Date());
  const { theme } = useTheme();
  const { showToast } = useToast();
  const systemColorScheme = useColorScheme();
  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = {
    emptyText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    emptySubtext: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
  };
  
  const { events, isLoading, isRefreshing, error, lastSync, isOffline, refresh } = useEvents({
    autoSync: true,
    filters: {
      search: searchQuery || undefined,
      includeSkipped: showSkippedEvents,
    },
  });

  // Load recent searches on mount
  useEffect(() => {
    loadRecentSearches();
  }, []);

  // Update current time every minute to trigger re-renders for expired events
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute
    
    return () => clearInterval(interval);
  }, []);

  // Load route event IDs on mount and when screen comes into focus
  useEffect(() => {
    loadRouteEventIds();
    
    // Refresh route event IDs when screen comes into focus
    const unsubscribe = tabNavigation.addListener('focus', () => {
      loadRouteEventIds();
    });
    
    return unsubscribe;
  }, [tabNavigation]);

  const loadRouteEventIds = async () => {
    const ids = await getRouteEventIds();
    setRouteEventIds(ids);
  };

  // Generate autocomplete suggestions based on events
  useEffect(() => {
    if (searchQuery.trim().length > 0 && isSearchFocused) {
      const query = searchQuery.toLowerCase().trim();
      const suggestions = new Set<string>();
      
      events.forEach(event => {
        // Match title
        if (event.title.toLowerCase().includes(query)) {
          suggestions.add(event.title);
        }
        // Match location
        if (event.location.toLowerCase().includes(query)) {
          suggestions.add(event.location);
        }
        // Match description keywords
        if (event.description && event.description.toLowerCase().includes(query)) {
          // Extract relevant words from description
          const words = event.description.toLowerCase().split(/\s+/);
          words.forEach(word => {
            if (word.includes(query) && word.length > query.length) {
              suggestions.add(word);
            }
          });
        }
      });
      
      // Convert to array and limit to 5
      const suggestionsArray = Array.from(suggestions).slice(0, 5);
      setAutocompleteSuggestions(suggestionsArray);
    } else {
      setAutocompleteSuggestions([]);
    }
  }, [searchQuery, events, isSearchFocused]);

  const loadRecentSearches = async () => {
    const searches = await getRecentSearches();
    setRecentSearches(searches);
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  const handleSearchFocus = () => {
    setIsSearchFocused(true);
    loadRecentSearches();
  };

  const handleSearchBlur = () => {
    // Close dropdown when input loses focus
    // The onPressIn handlers on suggestions will refocus to prevent premature closing
    setIsSearchFocused(false);
  };

  const handleSelectSuggestion = async (suggestion: string) => {
    setSearchQuery(suggestion);
    setIsSearchFocused(false);
    searchInputRef.current?.blur();
    await saveRecentSearch(suggestion);
    loadRecentSearches();
  };

  const handleSelectRecentSearch = async (query: string) => {
    setSearchQuery(query);
    setIsSearchFocused(false);
    searchInputRef.current?.blur();
    await saveRecentSearch(query);
    loadRecentSearches();
  };

  const handleSearchSubmit = async () => {
    if (searchQuery.trim().length > 0) {
      await saveRecentSearch(searchQuery);
      loadRecentSearches();
      setIsSearchFocused(false);
      searchInputRef.current?.blur();
    }
  };

  // Filter events based on active filters
  let filteredEvents = events;

  // CRITICAL FIX: Deduplicate events by ID first to prevent duplicates
  // This prevents issues when skipping events causes refresh() to be called multiple times
  const uniqueEventsMap = new Map<string, Event>();
  filteredEvents.forEach(event => {
    if (!uniqueEventsMap.has(event.id)) {
      uniqueEventsMap.set(event.id, event);
    }
  });
  filteredEvents = Array.from(uniqueEventsMap.values());

  // Filter out past events (endTime < now)
  // Use currentTime state which updates every minute to automatically remove expired events
  filteredEvents = filteredEvents.filter(event => {
    const endTime = event.endTime instanceof Date ? event.endTime : new Date(event.endTime);
    return endTime >= currentTime;
  });

  // Apply starred filter
  if (showStarredOnly) {
    filteredEvents = filteredEvents.filter(event => event.starred);
  }

  // Apply today filter - show only today's events
  if (showTodayOnly) {
    filteredEvents = filteredEvents.filter(event => isSameDay(new Date(event.startTime), currentTime));
  }

  // Apply route filter - show only events in the current route
  if (showRouteOnly) {
    filteredEvents = filteredEvents.filter(event => routeEventIds.includes(event.id));
  }

  // Always sort by start time (chronological order)
  filteredEvents = [...filteredEvents].sort((a, b) => 
    new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const handleEventPress = (event: Event) => {
    setPreviewEvent(event);
    setShowPreviewPopup(true);
  };

  const handleViewEvent = (event: Event) => {
    analytics.trackEventInteraction(event.id, 'view');
    stackNavigation.navigate('EventDetail', { event });
  };

  const handleSkipEvent = async (eventId: string) => {
    // Clear any existing debounce timer for this event
    if (skipEventDebounceRef.current[eventId]) {
      clearTimeout(skipEventDebounceRef.current[eventId]);
    }
    
    // Debounce skip event to prevent multiple rapid calls
    skipEventDebounceRef.current[eventId] = setTimeout(async () => {
      try {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
        await apiService.skipEvent(eventId);
        analytics.trackEventInteraction(eventId, 'skip');
        showToast('Event skipped', 'success');
        
        // CRITICAL FIX: Only refresh if not already refreshing to prevent race conditions
        // This prevents duplicate events and filter issues when skipping events
        if (!isRefreshing) {
          refresh();
        } else {
          // If already refreshing, wait a bit then refresh again to ensure we get the updated state
          setTimeout(() => {
            if (!isRefreshing) {
              refresh();
            }
          }, 500);
        }
      } catch (error) {
        console.error('Error skipping event:', error);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        showToast('Failed to skip event', 'error');
      } finally {
        // Clean up debounce timer
        delete skipEventDebounceRef.current[eventId];
      }
    }, 300);
  };

  const handleAddToRoute = (eventId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    analytics.trackEventInteraction(eventId, 'add_to_route');
    showToast('Added to route', 'success');
    // Navigate to route planning with event pre-selected
    tabNavigation.navigate('Plan', { selectedEventId: eventId });
  };

  const handleToggleStar = async (eventId: string, currentStarred: boolean) => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.selectionAsync();
      }
      if (currentStarred) {
        await apiService.unstarEvent(eventId);
        showToast('Removed from favorites', 'info');
      } else {
        await apiService.starEvent(eventId);
        showToast('Added to favorites', 'success');
      }
      refresh();
    } catch (error) {
      console.error('Error toggling star:', error);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      showToast('Failed to update favorite', 'error');
    }
  };

  const renderHeader = () => (
    <View style={styles.header}>
      {/* Top Row: Logo, Search, and existing filters */}
      <View style={styles.headerTopRow}>
        {/* CB Bible Icon on the left */}
        <View style={styles.logoContainer}>
          <Image 
            source={require('../../assets/icon.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        
        {/* Search Bar */}
        <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={20} color="#6b7280" style={styles.searchIcon} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search events..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={handleSearchChange}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color="#6b7280" />
            </TouchableOpacity>
          )}
        </View>
        
        {/* Recent Searches / Autocomplete Dropdown */}
        <AnimatedSuggestionsDropdown visible={isSearchFocused}>
          {searchQuery.trim().length === 0 ? (
            // Show recent searches when no query
            recentSearches.length > 0 ? (
              <View style={styles.suggestionsList}>
                <View style={styles.suggestionsHeader}>
                  <Text style={styles.suggestionsHeaderText}>Recent Searches</Text>
                </View>
                {recentSearches.map((query, index) => (
                  <AnimatedSuggestionItem key={index} index={index}>
                    <TouchableOpacity
                      style={styles.suggestionItem}
                      onPressIn={() => {
                        // Prevent blur when pressing
                        searchInputRef.current?.focus();
                      }}
                      onPress={() => handleSelectRecentSearch(query)}
                    >
                      <Ionicons name="time-outline" size={18} color="#6b7280" style={styles.suggestionIcon} />
                      <Text style={styles.suggestionText}>{query}</Text>
                    </TouchableOpacity>
                  </AnimatedSuggestionItem>
                ))}
              </View>
            ) : null
          ) : (
            // Show autocomplete suggestions when typing
            autocompleteSuggestions.length > 0 && (
              <View style={styles.suggestionsList}>
                <View style={styles.suggestionsHeader}>
                  <Text style={styles.suggestionsHeaderText}>Suggestions</Text>
                </View>
                {autocompleteSuggestions.map((suggestion, index) => (
                  <AnimatedSuggestionItem key={index} index={index}>
                    <TouchableOpacity
                      style={styles.suggestionItem}
                      onPressIn={() => {
                        // Prevent blur when pressing
                        searchInputRef.current?.focus();
                      }}
                      onPress={() => handleSelectSuggestion(suggestion)}
                    >
                      <Ionicons name="search-outline" size={18} color="#6b7280" style={styles.suggestionIcon} />
                      <Text style={styles.suggestionText}>{suggestion}</Text>
                    </TouchableOpacity>
                  </AnimatedSuggestionItem>
                ))}
              </View>
            )
          )}
        </AnimatedSuggestionsDropdown>
        </View>
      </View>
      
      {/* Filter Buttons Row */}
      <Animated.View style={styles.filtersRow}>
        <FilterButton
          label="Priority"
          active={showStarredOnly}
          onPress={() => setShowStarredOnly(!showStarredOnly)}
          icon={showStarredOnly ? "star" : "star-outline"}
          activeIconColor="#fbbf24"
        />
        <FilterButton
          label="Today"
          active={showTodayOnly}
          onPress={() => {
            setShowTodayOnly(!showTodayOnly);
            // Disable route filter when today is selected
            if (!showTodayOnly) {
              setShowRouteOnly(false);
            }
          }}
          icon="calendar-outline"
          activeIconColor="#3b82f6"
        />
        <FilterButton
          label="Route"
          active={showRouteOnly}
          onPress={() => {
            setShowRouteOnly(!showRouteOnly);
            // Disable today filter when route is selected
            if (!showRouteOnly) {
              setShowTodayOnly(false);
            }
          }}
          icon="map-outline"
          activeIconColor="#3b82f6"
        />
        <FilterButton
          label="Skipped"
          active={showSkippedEvents}
          onPress={() => setShowSkippedEvents(!showSkippedEvents)}
          icon={showSkippedEvents ? "eye" : "eye-off-outline"}
          activeIconColor="#3b82f6"
        />
      </Animated.View>
    </View>
  );

  const renderOfflineBanner = () => {
    if (!isOffline) return null;

    return (
      <View style={styles.offlineBanner}>
        <Ionicons name="cloud-offline-outline" size={20} color="#ea580c" style={styles.offlineIcon} />
        <View style={styles.offlineContent}>
          <Text style={styles.offlineTitle}>Offline - Showing cached events</Text>
          {lastSync && (
            <Text style={styles.offlineSubtitle}>
              Last updated: {format(lastSync, 'h:mm a')}
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderEmpty = () => {
    let icon = 'calendar-outline';
    let title = 'No upcoming events';
    let subtitle = 'Pull down to refresh';
    let actionButton = null;

    if (showStarredOnly) {
      icon = 'star-outline';
      title = 'No starred events';
      subtitle = 'Star events to see them here';
    } else if (showTodayOnly) {
      icon = 'today-outline';
      title = 'No events today';
      subtitle = 'Check back tomorrow or view all events';
    } else if (showRouteOnly) {
      icon = 'map-outline';
      title = 'No events in route';
      subtitle = 'Add events to your route to see them here';
    } else if (searchQuery.trim().length > 0) {
      icon = 'search-outline';
      title = 'No events found';
      subtitle = `No events match "${searchQuery}"`;
    } else if (isOffline) {
      icon = 'cloud-offline-outline';
      title = 'No cached events';
      subtitle = 'Connect to internet and pull down to refresh';
    }

    return (
      <AnimatedEmptyState>
        <View style={styles.emptyContainer}>
          <Ionicons name={icon as any} size={64} color={isDark ? '#6b7280' : '#9ca3af'} style={styles.emptyIcon} />
          <Text style={[styles.emptyText, dynamicStyles.emptyText]}>{title}</Text>
          <Text style={[styles.emptySubtext, dynamicStyles.emptySubtext]}>{subtitle}</Text>
          {actionButton}
        </View>
      </AnimatedEmptyState>
    );
  };

  // Show skeleton loaders while loading initial data
  if (isLoading && events.length === 0) {
    return (
      <View style={styles.container}>
        {renderHeader()}
        <FlatList
          data={[1, 2, 3, 4, 5]} // Show 5 skeleton cards
          keyExtractor={(item) => `skeleton-${item}`}
          renderItem={({ index }) => <EventCardSkeleton index={index} />}
          contentContainerStyle={styles.listContent}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <Animated.View style={{ flex: 1 }}>
        <FlatList
          data={filteredEvents}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <AnimatedEventCard
              event={item}
              index={index}
              onPress={() => handleEventPress(item)}
              onSkip={() => handleSkipEvent(item.id)}
              onAddToRoute={() => handleAddToRoute(item.id)}
              onStar={() => handleToggleStar(item.id, item.starred || false)}
              showActions={true}
            />
          )}
        ListHeaderComponent={
          <View>
            {renderOfflineBanner()}
            {filteredEvents.length > 0 && (
              <View style={styles.listHeader}>
                <Text style={styles.eventCount}>
                  {filteredEvents.length} {
                    showStarredOnly ? 'priority' : 
                    showTodayOnly ? 'today' : 
                    showRouteOnly ? 'route' : 
                    ''
                  } event{filteredEvents.length !== 1 ? 's' : ''}
                </Text>
                <TouchableOpacity onPress={refresh} disabled={isRefreshing}>
                  <Ionicons 
                    name="refresh" 
                    size={16} 
                    color="#3b82f6" 
                    style={isRefreshing ? { transform: [{ rotate: '180deg' }] } : undefined}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor="#3b82f6"
          />
        }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </Animated.View>

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      <EventPreviewPopup
        event={previewEvent}
        visible={showPreviewPopup}
        onClose={() => {
          setShowPreviewPopup(false);
          setPreviewEvent(null);
        }}
        onView={() => {
          if (previewEvent) {
            handleViewEvent(previewEvent);
          }
        }}
        isDark={isDark}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'column',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    gap: 8,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  headerTitle: {
    fontSize: 20, // text-xl in Figma
    fontWeight: '600', // font-semibold in Figma
    color: '#111827', // text-gray-900 in Figma
  },
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  searchBarContainer: {
    flex: 1,
    position: 'relative',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    minHeight: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    paddingVertical: 8,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  starFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  starFilterButtonActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  starFilterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  starFilterTextActive: {
    color: '#92400e',
  },
  offlineBanner: {
    flexDirection: 'row',
    backgroundColor: '#fff7ed', // bg-orange-50 in Figma
    borderWidth: 1,
    borderColor: '#fed7aa', // border-orange-200 in Figma
    padding: 12, // p-3 in Figma
    marginHorizontal: 16, // mx-4 in Figma
    marginTop: 16, // mt-4 in Figma
    borderRadius: 8, // rounded-lg in Figma
    alignItems: 'flex-start',
    gap: 12, // gap-3 in Figma
  },
  offlineIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  offlineContent: {
    flex: 1,
  },
  offlineTitle: {
    fontSize: 14, // text-sm in Figma
    fontWeight: '600', // font-medium in Figma
    color: '#9a3412', // text-orange-800 in Figma
  },
  offlineSubtitle: {
    fontSize: 12, // text-xs in Figma
    color: '#c2410c', // text-orange-600 in Figma
    marginTop: 4, // mt-1 in Figma
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  eventCount: {
    fontSize: 14, // text-sm in Figma
    color: '#6b7280', // text-gray-600 in Figma
  },
  listContent: {
    paddingVertical: 8,
    paddingBottom: 16,
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorBanner: {
    backgroundColor: '#fee2e2',
    padding: 12,
    margin: 16,
    borderRadius: 8,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
    maxHeight: 300,
  },
  suggestionsList: {
    paddingVertical: 4,
  },
  suggestionsHeader: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  suggestionsHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f9fafb',
  },
  suggestionIcon: {
    marginRight: 12,
  },
  suggestionText: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },
});

// Animated suggestions dropdown component
function AnimatedSuggestionsDropdown({ visible, children }: { visible: boolean; children: React.ReactNode }) {
  const animatedStyle = useVisibilityAnimation(visible, 'up', 10);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.suggestionsContainer, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

// Animated suggestion item with stagger effect
function AnimatedSuggestionItem({ index, children }: { index: number; children: React.ReactNode }) {
  const animatedStyle = useAnimatedStyle(() => {
    const delay = index * 30;
    return {
      opacity: withDelay(
        delay,
        withTiming(1, {
          duration: ANIMATION_DURATION.NORMAL,
        })
      ),
      transform: [
        {
          translateY: withDelay(
            delay,
            withSpring(0, {
              damping: 15,
              stiffness: 150,
            })
          ),
        },
      ],
    };
  });

  return (
    <Animated.View style={[{ opacity: 0, transform: [{ translateY: 10 }] }, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

// Animated empty state component
function AnimatedEmptyState({ children }: { children: React.ReactNode }) {
  const animatedStyle = useFadeInAnimation(0, ANIMATION_DURATION.NORMAL);

  return (
    <Animated.View style={animatedStyle}>
      {children}
    </Animated.View>
  );
}

