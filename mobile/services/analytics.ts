import { config } from '../constants/config';

class AnalyticsService {
  private isEnabled = false;
  private analyticsId: string;

  constructor() {
    this.analyticsId = config.googleAnalyticsId || '';
    this.isEnabled = !!this.analyticsId && config.isProduction;
  }

  // Initialize analytics
  initialize() {
    if (!this.isEnabled) {
      console.log('Analytics disabled (dev mode or no ID)');
      return;
    }

    // In a real implementation, you'd initialize Google Analytics here
    // For now, we'll just log events
    console.log('Analytics initialized');
  }

  // Track screen view
  trackScreenView(screenName: string, screenClass?: string) {
    if (!this.isEnabled) return;

    console.log('Analytics: Screen View', { screenName, screenClass });
    // In production, send to Google Analytics
    // Example: analytics().logScreenView({ screen_name: screenName, screen_class: screenClass });
  }

  // Track event
  trackEvent(eventName: string, parameters?: Record<string, any>) {
    if (!this.isEnabled) return;

    console.log('Analytics: Event', { eventName, parameters });
    // In production, send to Google Analytics
    // Example: analytics().logEvent(eventName, parameters);
  }

  // Track user action
  trackUserAction(action: string, category: string, label?: string, value?: number) {
    if (!this.isEnabled) return;

    this.trackEvent('user_action', {
      action,
      category,
      label,
      value,
    });
  }

  // Track route optimization
  trackRouteOptimization(eventCount: number, timeSaved: number, distance: number) {
    this.trackEvent('route_optimized', {
      event_count: eventCount,
      time_saved_minutes: timeSaved,
      total_distance_miles: distance,
    });
  }

  // Track event interaction
  trackEventInteraction(eventId: string, action: 'view' | 'skip' | 'add_to_route' | 'navigate') {
    this.trackUserAction(action, 'event', eventId);
  }

  // Track search
  trackSearch(query: string, resultCount: number) {
    this.trackEvent('search', {
      query,
      result_count: resultCount,
    });
  }

  // Track notification
  trackNotification(action: 'scheduled' | 'received' | 'opened', eventId?: string) {
    this.trackEvent('notification', {
      action,
      event_id: eventId,
    });
  }

  // Set user properties
  setUserProperty(name: string, value: string) {
    if (!this.isEnabled) return;

    console.log('Analytics: User Property', { name, value });
    // In production: analytics().setUserProperty(name, value);
  }

  // Set user ID
  setUserId(userId: string) {
    if (!this.isEnabled) return;

    console.log('Analytics: User ID', userId);
    // In production: analytics().setUserId(userId);
  }
}

export const analytics = new AnalyticsService();

