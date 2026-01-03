import AsyncStorage from '@react-native-async-storage/async-storage';

const ROUTE_EVENT_IDS_KEY = 'current_route_event_ids';

/**
 * Save current route event IDs to storage
 */
export async function saveRouteEventIds(eventIds: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(ROUTE_EVENT_IDS_KEY, JSON.stringify(eventIds));
  } catch (error) {
    console.error('Error saving route event IDs:', error);
  }
}

/**
 * Get current route event IDs from storage
 */
export async function getRouteEventIds(): Promise<string[]> {
  try {
    const stored = await AsyncStorage.getItem(ROUTE_EVENT_IDS_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return [];
  } catch (error) {
    console.error('Error getting route event IDs:', error);
    return [];
  }
}

/**
 * Clear route event IDs from storage
 */
export async function clearRouteEventIds(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ROUTE_EVENT_IDS_KEY);
  } catch (error) {
    console.error('Error clearing route event IDs:', error);
  }
}


