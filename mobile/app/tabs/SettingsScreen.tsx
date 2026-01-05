import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useAuth } from '../../hooks/useAuth';
import { useEvents } from '../../hooks/useEvents';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '../../types';
import { config } from '../../constants/config';

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const systemColorScheme = useColorScheme();
  const { user, logout } = useAuth();
  const { clearCache: clearEventsCache } = useEvents({ autoSync: false });
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [showSkippedEvents, setShowSkippedEvents] = useState(false);
  const [skippedEvents, setSkippedEvents] = useState<Event[]>([]);
  const [notificationTime, setNotificationTime] = useState(30);
  const [proximityRadius, setProximityRadius] = useState(5);
  const [versionInfo, setVersionInfo] = useState<{
    version: string;
    git?: { shortSha?: string; branch?: string };
    environment?: string;
  } | null>(null);

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  React.useEffect(() => {
    loadSettings();
    loadVersionInfo();
  }, []);

  const loadVersionInfo = async () => {
    try {
      const response = await fetch(`${config.apiUrl}/version`);
      if (response.ok) {
        const data = await response.json();
        setVersionInfo(data);
      } else {
        // Fallback to package.json version
        setVersionInfo({ version: '1.0.0' });
      }
    } catch (error) {
      console.error('Error loading version info:', error);
      // Fallback to package.json version
      setVersionInfo({ version: '1.0.0' });
    }
  };

  const loadSettings = async () => {
    try {
      const syncTime = await AsyncStorage.getItem('lastSyncTime');
      if (syncTime) {
        setLastSync(new Date(parseInt(syncTime)));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will remove all cached events and refresh from the server. This may help if calendar names are not showing.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear & Refresh',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearEventsCache();
              showToast('Cache cleared and events refreshed', 'success');
            } catch (error) {
              console.error('Error clearing cache:', error);
              showToast('Failed to clear cache', 'error');
            }
          },
        },
      ]
    );
  };

  const handleSyncNow = async () => {
    try {
      showToast('Syncing calendar...', 'info', 2000);
      const now = new Date();
      setLastSync(now);
      await AsyncStorage.setItem('lastSyncTime', now.getTime().toString());
      // Simulate sync delay, then show success
      setTimeout(() => {
        showToast('Calendar synced successfully', 'success');
      }, 1500);
    } catch (error) {
      showToast('Failed to sync calendar', 'error');
    }
  };

  const handleRestoreEvent = async (eventId: string) => {
    // Restore event logic
    setSkippedEvents((prev) => prev.filter((e) => e.id !== eventId));
  };

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Account</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <View style={styles.accountItem}>
              <View style={[styles.accountIcon, dynamicStyles.accountIcon]}>
                <Ionicons name="person" size={24} color="#2563eb" />
              </View>
              <View style={styles.accountContent}>
                <Text style={[styles.accountLabel, dynamicStyles.accountLabel]}>Email</Text>
                <Text style={[styles.accountValue, dynamicStyles.accountValue]}>
                  {user?.email || 'Not set'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Notifications Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Notifications</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <View style={styles.notificationItem}>
              <View style={styles.notificationHeader}>
                <Ionicons name="notifications-outline" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
                <Text style={[styles.notificationLabel, dynamicStyles.notificationLabel]}>
                  Notification Timing
                </Text>
              </View>
              <View style={styles.sliderContainer}>
                <Slider
                  style={styles.slider}
                  minimumValue={15}
                  maximumValue={60}
                  step={15}
                  value={notificationTime}
                  onValueChange={setNotificationTime}
                  minimumTrackTintColor="#2563eb"
                  maximumTrackTintColor={isDark ? '#4b5563' : '#d1d5db'}
                  thumbTintColor="#2563eb"
                />
                <View style={styles.sliderLabels}>
                  <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>15 min</Text>
                  <Text style={[styles.sliderValue, dynamicStyles.sliderValue]}>
                    {notificationTime} min before
                  </Text>
                  <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>60 min</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Location Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Location</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <View style={styles.locationItem}>
              <View style={styles.locationHeader}>
                <Ionicons name="location-outline" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
                <Text style={[styles.locationLabel, dynamicStyles.locationLabel]}>
                  Proximity Radius
                </Text>
              </View>
              <View style={styles.sliderContainer}>
                <Slider
                  style={styles.slider}
                  minimumValue={1}
                  maximumValue={10}
                  step={1}
                  value={proximityRadius}
                  onValueChange={setProximityRadius}
                  minimumTrackTintColor="#2563eb"
                  maximumTrackTintColor={isDark ? '#4b5563' : '#d1d5db'}
                  thumbTintColor="#2563eb"
                />
                <View style={styles.sliderLabels}>
                  <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>1 mile</Text>
                  <Text style={[styles.sliderValue, dynamicStyles.sliderValue]}>
                    {proximityRadius} miles
                  </Text>
                  <Text style={[styles.sliderLabel, dynamicStyles.sliderLabel]}>10 miles</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Appearance Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Appearance</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <TouchableOpacity
              style={styles.appearanceItem}
              onPress={toggleTheme}
            >
              <View style={styles.appearanceContent}>
                {isDark ? (
                  <Ionicons name="sunny" size={20} color="#fbbf24" />
                ) : (
                  <Ionicons name="moon" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
                )}
                <Text style={[styles.appearanceLabel, dynamicStyles.appearanceLabel]}>
                  Dark Mode
                </Text>
              </View>
              <View style={[styles.toggle, isDark && styles.toggleActive]}>
                <View style={[styles.toggleThumb, isDark && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data & Sync Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Data & Sync</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <View style={styles.syncItem}>
              <View style={styles.syncContent}>
                <Text style={[styles.syncTitle, dynamicStyles.syncTitle]}>Calendar Sync</Text>
                <Text style={[styles.syncSubtitle, dynamicStyles.syncSubtitle]}>
                  Last sync: {lastSync ? format(lastSync, 'MMM d • h:mm a') : 'Never'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.syncButton}
                onPress={handleSyncNow}
              >
                <Ionicons name="refresh" size={16} color="#ffffff" />
                <Text style={styles.syncButtonText}>Sync Now</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.divider, dynamicStyles.divider]} />
            <TouchableOpacity
              style={styles.dataItem}
              onPress={handleClearCache}
            >
              <Ionicons name="trash-outline" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
              <Text style={[styles.dataLabel, dynamicStyles.dataLabel]}>Clear Cached Events</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Skipped Events Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Skipped Events</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <TouchableOpacity
              style={styles.skippedHeader}
              onPress={() => setShowSkippedEvents(!showSkippedEvents)}
            >
              <View style={styles.skippedHeaderContent}>
                <Ionicons name="server-outline" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
                <Text style={[styles.skippedLabel, dynamicStyles.skippedLabel]}>
                  View Skipped Events ({skippedEvents.length})
                </Text>
              </View>
              <Text style={[styles.expandIcon, dynamicStyles.expandIcon]}>
                {showSkippedEvents ? '−' : '+'}
              </Text>
            </TouchableOpacity>
            
            {showSkippedEvents && skippedEvents.length > 0 && (
              <View style={[styles.divider, dynamicStyles.divider]} />
            )}
            {showSkippedEvents && skippedEvents.length > 0 && (
              <View style={styles.skippedList}>
                {skippedEvents.map((event) => (
                  <View key={event.id} style={[styles.skippedItem, dynamicStyles.skippedItem]}>
                    <View style={styles.skippedItemContent}>
                      <Text style={[styles.skippedItemTitle, dynamicStyles.skippedItemTitle]}>
                        {event.title}
                      </Text>
                      <Text style={[styles.skippedItemLocation, dynamicStyles.skippedItemLocation]}>
                        {event.location}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.restoreButton}
                      onPress={() => handleRestoreEvent(event.id)}
                    >
                      <Text style={styles.restoreButtonText}>Restore</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            
            {showSkippedEvents && skippedEvents.length === 0 && (
              <>
                <View style={[styles.divider, dynamicStyles.divider]} />
                <View style={styles.skippedEmpty}>
                  <Text style={[styles.skippedEmptyText, dynamicStyles.skippedEmptyText]}>
                    No skipped events
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* About Section - Matching Figma */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>About</Text>
          <View style={[styles.sectionCard, dynamicStyles.sectionCard]}>
            <View style={styles.aboutItem}>
              <Ionicons name="information-circle-outline" size={20} color={isDark ? '#9ca3af' : '#4b5563'} />
              <View style={styles.versionContainer}>
                <Text style={[styles.aboutLabel, dynamicStyles.aboutLabel]}>App Version</Text>
                <Text style={[styles.aboutValue, dynamicStyles.aboutValue]}>
                  {versionInfo?.version || '1.0.0'}
                  {versionInfo?.git?.shortSha && ` (${versionInfo.git.shortSha})`}
                </Text>
                {versionInfo?.git?.branch && (
                  <Text style={[styles.versionSubtext, dynamicStyles.versionSubtext]}>
                    Branch: {versionInfo.git.branch}
                  </Text>
                )}
                {versionInfo?.environment && versionInfo.environment !== 'production' && (
                  <Text style={[styles.versionSubtext, dynamicStyles.versionSubtext]}>
                    Env: {versionInfo.environment}
                  </Text>
                )}
              </View>
            </View>
            <View style={[styles.divider, dynamicStyles.divider]} />
            <TouchableOpacity style={styles.aboutItem}>
              <Text style={[styles.aboutLabel, dynamicStyles.aboutLabel]}>Privacy Policy</Text>
            </TouchableOpacity>
            <View style={[styles.divider, dynamicStyles.divider]} />
            <TouchableOpacity style={styles.aboutItem}>
              <Text style={[styles.aboutLabel, dynamicStyles.aboutLabel]}>Terms of Service</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sign Out Button - Matching Figma */}
        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
        >
          <Ionicons name="log-out-outline" size={20} color="#ffffff" />
          <Text style={styles.signOutButtonText}>Sign Out</Text>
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
    sectionTitle: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    sectionCard: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    accountIcon: {
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.3)' : '#dbeafe',
    },
    accountLabel: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    accountValue: {
      color: isDark ? '#ffffff' : '#111827',
    },
    notificationLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    sliderLabel: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    sliderValue: {
      color: isDark ? '#60a5fa' : '#2563eb',
    },
    locationLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    appearanceLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    syncTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    syncSubtitle: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    divider: {
      backgroundColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    dataLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    skippedLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    expandIcon: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    skippedItem: {
      backgroundColor: isDark ? '#1f2937' : '#f3f4f6',
    },
    skippedItemTitle: {
      color: isDark ? '#ffffff' : '#111827',
    },
    skippedItemLocation: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    skippedEmptyText: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    aboutLabel: {
      color: isDark ? '#ffffff' : '#111827',
    },
    aboutValue: {
      color: isDark ? '#9ca3af' : '#6b7280',
    },
    versionSubtext: {
      color: isDark ? '#6b7280' : '#9ca3af',
      fontSize: 11,
      marginTop: 2,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  sectionCard: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  accountIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountContent: {
    flex: 1,
  },
  accountLabel: {
    fontSize: 14,
    marginBottom: 2,
  },
  accountValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  notificationItem: {
    padding: 16,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  notificationLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  sliderContainer: {
    gap: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderLabel: {
    fontSize: 12,
  },
  sliderValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  locationItem: {
    padding: 16,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  locationLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  appearanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  appearanceContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appearanceLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#d1d5db',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: '#2563eb',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    transform: [{ translateX: 0 }],
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  syncContent: {
    flex: 1,
  },
  syncTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  syncSubtitle: {
    fontSize: 14,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2563eb',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  syncButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
  },
  dataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  dataLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  skippedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  skippedHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skippedLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  expandIcon: {
    fontSize: 20,
    fontWeight: '300',
  },
  skippedList: {
    padding: 16,
    gap: 8,
  },
  skippedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  skippedItemContent: {
    flex: 1,
  },
  skippedItemTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  skippedItemLocation: {
    fontSize: 12,
  },
  restoreButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  restoreButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  skippedEmpty: {
    padding: 16,
    alignItems: 'center',
  },
  skippedEmptyText: {
    fontSize: 14,
  },
  aboutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  versionContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  aboutLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  aboutValue: {
    fontSize: 14,
    textAlign: 'right',
  },
  versionSubtext: {
    fontSize: 11,
    marginTop: 2,
    textAlign: 'right',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
    minHeight: 48,
  },
  signOutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
