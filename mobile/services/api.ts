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
      throw new Error(errorMessage);
    }

    try {
      return await response.json();
    } catch (error) {
      throw new Error('Invalid JSON response from server');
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

