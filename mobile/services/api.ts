import { config } from '../constants/config';
import { storage } from '../utils/storage';
import { Event, RouteOptimizationResult } from '../types';
import { authService } from './auth';

class ApiService {
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;

  private async getAuthToken(): Promise<string | null> {
    return await storage.getItem('authToken');
  }

  private async refreshTokenIfNeeded(): Promise<boolean> {
    // If already refreshing, wait for the existing refresh
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    // Start refresh process
    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        const refreshToken = await storage.getItem('refreshToken');
        if (!refreshToken) {
          return false;
        }

        const result = await authService.refreshToken(refreshToken);
        await storage.setItem('authToken', result.token);
        await storage.setItem('refreshToken', result.refreshToken);
        return true;
      } catch (error: any) {
        console.error('Token refresh failed:', error);
        // Only clear tokens if refresh token is actually invalid (401)
        // Don't clear on network errors or other temporary failures
        if (error?.statusCode === 401 || error?.message?.includes('401') || error?.message?.includes('Invalid or expired refresh token')) {
          console.log('🔄 Refresh token is invalid (401), clearing tokens');
          await storage.removeItem('authToken');
          await storage.removeItem('refreshToken');
        } else {
          // Network error or other issue - keep tokens, might be temporary
          console.log('⚠️ Refresh failed but keeping tokens (might be network issue):', error?.message);
        }
        return false;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getAuthToken();
    const url = `${config.apiUrl}${endpoint}`;
    const timeout = 30000; // 30 seconds timeout

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // Handle 401 Unauthorized - try to refresh token and retry
        if (response.status === 401) {
          const refreshed = await this.refreshTokenIfNeeded();
          if (refreshed) {
            // Retry the request with the new token
            const newToken = await this.getAuthToken();
            const retryResponse = await fetch(url, {
              ...options,
              signal: controller.signal,
              headers: {
                'Content-Type': 'application/json',
                ...(newToken && { Authorization: `Bearer ${newToken}` }),
                ...options.headers,
              },
            });

            clearTimeout(timeoutId);

            if (!retryResponse.ok) {
              // If retry still fails, handle as normal error
              let errorMessage = `HTTP ${retryResponse.status}`;
              try {
                const error = await retryResponse.json();
                errorMessage = error.error || error.message || errorMessage;
              } catch {
                errorMessage = retryResponse.statusText || errorMessage;
              }

              const error = new Error('Your session has expired. Please sign in again.');
              (error as any).originalMessage = errorMessage;
              (error as any).statusCode = retryResponse.status;
              throw error;
            }

            // Successfully retried, return the response
            try {
              return await retryResponse.json();
            } catch {
              const jsonError = new Error('Invalid response from server. Please try again.');
              this.reportError(jsonError, { endpoint, method: options.method || 'GET' });
              throw jsonError;
            }
          } else {
            // Refresh failed, user needs to sign in again
            const error = new Error('Your session has expired. Please sign in again.');
            (error as any).statusCode = 401;
            throw error;
          }
        }

        // Handle other errors
        let errorMessage = `HTTP ${response.status}`;
        try {
          const error = await response.json();
          errorMessage = error.error || error.message || errorMessage;
        } catch {
          // If JSON parsing fails, use status text or default message
          errorMessage = response.statusText || errorMessage;
        }
        
        // Create user-friendly error messages
        let userMessage = errorMessage;
        if (response.status === 403) {
          userMessage = 'You don\'t have permission to perform this action.';
        } else if (response.status === 404) {
          userMessage = 'The requested resource was not found.';
        } else if (response.status === 429) {
          userMessage = 'Too many requests. Please try again later.';
        } else if (response.status >= 500) {
          userMessage = 'Server error. Please try again later.';
        }
        
        const error = new Error(userMessage);
        (error as any).originalMessage = errorMessage;
        (error as any).statusCode = response.status;
        
        // Report API errors (but not 4xx client errors)
        if (response.status >= 500) {
          this.reportError(error, { endpoint, method: options.method || 'GET', status: response.status });
        }
        throw error;
      }

      try {
        return await response.json();
      } catch (error) {
        const jsonError = new Error('Invalid response from server. Please try again.');
        this.reportError(jsonError, { endpoint, method: options.method || 'GET' });
        throw jsonError;
      }
    } catch (error) {
      clearTimeout(timeoutId);
      
      // Handle timeout and network errors
      if (error instanceof Error) {
        if (error.name === 'AbortError' || error.message.includes('timeout')) {
          const timeoutError = new Error('Request timed out. Please check your connection and try again.');
          this.reportError(timeoutError, { endpoint, method: options.method || 'GET' });
          throw timeoutError;
        }
        
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          const networkError = new Error('Network error. Please check your internet connection.');
          this.reportError(networkError, { endpoint, method: options.method || 'GET' });
          throw networkError;
        }
        
        // Report other errors (but not 4xx client errors)
        if (!error.message.includes('HTTP 4') && !(error as any).statusCode) {
          this.reportError(error, { endpoint, method: options.method || 'GET' });
        }
      }
      
      throw error;
    }
  }

  private async reportError(error: Error, context: { endpoint: string; method?: string; status?: number }) {
    try {
      await fetch(`${config.apiUrl}/report-error`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          error: {
            message: error.message,
            stack: error.stack,
            name: error.name,
          },
          context: {
            endpoint: context.endpoint,
            method: context.method,
            additionalInfo: {
              status: context.status,
            },
          },
          severity: context.status && context.status >= 500 ? 'high' : 'medium',
          source: 'mobile',
        }),
      });
    } catch (reportError) {
      // Silently fail error reporting to avoid infinite loops
      console.error('Failed to report error:', reportError);
    }
  }

  // Calendar endpoints
  async syncCalendar(): Promise<{ success: boolean; synced: number; updated: number }> {
    return this.request('/calendar/sync', { method: 'POST' });
  }

  async getEvents(filters?: {
    startDate?: string;
    endDate?: string;
    zone?: string;
    search?: string;
    limit?: number;
    page?: number;
    includeSkipped?: boolean;
  }): Promise<{ events: Event[]; count: number; total?: number; page?: number; totalPages?: number; limit?: number; hasMore?: boolean; diagnostic?: any }> {
    const params = new URLSearchParams();
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.zone) params.append('zone', filters.zone);
    if (filters?.search) params.append('search', filters.search);
    // Always append includeSkipped to explicitly control behavior
    // Default to 'true' (include all events) if not specified
    // This ensures the API includes all events by default
    const includeSkippedValue = filters?.includeSkipped !== undefined ? filters.includeSkipped : true;
    params.append('includeSkipped', includeSkippedValue ? 'true' : 'false');
    console.log(`[API] getEvents: includeSkipped=${includeSkippedValue}, appending includeSkipped=${includeSkippedValue ? 'true' : 'false'}`);
    
    // CRITICAL: Always request maximum events (500) to get all events
    // This ensures we fetch all 160+ events, not just 12
    const limit = filters?.limit || 500;
    params.append('limit', limit.toString());
    console.log(`[API] getEvents: Setting limit=${limit} to fetch all events (filters.limit=${filters?.limit || 'undefined'})`);
    
    // Add page parameter if provided
    if (filters?.page) {
      params.append('page', filters.page.toString());
    }

    const query = params.toString();
    const response = await this.request<{ events: Event[]; count: number; total?: number; page?: number; totalPages?: number }>(`/calendar/events?${query}`);
    console.log(`[API] getEvents response: ${response.events?.length || 0} events, total: ${response.total || 'N/A'}, count: ${response.count || 'N/A'}, page: ${response.page || 'N/A'}, totalPages: ${response.totalPages || 'N/A'}`);
    
    // Warn if there are more events than returned
    if (response.total && response.total > response.events.length) {
      console.warn(`[API] getEvents: Only returned ${response.events.length} of ${response.total} total events. Pagination may be needed.`);
    }
    
    return response;
  }

  // Route endpoints
  async optimizeRoute(
    eventIds: string[],
    currentLocation?: { lat: number; lng: number }
  ): Promise<RouteOptimizationResult> {
    return this.request('/routes/optimize', {
      method: 'POST',
      body: JSON.stringify({ eventIds, currentLocation }),
    });
  }

  async getNearbyEvents(
    lat: number,
    lng: number,
    radius: number = 5
  ): Promise<{ events: Event[]; count: number }> {
    return this.request(`/routes/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  }

  // Push notification registration
  async registerPushToken(expoPushToken: string, deviceId: string, platform: 'ios' | 'android' | 'web'): Promise<void> {
    return this.request('/events/push?action=register', {
      method: 'POST',
      body: JSON.stringify({ expoPushToken, deviceId, platform }),
    });
  }

  // User actions
  async skipEvent(eventId: string): Promise<void> {
    return this.request('/user/skip-event', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  }

  async restoreEvent(eventId: string): Promise<void> {
    return this.request('/user/restore-event', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  }

  async starEvent(eventId: string): Promise<void> {
    return this.request('/user/star-event', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  }

  async unstarEvent(eventId: string): Promise<void> {
    return this.request('/user/unstar-event', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    });
  }

  // Routes
  async saveRoute(name: string, eventIds: string[], optimizedOrder: number[]): Promise<{ routeId: string }> {
    return this.request('/routes/save', {
      method: 'POST',
      body: JSON.stringify({ name, eventIds, optimizedOrder }),
    });
  }

  async getRoutes(): Promise<{ routes: any[] }> {
    return this.request('/routes/list');
  }

  async deleteRoute(routeId: string): Promise<void> {
    return this.request(`/routes/delete?routeId=${routeId}`, {
      method: 'DELETE',
    });
  }

  // Parking
  async getNearbyParking(
    lat: number,
    lng: number,
    radius: number = 1000
  ): Promise<{ parkingLocations: any[]; count: number }> {
    return this.request(`/parking/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  }

  async getClosestParking(
    lat?: number,
    lng?: number,
    address?: string,
    maxDistance: number = 10
  ): Promise<{ parking: { name: string; lat: number; lng: number; distance: number; isMGM: boolean; isFree: boolean } | null }> {
    if (lat !== undefined && lng !== undefined) {
      return this.request(`/parking/closest?lat=${lat}&lng=${lng}&maxDistance=${maxDistance}`);
    } else if (address) {
      return this.request(`/parking/closest?address=${encodeURIComponent(address)}&maxDistance=${maxDistance}`);
    } else {
      throw new Error('Either coordinates (lat, lng) or address must be provided');
    }
  }
}

export const apiService = new ApiService();

