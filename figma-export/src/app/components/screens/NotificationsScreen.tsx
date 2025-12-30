import { Bell, Clock, Check } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event } from '../../data/mockData';
import { EventCard } from '../EventCard';
import { formatDistanceToNow, format, isFuture } from 'date-fns';

interface NotificationsScreenProps {
  events: Event[];
  routeEvents: string[];
  onEventClick: (event: Event) => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
}

export function NotificationsScreen({
  events,
  routeEvents,
  onEventClick,
  currentTab,
  onTabChange
}: NotificationsScreenProps) {
  const upcomingEvents = events
    .filter(e => routeEvents.includes(e.id) && isFuture(e.startTime))
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

  const pastEvents = events
    .filter(e => routeEvents.includes(e.id) && !isFuture(e.startTime))
    .sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

  return (
    <MobileLayout
      currentTab={currentTab}
      onTabChange={onTabChange}
      headerTitle="Notifications"
      showHeader={true}
    >
      <div className="p-4 space-y-6">
        {/* Info Banner */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Get notified before events start
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                You'll receive notifications 30 minutes before each event in your route
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Notifications */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Upcoming ({upcomingEvents.length})
          </h2>
          
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No upcoming notifications</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Add events to your route to get notified
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((event) => {
                const notificationTime = new Date(event.startTime.getTime() - 30 * 60 * 1000);
                const isNotificationSoon = notificationTime.getTime() - Date.now() < 60 * 60 * 1000;
                
                return (
                  <div
                    key={event.id}
                    className={`bg-white dark:bg-[#1a1a24] rounded-lg p-4 border ${
                      isNotificationSoon
                        ? 'border-orange-300 dark:border-orange-700/50 bg-orange-50 dark:bg-orange-900/10'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isNotificationSoon
                          ? 'bg-orange-100 dark:bg-orange-900/30'
                          : 'bg-blue-100 dark:bg-blue-900/30'
                      }`}>
                        <Bell className={`w-5 h-5 ${
                          isNotificationSoon
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-blue-600 dark:text-blue-400'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {event.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span className={`text-sm ${
                            isNotificationSoon
                              ? 'text-orange-600 dark:text-orange-400 font-medium'
                              : 'text-gray-600 dark:text-gray-400'
                          }`}>
                            Notification {formatDistanceToNow(notificationTime, { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Event starts at {format(event.startTime, 'h:mm a')}
                        </p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => onEventClick(event)}
                      className="w-full text-sm text-blue-600 dark:text-blue-400 font-medium hover:underline"
                    >
                      View Event
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Notification History */}
        {pastEvents.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              History
            </h2>
            
            <div className="space-y-3">
              {pastEvents.map((event) => (
                <div
                  key={event.id}
                  className="bg-white dark:bg-[#1a1a24] rounded-lg p-4 border border-gray-200 dark:border-gray-800 opacity-60"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {event.title}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Sent {formatDistanceToNow(event.startTime, { addSuffix: true })}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {format(event.startTime, 'MMM d • h:mm a')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MobileLayout>
  );
}