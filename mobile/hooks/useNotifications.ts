import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import { notificationService } from '../services/notifications';
import { Event } from '../types';
import { useAuth } from './useAuth';

export function useNotifications() {
  const { user } = useAuth();
  const [hasPermission, setHasPermission] = useState(false);
  const [scheduledNotifications, setScheduledNotifications] = useState<
    Notifications.NotificationRequest[]
  >([]);

  useEffect(() => {
    checkPermissions();
    loadScheduledNotifications();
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
      const granted = await checkPermissions();
      if (!granted) {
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

