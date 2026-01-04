import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow, format, isFuture } from 'date-fns';
import { useEvents } from '../../hooks/useEvents';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import { MainTabParamList } from '../../types/navigation';
import { getRouteEventIds } from '../../utils/routeStorage';
import { useCallback } from 'react';

type NavigationProp = BottomTabNavigationProp<MainTabParamList>;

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
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const { events } = useEvents({ autoSync: true });
  const [activeTab] = useState<'upcoming' | 'history'>('upcoming');
  const [notificationTiming, setNotificationTiming] = useState(30);
  const [routeEventIds, setRouteEventIds] = useState<string[]>([]);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  // Load route event IDs from storage
  const loadRouteEventIds = useCallback(async () => {
    const ids = await getRouteEventIds();
    setRouteEventIds(ids);
  }, []);

  // Load route event IDs on mount
  useEffect(() => {
    loadRouteEventIds();
  }, [loadRouteEventIds]);

  // Reload route event IDs when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadRouteEventIds();
    }, [loadRouteEventIds])
  );

  // Get events in route
  const routeEvents = events.filter((e) => routeEventIds.includes(e.id));

  const upcomingEvents = routeEvents
    .filter((e) => isFuture(new Date(e.startTime)))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const pastEvents = routeEvents
    .filter((e) => !isFuture(new Date(e.startTime)))
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  const timingOptions = [15, 30, 45, 60];

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Notifications</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Ionicons name="settings-outline" size={24} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
      </View>

      {/* Info Banner - Matching Figma */}
      <View style={[styles.infoBanner, dynamicStyles.infoBanner]}>
        <Ionicons name="notifications-outline" size={20} color="#2563eb" style={styles.bannerIcon} />
        <View style={styles.bannerContent}>
          <Text style={[styles.bannerTitle, dynamicStyles.bannerTitle]}>
            Get notified before events start
          </Text>
          <Text style={[styles.bannerSubtitle, dynamicStyles.bannerSubtitle]}>
            You'll receive notifications {notificationTiming} minutes before each event in your route
          </Text>
        </View>
      </View>

      {/* Notification Timing Settings - Matching Figma */}
      {activeTab === 'upcoming' && (
        <View style={[styles.timingSection, dynamicStyles.timingSection]}>
          <Text style={[styles.timingLabel, dynamicStyles.timingLabel]}>Notify me</Text>
          <View style={styles.timingButtons}>
            {timingOptions.map((minutes) => (
              <TouchableOpacity
                key={minutes}
                style={[
                  styles.timingButton,
                  notificationTiming === minutes && styles.timingButtonActive,
                  dynamicStyles.timingButton,
                ]}
                onPress={() => setNotificationTiming(minutes)}
              >
                <Text
                  style={[
                    styles.timingButtonText,
                    notificationTiming === minutes && styles.timingButtonTextActive,
                    dynamicStyles.timingButtonText,
                  ]}
                >
                  {minutes} min
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.timingSubtext, dynamicStyles.timingSubtext]}>before each event starts</Text>
        </View>
      )}

      {/* Upcoming Notifications - Matching Figma */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>
          Upcoming ({upcomingEvents.length})
        </Text>

        {upcomingEvents.length === 0 ? (
          <View style={[styles.emptyContainer, dynamicStyles.emptyContainer]}>
            <Ionicons name="notifications-outline" size={48} color={isDark ? '#6b7280' : '#9ca3af'} />
            <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No upcoming notifications</Text>
            <Text style={[styles.emptySubtext, dynamicStyles.emptySubtext]}>
              Add events to your route to get notified
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {upcomingEvents.map((event) => {
              const notificationTime = new Date(new Date(event.startTime).getTime() - notificationTiming * 60 * 1000);
              const isNotificationSoon = notificationTime.getTime() - Date.now() < 60 * 60 * 1000;

              return (
                <View
                  key={event.id}
                  style={[
                    styles.notificationCard,
                    isNotificationSoon && styles.notificationCardSoon,
                    dynamicStyles.notificationCard,
                  ]}
                >
                  <View style={styles.notificationContent}>
                    <View
                      style={[
                        styles.notificationIcon,
                        isNotificationSoon && styles.notificationIconSoon,
                        dynamicStyles.notificationIcon,
                      ]}
                    >
                      <Ionicons
                        name="notifications"
                        size={20}
                        color={isNotificationSoon ? '#f97316' : '#2563eb'}
                      />
                    </View>
                    <View style={styles.notificationText}>
                      <Text style={[styles.notificationTitle, dynamicStyles.notificationTitle]} numberOfLines={2}>
                        {event.title}
                      </Text>
                      <View style={styles.notificationMeta}>
                        <Ionicons name="time-outline" size={14} color={isNotificationSoon ? '#f97316' : '#6b7280'} />
                        <Text
                          style={[
                            styles.notificationTime,
                            isNotificationSoon && styles.notificationTimeSoon,
                            dynamicStyles.notificationTime,
                          ]}
                        >
                          Notification {formatDistanceToNow(notificationTime, { addSuffix: true })}
                        </Text>
                      </View>
                      <Text style={[styles.notificationEventTime, dynamicStyles.notificationEventTime]}>
                        Event starts at {format(new Date(event.startTime), 'h:mm a')}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.viewEventButton}
                    onPress={() => {
                      try {
                        (navigation as any).navigate('EventDetail', { event });
                      } catch (error) {
                        console.error('Navigation error:', error);
                      }
                    }}
                  >
                    <Text style={styles.viewEventButtonText}>View Event</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Notification History - Matching Figma */}
      {pastEvents.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>History</Text>
          <View style={styles.notificationsList}>
            {pastEvents.map((event) => (
              <View
                key={event.id}
                style={[styles.notificationCard, styles.notificationCardHistory, dynamicStyles.notificationCard]}
              >
                <View style={styles.notificationContent}>
                  <View style={[styles.notificationIcon, styles.notificationIconHistory, dynamicStyles.notificationIcon]}>
                    <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                  </View>
                  <View style={styles.notificationText}>
                    <Text style={[styles.notificationTitle, dynamicStyles.notificationTitle]} numberOfLines={2}>
                      {event.title}
                    </Text>
                    <Text style={[styles.notificationHistoryTime, dynamicStyles.notificationHistoryTime]}>
                      Sent {formatDistanceToNow(new Date(event.startTime), { addSuffix: true })}
                    </Text>
                    <Text style={[styles.notificationHistoryDate, dynamicStyles.notificationHistoryDate]}>
                      {format(new Date(event.startTime), 'MMM d • h:mm a')}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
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
    infoBanner: {
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#dbeafe',
      borderColor: isDark ? 'rgba(37, 99, 235, 0.5)' : '#bfdbfe',
    },
    bannerTitle: {
      color: isDark ? '#bfdbfe' : '#1e40af',
    },
    bannerSubtitle: {
      color: isDark ? '#93c5fd' : '#2563eb',
    },
    timingSection: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderBottomColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    timingLabel: {
      color: isDark ? '#ffffff' : '#374151',
    },
    timingButton: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
      borderColor: isDark ? '#374151' : '#e5e7eb',
    },
    timingButtonText: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    timingSubtext: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    sectionTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    emptyContainer: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    emptyText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    emptySubtext: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
    notificationCard: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    notificationIcon: {
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.3)' : '#dbeafe',
    },
    notificationTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    notificationTime: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    notificationEventTime: {
      color: isDark ? '#6b7280' : '#9ca3af',
    },
    notificationHistoryTime: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    notificationHistoryDate: {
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 8,
    padding: 16,
    margin: 16,
    borderWidth: 1,
    gap: 12,
  },
  bannerIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  bannerContent: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
  },
  timingSection: {
    padding: 16,
    borderBottomWidth: 1,
  },
  timingLabel: {
    fontSize: 14,
    fontWeight: '600',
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
    borderWidth: 1,
  },
  timingButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  timingButtonText: {
    fontSize: 14,
  },
  timingButtonTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  timingSubtext: {
    fontSize: 12,
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  notificationsList: {
    gap: 12,
  },
  notificationCard: {
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
  },
  notificationCardSoon: {
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
  },
  notificationCardHistory: {
    opacity: 0.6,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  notificationIconSoon: {
    backgroundColor: '#fed7aa',
  },
  notificationIconHistory: {
    backgroundColor: '#d1fae5',
  },
  notificationText: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  notificationMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 14,
  },
  notificationTimeSoon: {
    color: '#f97316',
    fontWeight: '500',
  },
  notificationEventTime: {
    fontSize: 12,
    marginTop: 4,
  },
  viewEventButton: {
    alignSelf: 'flex-start',
  },
  viewEventButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563eb',
  },
  notificationHistoryTime: {
    fontSize: 14,
    marginBottom: 4,
  },
  notificationHistoryDate: {
    fontSize: 12,
  },
  emptyContainer: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
});
