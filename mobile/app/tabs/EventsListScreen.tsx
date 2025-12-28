import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useEvents } from '../../hooks/useEvents';
import EventCard from '../../components/EventCard';
import { Event } from '../../types';
import { apiService } from '../../services/api';
import { useAnalytics } from '../../hooks/useAnalytics';
import { analytics } from '../../services/analytics';
import { MainTabParamList, RootStackParamList } from '../../types/navigation';

type TabNavigationProp = BottomTabNavigationProp<MainTabParamList>;
type StackNavProp = StackNavigationProp<RootStackParamList>;

export default function EventsListScreen() {
  const tabNavigation = useNavigation<TabNavigationProp>();
  const stackNavigation = useNavigation<StackNavProp>();
  useAnalytics('EventsList');
  const { events, isLoading, isRefreshing, error, lastSync, isOffline, refresh } = useEvents({
    autoSync: true,
  });

  const handleEventPress = (event: Event) => {
    analytics.trackEventInteraction(event.id, 'view');
    stackNavigation.navigate('EventDetail', { event });
  };

  const handleSkipEvent = async (eventId: string) => {
    try {
      await apiService.skipEvent(eventId);
      analytics.trackEventInteraction(eventId, 'skip');
      refresh();
    } catch (error) {
      console.error('Error skipping event:', error);
    }
  };

  const handleAddToRoute = (eventId: string) => {
    analytics.trackEventInteraction(eventId, 'add_to_route');
    // Navigate to route planning with event pre-selected
    tabNavigation.navigate('Plan', { selectedEventId: eventId });
  };

  const handleSearch = () => {
    stackNavigation.navigate('Search');
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Upcoming Events</Text>
      <TouchableOpacity onPress={handleSearch} style={styles.searchButton}>
        <Ionicons name="search-outline" size={24} color="#111827" />
      </TouchableOpacity>
    </View>
  );

  const renderOfflineBanner = () => {
    if (!isOffline) return null;

    return (
      <View style={styles.offlineBanner}>
        <Ionicons name="cloud-offline-outline" size={20} color="#ea580c" />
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

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No upcoming events</Text>
      <Text style={styles.emptySubtext}>Pull down to refresh</Text>
    </View>
  );

  if (isLoading && events.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#457B9D" />
        <Text style={styles.loadingText}>Loading events...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {renderHeader()}
      
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => handleEventPress(item)}
            onSkip={() => handleSkipEvent(item.id)}
            onAddToRoute={() => handleAddToRoute(item.id)}
          />
        )}
        ListHeaderComponent={renderOfflineBanner}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor="#457B9D"
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  searchButton: {
    padding: 8,
  },
  offlineBanner: {
    flexDirection: 'row',
    backgroundColor: '#fff7ed', // orange-50 in Figma
    borderWidth: 1,
    borderColor: '#fed7aa', // orange-200 in Figma
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8, // rounded-lg in Figma
    alignItems: 'center',
  },
  offlineContent: {
    flex: 1,
    marginLeft: 12,
  },
  offlineTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9a3412',
  },
  offlineSubtitle: {
    fontSize: 12,
    color: '#c2410c',
    marginTop: 2,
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
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9ca3af',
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
});
