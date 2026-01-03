import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Event } from '../types';

// Configure notification handler only on native platforms
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

class NotificationService {
  async requestPermissions(): Promise<boolean> {
    if (!Device.isDevice) {
      console.warn('Must use physical device for Push Notifications');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    // Configure for Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#457B9D',
      });
    }

    return true;
  }

  async scheduleEventNotification(
    event: Event,
    minutesBefore: number = 30
  ): Promise<string> {
    // Notifications are not available on web platform
    if (Platform.OS === 'web') {
      console.log('Notifications not available on web platform');
      return '';
    }

    // Notifications require a physical device
    if (!Device.isDevice) {
      console.warn('Notifications require a physical device');
      return '';
    }

    const notificationTime = new Date(event.startTime);
    notificationTime.setMinutes(notificationTime.getMinutes() - minutesBefore);

    // Don't schedule if notification time is in the past
    if (notificationTime < new Date()) {
      return '';
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `Event starting soon: ${event.title}`,
          body: `Starts in ${minutesBefore} minutes at ${event.location}`,
          data: { eventId: event.id, type: 'pre_event' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationTime,
        } as any,
      });

      return notificationId;
    } catch (error) {
      // Handle UnavailabilityError gracefully
      if (error instanceof Error && error.message.includes('not available')) {
        console.warn('Notifications not available:', error.message);
        return '';
      }
      throw error;
    }
  }

  async scheduleMultipleNotifications(
    events: Event[],
    minutesBefore: number = 30
  ): Promise<string[]> {
    // Notifications are not available on web platform
    if (Platform.OS === 'web') {
      console.log('Notifications not available on web platform, skipping scheduling');
      return [];
    }

    // Notifications require a physical device
    if (!Device.isDevice) {
      console.warn('Notifications require a physical device, skipping scheduling');
      return [];
    }

    const notificationIds: string[] = [];

    for (const event of events) {
      try {
        const id = await this.scheduleEventNotification(event, minutesBefore);
        if (id) {
          notificationIds.push(id);
        }
      } catch (error) {
        // Only log non-UnavailabilityError errors
        if (error instanceof Error && !error.message.includes('not available')) {
          console.error(`Error scheduling notification for event ${event.id}:`, error);
        }
      }
    }

    return notificationIds;
  }

  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  async cancelNotificationsForEvent(eventId: string): Promise<void> {
    const scheduled = await this.getScheduledNotifications();
    for (const notification of scheduled) {
      if (notification.content.data?.eventId === eventId) {
        await this.cancelNotification(notification.identifier);
      }
    }
  }
}

export const notificationService = new NotificationService();

