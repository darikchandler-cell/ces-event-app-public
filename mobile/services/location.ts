import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_PERMISSION_KEY = 'location_permission_status';

class LocationService {
  private permissionStatus: Location.PermissionStatus | null = null;
  private permissionCheckPromise: Promise<Location.PermissionStatus> | null = null;

  /**
   * Request location permission once and cache the result.
   * Subsequent calls will return the cached status without prompting again.
   */
  async requestPermissionOnce(): Promise<Location.PermissionStatus> {
    // If we already have a permission check in progress, return that promise
    if (this.permissionCheckPromise) {
      return this.permissionCheckPromise;
    }

    // Check cache first
    try {
      const cachedStatus = await AsyncStorage.getItem(LOCATION_PERMISSION_KEY);
      if (cachedStatus) {
        const status = cachedStatus as Location.PermissionStatus;
        // Only use cached status if it's a final state (granted or denied)
        if (status === 'granted' || status === 'denied') {
          this.permissionStatus = status;
          return status;
        }
      }
    } catch (error) {
      console.error('Error reading location permission cache:', error);
    }

    // Request permission
    this.permissionCheckPromise = (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        this.permissionStatus = status;

        // Cache the result
        try {
          await AsyncStorage.setItem(LOCATION_PERMISSION_KEY, status);
        } catch (error) {
          console.error('Error caching location permission:', error);
        }

        return status;
      } catch (error) {
        console.error('Error requesting location permission:', error);
        return 'denied' as Location.PermissionStatus;
      } finally {
        // Clear the promise so we can check again if needed
        this.permissionCheckPromise = null;
      }
    })();

    return this.permissionCheckPromise;
  }

  /**
   * Get current location if permission is granted.
   */
  async getCurrentLocation(): Promise<Location.LocationObject | null> {
    const status = await this.requestPermissionOnce();
    if (status !== 'granted') {
      return null;
    }

    try {
      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  /**
   * Clear cached permission status (useful if user changes permission in settings).
   */
  async clearCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(LOCATION_PERMISSION_KEY);
      this.permissionStatus = null;
    } catch (error) {
      console.error('Error clearing location permission cache:', error);
    }
  }

  /**
   * Get cached permission status without requesting.
   */
  async getCachedStatus(): Promise<Location.PermissionStatus | null> {
    if (this.permissionStatus) {
      return this.permissionStatus;
    }

    try {
      const cachedStatus = await AsyncStorage.getItem(LOCATION_PERMISSION_KEY);
      if (cachedStatus) {
        return cachedStatus as Location.PermissionStatus;
      }
    } catch (error) {
      console.error('Error reading location permission cache:', error);
    }

    return null;
  }
}

export const locationService = new LocationService();

