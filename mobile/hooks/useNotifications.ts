import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { notificationService } from '../services/notifications';
import { Event } from '../types';
import { useAuth } from './useAuth';

// Type for notification request (avoid importing expo-notifications on web)
type NotificationRequest = {
  identifier: string;
  content: {
    title: string | null;
    body: string | null;
    data: any;
  };
  trigger: any;
};

export function useNotifications() {
  const { user } = useAuth();
  const [hasPermission, setHasPermission] = useState(false);
  const [scheduledNotifications, setScheduledNotifications] = useState<
    NotificationRequest[]
  >([]);

  useEffect(() => {
    // Only check permissions on native platforms
    if (Platform.OS !== 'web') {
      checkPermissions();
      loadScheduledNotifications();
    }
  }, []);

  const checkPermissions = async () => {
    const granted = await notificationService.requestPermissions();
    if (granted) {
      setHasPermission(true);
    }
  };

  const loadScheduledNotifications = async () => {
    const notifications = await notificationService.getScheduledNotifications();
    setScheduledNotifications(notifications);
  };

  const scheduleEventNotifications = async (events: Event[]) => {
    if (!hasPermission) {
      await checkPermissions();
      if (!hasPermission) {
        throw new Error('Notification permission not granted');
      }
    }

    const minutesBefore = user?.notificationPreferenceMinutes || 30;
    const notificationIds = await notificationService.scheduleMultipleNotifications(
      events,
      minutesBefore
    );
    await loadScheduledNotifications();
    return notificationIds;
  };

  const cancelEventNotification = async (eventId: string) => {
    await notificationService.cancelNotificationsForEvent(eventId);
    await loadScheduledNotifications();
  };

  const cancelAllNotifications = async () => {
    await notificationService.cancelAllNotifications();
    await loadScheduledNotifications();
  };

  return {
    hasPermission,
    scheduledNotifications,
    scheduleEventNotifications,
    cancelEventNotification,
    cancelAllNotifications,
    refresh: loadScheduledNotifications,
  };
}

