import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_SEARCHES_KEY = 'recent_searches';
const MAX_RECENT_SEARCHES = 5;

export interface RecentSearch {
  query: string;
  timestamp: number;
}

/**
 * Get recent searches from storage (last 5)
 */
export async function getRecentSearches(): Promise<string[]> {
  try {
    const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
    if (!stored) return [];
    
    const searches: RecentSearch[] = JSON.parse(stored);
    // Sort by timestamp (newest first) and return only queries
    return searches
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_RECENT_SEARCHES)
      .map(s => s.query);
  } catch (error) {
    console.error('Error loading recent searches:', error);
    return [];
  }
}

/**
 * Save a search query to recent searches
 */
export async function saveRecentSearch(query: string): Promise<void> {
  try {
    if (!query || query.trim().length === 0) return;
    
    const trimmedQuery = query.trim();
    const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
    let searches: RecentSearch[] = stored ? JSON.parse(stored) : [];
    
    // Remove duplicate if exists
    searches = searches.filter(s => s.query.toLowerCase() !== trimmedQuery.toLowerCase());
    
    // Add new search at the beginning
    searches.unshift({
      query: trimmedQuery,
      timestamp: Date.now(),
    });
    
    // Keep only last MAX_RECENT_SEARCHES
    searches = searches.slice(0, MAX_RECENT_SEARCHES);
    
    await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
  } catch (error) {
    console.error('Error saving recent search:', error);
  }
}

/**
 * Clear all recent searches
 */
export async function clearRecentSearches(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch (error) {
    console.error('Error clearing recent searches:', error);
  }
}


