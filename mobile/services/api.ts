import { config } from '../constants/config';
import * as SecureStore from 'expo-secure-store';
import { Event, RouteOptimizationResult } from '../types';

class ApiService {
  private async getAuthToken(): Promise<string | null> {
    return await SecureStore.getItemAsync('authToken');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getAuthToken();
    const url = `${config.apiUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
      });

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const error = await response.json();
          errorMessage = error.error || error.message || errorMessage;
        } catch {
          // If JSON parsing fails, use status text or default message
          errorMessage = response.statusText || errorMessage;
        }
        
        const error = new Error(errorMessage);
        // Report API errors (but not 4xx client errors)
        if (response.status >= 500) {
          this.reportError(error, { endpoint, method: options.method || 'GET', status: response.status });
        }
        throw error;
      }

      try {
        return await response.json();
      } catch (error) {
        const jsonError = new Error('Invalid JSON response from server');
        this.reportError(jsonError, { endpoint, method: options.method || 'GET' });
        throw jsonError;
      }
    } catch (error) {
      // Report network errors and other exceptions
      if (error instanceof Error && !error.message.includes('HTTP 4')) {
        this.reportError(error, { endpoint, method: options.method || 'GET' });
      }
      throw error;
    }
  }

  private async reportError(error: Error, context: { endpoint: string; method?: string; status?: number }) {
    try {
      await fetch(`${config.apiUrl}/api/report-error`, {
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
  }): Promise<{ events: Event[]; count: number }> {
    const params = new URLSearchParams();
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.zone) params.append('zone', filters.zone);
    if (filters?.search) params.append('search', filters.search);

    const query = params.toString();
    return this.request(`/calendar/events${query ? `?${query}` : ''}`);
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
}

export const apiService = new ApiService();

