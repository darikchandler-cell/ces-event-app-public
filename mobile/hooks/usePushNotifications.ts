import { useState, useEffect, useCallback } from 'react';
import { Platform, AppState, AppStateStatus } from 'react-native';
import { pushNotificationService } from '../services/pushNotifications';
import * as Notifications from 'expo-notifications';

export function usePushNotifications() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);

  const initialize = useCallback(async () => {
    if (Platform.OS === 'web') {
      return;
    }

    try {
      const initialized = await pushNotificationService.initialize();
      setIsInitialized(initialized);
      setHasPermission(initialized);
      
      if (initialized) {
        const token = pushNotificationService.getPushToken();
        setPushToken(token);
      }
    } catch (error) {
      console.error('[usePushNotifications] Error initializing:', error);
      setIsInitialized(false);
      setHasPermission(false);
    }
  }, []);

  // Initialize on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Re-register token when app comes to foreground
  useEffect(() => {
    if (!isInitialized) return;

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // Re-register token to ensure it's up to date
        await pushNotificationService.registerToken();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [isInitialized]);

  // Set up notification listeners
  useEffect(() => {
    if (!isInitialized) return;

    // Listener for notifications received while app is foregrounded
    const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
      console.log('[usePushNotifications] Notification received:', notification);
    });

    // Listener for when user taps on notification
    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('[usePushNotifications] Notification response:', response);
      const data = response.notification.request.content.data;
      
      // Trigger refresh if it's an event change notification
      if (data?.type === 'event-changes') {
        // This will be handled by useEvents hook
        // We could emit an event here if needed
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [isInitialized]);

  return {
    isInitialized,
    hasPermission,
    pushToken,
    initialize,
  };
}

