import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Check if localStorage is available and accessible
 */
const isLocalStorageAvailable = (): boolean => {
  if (Platform.OS !== 'web') {
    return false;
  }
  
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    // SecurityError in private browsing mode, or other errors
    console.warn('⚠️ localStorage not available:', e);
    return false;
  }
};

/**
 * Cross-platform storage utility
 * Uses SecureStore on native, localStorage on web
 */
export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        if (!isLocalStorageAvailable()) {
          console.warn('⚠️ localStorage not available, cannot get item:', key);
          return null;
        }
        const value = localStorage.getItem(key);
        return value;
      } else {
        const value = await SecureStore.getItemAsync(key);
        return value;
      }
    } catch (error) {
      console.error(`❌ Error getting item ${key}:`, error);
      return null;
    }
  },

  async setItem(key: string, value: string, retries: number = 3): Promise<void> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        if (Platform.OS === 'web') {
          if (!isLocalStorageAvailable()) {
            throw new Error('localStorage not available');
          }
          localStorage.setItem(key, value);
          // Verify it was stored
          const stored = localStorage.getItem(key);
          if (stored !== value) {
            throw new Error(`Storage verification failed: stored value doesn't match`);
          }
          console.log(`✅ Stored ${key} successfully (web)`);
          return;
        } else {
          await SecureStore.setItemAsync(key, value);
          // Verify it was stored
          const stored = await SecureStore.getItemAsync(key);
          if (stored !== value) {
            throw new Error(`Storage verification failed: stored value doesn't match`);
          }
          console.log(`✅ Stored ${key} successfully (native, attempt ${attempt})`);
          return;
        }
      } catch (error: any) {
        lastError = error;
        console.warn(`⚠️ Storage attempt ${attempt}/${retries} failed for ${key}:`, error?.message || error);
        if (attempt < retries) {
          // Wait a bit before retrying
          await new Promise(resolve => setTimeout(resolve, 100 * attempt));
        }
      }
    }
    
    // All retries failed
    console.error(`❌ Failed to store ${key} after ${retries} attempts:`, lastError);
    throw lastError || new Error(`Failed to store ${key} after ${retries} attempts`);
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (!isLocalStorageAvailable()) {
          console.warn('⚠️ localStorage not available, cannot remove item:', key);
          return;
        }
        localStorage.removeItem(key);
      } else {
        await SecureStore.deleteItemAsync(key);
      }
      console.log(`✅ Removed ${key} successfully`);
    } catch (error) {
      console.error(`❌ Error removing item ${key}:`, error);
      throw error;
    }
  },

  /**
   * Verify that storage is working by testing read/write
   */
  async testStorage(): Promise<boolean> {
    try {
      const testKey = '__storage_test__';
      const testValue = `test_${Date.now()}`;
      
      await this.setItem(testKey, testValue);
      const retrieved = await this.getItem(testKey);
      
      if (retrieved === testValue) {
        await this.removeItem(testKey);
        console.log('✅ Storage test passed');
        return true;
      } else {
        console.error('❌ Storage test failed: value mismatch');
        return false;
      }
    } catch (error) {
      console.error('❌ Storage test failed:', error);
      return false;
    }
  },
};


