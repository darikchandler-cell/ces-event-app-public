import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { apiService } from './api';
import { storage } from '../utils/storage';

class PushNotificationService {
  private pushToken: string | null = null;
  private deviceId: string | null = null;

  /**
   * Initialize push notifications and register token
   */
  async initialize(): Promise<boolean> {
    if (Platform.OS === 'web') {
      console.log('[PushNotifications] Push notifications not available on web');
      return false;
    }

    if (!Device.isDevice) {
      console.warn('[PushNotifications] Must use physical device for push notifications');
      return false;
    }

    try {
      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('[PushNotifications] Permission not granted');
        return false;
      }

      // Get or create device ID
      let storedDeviceId = await storage.getItem('deviceId');
      if (!storedDeviceId) {
        storedDeviceId = `device-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
        await storage.setItem('deviceId', storedDeviceId);
      }
      this.deviceId = storedDeviceId;

      // Get Expo push token
      // Try multiple ways to get project ID
      const projectId = 
        Constants.expoConfig?.extra?.eas?.projectId || 
        Constants.easConfig?.projectId ||
        Constants.manifest?.extra?.eas?.projectId;
      
      if (!projectId) {
        console.warn('[PushNotifications] Expo project ID not found. Push notifications may not work without EAS project.');
        // Still try to get token without project ID (may work in some cases)
        try {
          const tokenData = await Notifications.getExpoPushTokenAsync();
          this.pushToken = tokenData.data;
          console.log('[PushNotifications] Got push token (no project ID):', this.pushToken.substring(0, 20) + '...');
          await this.registerToken();
          this.setupNotificationHandlers();
          return true;
        } catch (error: any) {
          console.error('[PushNotifications] Failed to get push token without project ID:', error);
          return false;
        }
      }

      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId,
      });

      this.pushToken = tokenData.data;
      console.log('[PushNotifications] Got push token:', this.pushToken.substring(0, 20) + '...');

      // Register token with backend
      await this.registerToken();

      // Set up notification handlers
      this.setupNotificationHandlers();

      return true;
    } catch (error: any) {
      console.error('[PushNotifications] Error initializing:', error);
      return false;
    }
  }

  /**
   * Register push token with backend
   */
  async registerToken(): Promise<void> {
    if (!this.pushToken || !this.deviceId) {
      console.warn('[PushNotifications] Cannot register: missing token or device ID');
      return;
    }

    try {
      const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
      
      await apiService.registerPushToken(this.pushToken, this.deviceId, platform);

      console.log('[PushNotifications] Token registered successfully');
    } catch (error: any) {
      console.error('[PushNotifications] Error registering token:', error);
      // Don't throw - allow app to continue without push notifications
    }
  }

  /**
   * Set up notification handlers
   */
  private setupNotificationHandlers(): void {
    // Handle notification received while app is in foreground
    Notifications.addNotificationReceivedListener((notification) => {
      console.log('[PushNotifications] Notification received:', notification);
      // You can show a custom UI here if needed
    });

    // Handle notification tap
    Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('[PushNotifications] Notification tapped:', response);
      const data = response.notification.request.content.data;
      
      // Handle navigation based on notification data
      if (data?.type === 'event-changes') {
        // Trigger event refresh
        // This will be handled by the useEvents hook
      }
    });
  }

  /**
   * Get current push token
   */
  getPushToken(): string | null {
    return this.pushToken;
  }

  /**
   * Get device ID
   */
  getDeviceId(): string | null {
    return this.deviceId;
  }

  /**
   * Check if push notifications are available
   */
  isAvailable(): boolean {
    return Platform.OS !== 'web' && Device.isDevice;
  }
}

export const pushNotificationService = new PushNotificationService();

