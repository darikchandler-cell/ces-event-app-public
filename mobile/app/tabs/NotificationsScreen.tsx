import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format, formatDistanceToNow } from 'date-fns';
import EventCard from '../../components/EventCard';
import { useAuth } from '../../hooks/useAuth';

interface Notification {
  id: string;
  eventId: string;
  eventTitle: string;
  eventLocation: string;
  sentAt: Date;
  readAt?: Date;
  type: 'pre_event' | 'route_update' | 'other';
}

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history'>('upcoming');
  const [notificationTiming, setNotificationTiming] = useState(30);

  // Mock data - replace with actual API call
  const upcomingNotifications: Notification[] = [];
  const notificationHistory: Notification[] = [];

  const timingOptions = [15, 30, 45, 60];

  const renderNotificationItem = (notification: Notification) => {
    const isRead = !!notification.readAt;
    const timeUntil = formatDistanceToNow(notification.sentAt, { addSuffix: true });

    return (
      <TouchableOpacity
        style={[styles.notificationCard, isRead && styles.notificationCardRead]}
        onPress={() => {
          // Navigate to event detail
          console.log('Navigate to event:', notification.eventId);
        }}
      >
        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <Text style={styles.notificationTitle}>{notification.eventTitle}</Text>
            {!isRead && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.notificationLocation}>📍 {notification.eventLocation}</Text>
          <Text style={styles.notificationTime}>
            {activeTab === 'upcoming' ? `In ${timeUntil}` : `Sent ${timeUntil}`}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings' as never)}>
          <Ionicons name="settings-outline" size={24} color="#111827" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text
            style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}
          >
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Text
            style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}
          >
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Notification Timing Settings */}
      {activeTab === 'upcoming' && (
        <View style={styles.settingsSection}>
          <Text style={styles.settingsLabel}>Notify me</Text>
          <View style={styles.timingButtons}>
            {timingOptions.map((minutes) => (
              <TouchableOpacity
                key={minutes}
                style={[
                  styles.timingButton,
                  notificationTiming === minutes && styles.timingButtonActive,
                ]}
                onPress={() => setNotificationTiming(minutes)}
              >
                <Text
                  style={[
                    styles.timingButtonText,
                    notificationTiming === minutes && styles.timingButtonTextActive,
                  ]}
                >
                  {minutes} min
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.settingsSubtext}>before each event starts</Text>
        </View>
      )}

      {/* Notifications List */}
      <FlatList
        data={activeTab === 'upcoming' ? upcomingNotifications : notificationHistory}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => renderNotificationItem(item)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name={activeTab === 'upcoming' ? 'notifications-outline' : 'time-outline'}
              size={48}
              color="#9ca3af"
            />
            <Text style={styles.emptyText}>
              {activeTab === 'upcoming'
                ? 'No upcoming notifications'
                : 'No notification history'}
            </Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#457B9D',
  },
  tabText: {
    fontSize: 16,
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#457B9D',
    fontWeight: '600',
  },
  settingsSection: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  settingsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  timingButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  timingButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  timingButtonActive: {
    backgroundColor: '#457B9D',
    borderColor: '#457B9D',
  },
  timingButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  timingButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  settingsSubtext: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  listContent: {
    paddingVertical: 8,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#457B9D',
  },
  notificationCardRead: {
    opacity: 0.7,
    borderLeftColor: '#9ca3af',
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#457B9D',
    marginLeft: 8,
  },
  notificationLocation: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#6b7280',
    marginTop: 16,
  },
});
