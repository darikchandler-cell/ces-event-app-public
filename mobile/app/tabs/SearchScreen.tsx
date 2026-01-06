import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useEvents } from '../../hooks/useEvents';
import EventCard from '../../components/EventCard';
import { zoneNames, zoneColors } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';

const ZONES = ['north', 'central', 'south', 'convention', 'downtown', 'airport', 'off-strip'] as const;
const TIME_FILTERS = ['today', 'tomorrow', 'this week'] as const;

export default function SearchScreen() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  const { events, isLoading } = useEvents({
    autoSync: false,
    filters: {
      search: searchQuery || undefined,
      zone: selectedZone || undefined,
    },
  });

  const filteredEvents = events.filter((event) => {
    // Filter out past events (endTime < now)
    const now = new Date();
    const endTime = event.endTime instanceof Date ? event.endTime : new Date(event.endTime);
    if (endTime < now) {
      return false;
    }
    
    if (selectedDate === 'today') {
      const today = new Date().toDateString();
      return new Date(event.startTime).toDateString() === today;
    }
    if (selectedDate === 'tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return new Date(event.startTime).toDateString() === tomorrow.toDateString();
    }
    if (selectedDate === 'this week') {
      const today = new Date();
      const weekFromNow = new Date(today);
      weekFromNow.setDate(today.getDate() + 7);
      const eventDate = new Date(event.startTime);
      return eventDate >= today && eventDate <= weekFromNow;
    }
    return true;
  });

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Search</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Search Bar - Matching Figma */}
      <View style={[styles.searchBar, dynamicStyles.searchBar]}>
        <Ionicons name="search-outline" size={20} color={isDark ? '#9ca3af' : '#6b7280'} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, dynamicStyles.searchInput]}
          placeholder="Search events..."
          placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={isDark ? '#9ca3af' : '#6b7280'} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters - Matching Figma */}
      <View style={[styles.filters, dynamicStyles.filters]}>
        {/* Zone Filters */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, dynamicStyles.filterLabel]}>Zone</Text>
          <View style={styles.filterChips}>
            {ZONES.map((zone) => {
              const isSelected = selectedZone === zone;
              const zoneColor = zoneColors[zone];
              return (
                <TouchableOpacity
                  key={zone}
                  style={[
                    styles.filterChip,
                    isSelected && { backgroundColor: zoneColor + '20', borderColor: zoneColor },
                    dynamicStyles.filterChip,
                  ]}
                  onPress={() => setSelectedZone(isSelected ? null : zone)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && { color: zoneColor, fontWeight: '600' },
                      dynamicStyles.filterChipText,
                    ]}
                  >
                    {zoneNames[zone]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Date Filters */}
        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, dynamicStyles.filterLabel]}>Date</Text>
          <View style={styles.filterChips}>
            {TIME_FILTERS.map((date) => {
              const isSelected = selectedDate === date;
              return (
                <TouchableOpacity
                  key={date}
                  style={[
                    styles.filterChip,
                    isSelected && styles.filterChipActive,
                    dynamicStyles.filterChip,
                  ]}
                  onPress={() => setSelectedDate(isSelected ? null : date)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                      dynamicStyles.filterChipText,
                    ]}
                  >
                    {date.charAt(0).toUpperCase() + date.slice(1).replace(/([A-Z])/g, ' $1')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {/* Results - Matching Figma */}
      <FlatList
        data={filteredEvents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => {
              (navigation as any).navigate('EventDetail', { event: item });
            }}
          />
        )}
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
              {searchQuery.trim().length > 0 ? 'No events found' : 'No events to display'}
            </Text>
            <Text style={[styles.emptySubtext, dynamicStyles.emptySubtext]}>
              {searchQuery.trim().length > 0 
                ? `No events match "${searchQuery}". Try different search terms or adjust filters.`
                : 'Try adjusting your filters or search for events'}
            </Text>
          </View>
        }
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
    searchBar: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    searchInput: {
      color: isDark ? '#ffffff' : '#111827',
    },
    filters: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderBottomColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    filterLabel: {
      color: isDark ? '#9ca3af' : '#374151',
    },
    filterChip: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
      borderColor: isDark ? '#374151' : '#e5e7eb',
    },
    filterChipText: {
      color: isDark ? '#d1d5db' : '#374151',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  filters: {
    padding: 16,
    borderBottomWidth: 1,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 14,
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 8,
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
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});
