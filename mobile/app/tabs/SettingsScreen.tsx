import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useAuth } from '../../hooks/useAuth';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  React.useEffect(() => {
    loadSettings();
  }, []);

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
      'This will remove all cached events. You will need to sync again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('events_cache');
              Alert.alert('Success', 'Cache cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cache');
            }
          },
        },
      ]
    );
  };

  const handleSyncNow = async () => {
    // Trigger calendar sync
    try {
      // Call sync API
      Alert.alert('Success', 'Calendar sync started');
      setLastSync(new Date());
      await AsyncStorage.setItem('lastSyncTime', Date.now().toString());
    } catch (error) {
      Alert.alert('Error', 'Failed to sync calendar');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Email</Text>
          <Text style={styles.settingValue}>{user?.email || 'Not set'}</Text>
        </View>
        <TouchableOpacity style={styles.settingItem} onPress={handleSignOut}>
          <Text style={[styles.settingLabel, styles.dangerText]}>Sign Out</Text>
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      {/* Notifications Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Enable Notifications</Text>
            <Text style={styles.settingSubtext}>
              Get notified before events start
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: '#d1d5db', true: '#457B9D' }}
          />
        </View>
        <TouchableOpacity
          style={styles.settingItem}
          onPress={() => {
            // Navigate to notification timing settings
            console.log('Notification timing');
          }}
        >
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Notification Timing</Text>
            <Text style={styles.settingSubtext}>
              {user?.notificationPreferenceMinutes || 30} minutes before event
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      {/* Location Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location</Text>
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Location Services</Text>
            <Text style={styles.settingSubtext}>
              Find events near your location
            </Text>
          </View>
          <Switch
            value={locationEnabled}
            onValueChange={setLocationEnabled}
            trackColor={{ false: '#d1d5db', true: '#457B9D' }}
          />
        </View>
        <View style={styles.settingItem}>
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>Proximity Radius</Text>
            <Text style={styles.settingSubtext}>
              {user?.proximityRadiusMiles || 5} miles
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </View>
      </View>

      {/* Data Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Last Sync</Text>
          <Text style={styles.settingValue}>
            {lastSync ? format(lastSync, 'MMM d, h:mm a') : 'Never'}
          </Text>
        </View>
        <TouchableOpacity style={styles.settingItem} onPress={handleSyncNow}>
          <Text style={styles.settingLabel}>Sync Now</Text>
          <Ionicons name="refresh" size={20} color="#457B9D" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingItem} onPress={handleClearCache}>
          <Text style={[styles.settingLabel, styles.dangerText]}>Clear Cached Events</Text>
        </TouchableOpacity>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Version</Text>
          <Text style={styles.settingValue}>1.0.0</Text>
        </View>
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingLabel}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingItem}>
          <Text style={styles.settingLabel}>Terms of Service</Text>
          <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  section: {
    backgroundColor: '#ffffff',
    marginTop: 16,
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#111827',
  },
  settingValue: {
    fontSize: 16,
    color: '#6b7280',
  },
  settingSubtext: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  dangerText: {
    color: '#ef4444',
  },
});
