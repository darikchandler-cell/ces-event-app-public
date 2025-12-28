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
import { zoneNames } from '../../constants/colors';

const ZONES = ['north', 'central', 'south', 'off-strip'] as const;

export default function SearchScreen() {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const { events, isLoading } = useEvents({
    autoSync: false,
    filters: {
      search: searchQuery || undefined,
      zone: selectedZone || undefined,
    },
  });

  const filteredEvents = events.filter((event) => {
    if (selectedDate === 'today') {
      const today = new Date().toDateString();
      return event.startTime.toDateString() === today;
    }
    if (selectedDate === 'tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return event.startTime.toDateString() === tomorrow.toDateString();
    }
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={20} color="#6b7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search events..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#6b7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {/* Zone Filters */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Zone</Text>
          <View style={styles.filterChips}>
            {ZONES.map((zone) => (
              <TouchableOpacity
                key={zone}
                style={[
                  styles.filterChip,
                  selectedZone === zone && styles.filterChipActive,
                ]}
                onPress={() => setSelectedZone(selectedZone === zone ? null : zone)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedZone === zone && styles.filterChipTextActive,
                  ]}
                >
                  {zoneNames[zone]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Date Filters */}
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Date</Text>
          <View style={styles.filterChips}>
            {['today', 'tomorrow', 'this week'].map((date) => (
              <TouchableOpacity
                key={date}
                style={[
                  styles.filterChip,
                  selectedDate === date && styles.filterChipActive,
                ]}
                onPress={() => setSelectedDate(selectedDate === date ? null : date)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedDate === date && styles.filterChipTextActive,
                  ]}
                >
                  {date.charAt(0).toUpperCase() + date.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Results */}
      <FlatList
        data={filteredEvents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={() => navigation.goBack()}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No events found</Text>
            <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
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
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterSection: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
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
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterChipActive: {
    backgroundColor: '#457B9D',
    borderColor: '#457B9D',
  },
  filterChipText: {
    fontSize: 14,
    color: '#374151',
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
});


