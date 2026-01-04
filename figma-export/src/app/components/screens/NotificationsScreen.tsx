import { useState } from 'react';
import { Bell, Clock, Check } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event } from '../../data/mockData';
import { EventCard } from '../EventCard';
import { MenuButton } from '../MenuButton';
import { AddEventButton } from '../AddEventButton';
import { AddEventModal } from '../AddEventModal';
import { formatDistanceToNow, format, isFuture } from 'date-fns';

interface NotificationsScreenProps {
  events: Event[];
  routeEvents: string[];
  onEventClick: (event: Event) => void;
  currentTab: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  onSignOut?: () => void;
  onSettingsClick?: () => void;
}

export function NotificationsScreen({
  events,
  routeEvents,
  onEventClick,
  currentTab,
  onTabChange,
  onSignOut,
  onSettingsClick
}: NotificationsScreenProps) {
  const [notificationTimings, setNotificationTimings] = useState<number[]>([30]); // Default 30 minutes
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const timingOptions = [
    { value: 0, label: '1m' },
    { value: 15, label: '15m' },
    { value: 30, label: '30m' },
    { value: 45, label: '45m' },
    { value: 60, label: '60m' }
  ];

  const toggleTiming = (minutes: number) => {
    setNotificationTimings(prev => {
      if (prev.includes(minutes)) {
        // Don't allow deselecting if it's the last one
        if (prev.length === 1) return prev;
        return prev.filter(t => t !== minutes);
      } else {
        return [...prev, minutes].sort((a, b) => a - b);
      }
    });
  };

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
      onSignOut={onSignOut}
      onSettingsClick={onSettingsClick}
      isMenuOpen={isMenuOpen}
      onMenuToggle={setIsMenuOpen}
    >
      <div className="p-4 space-y-6">
        {/* Notification Timing Settings */}
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3 mb-3">
            <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="font-medium text-gray-900 dark:text-white">
              Notify me
            </span>
          </div>
          <div className="flex items-center gap-2 mb-2">
            {timingOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => toggleTiming(option.value)}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  notificationTimings.includes(option.value)
                    ? 'bg-blue-600 text-white dark:bg-gray-600'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            {notificationTimings.length === 1 && notificationTimings[0] === 0
              ? 'when each event starts'
              : notificationTimings.length === 1 && notificationTimings[0] > 0
              ? `${notificationTimings[0]} minutes before each event starts`
              : 'before each event starts'}
          </p>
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
                // Get all notification times for this event based on selected timings
                const notificationTimes = notificationTimings.map(timing => {
                  if (timing === 0) {
                    return { time: event.startTime, minutes: 0 };
                  }
                  return {
                    time: new Date(event.startTime.getTime() - timing * 60 * 1000),
                    minutes: timing
                  };
                }).filter(nt => nt.time.getTime() > Date.now()) // Only show future notifications
                  .sort((a, b) => a.time.getTime() - b.time.getTime());

                const nextNotification = notificationTimes[0];
                const isNotificationSoon = nextNotification && (nextNotification.time.getTime() - Date.now() < 60 * 60 * 1000);
                
                return (
                  <div
                    key={event.id}
                    className={`bg-white dark:bg-gray-900 rounded-lg p-4 border ${
                      isNotificationSoon
                        ? 'border-orange-300 dark:border-orange-700/50 bg-orange-50 dark:bg-orange-900/10'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        isNotificationSoon
                          ? 'bg-orange-100 dark:bg-orange-900/30'
                          : 'bg-blue-100 dark:bg-gray-900/30'
                      }`}>
                        <Bell className={`w-5 h-5 ${
                          isNotificationSoon
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-blue-600 dark:text-gray-400'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {event.title}
                        </p>
                        {nextNotification ? (
                          <div className="flex items-center gap-2 mt-1">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span className={`text-sm ${
                              isNotificationSoon
                                ? 'text-orange-600 dark:text-orange-400 font-medium'
                                : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              {nextNotification.minutes === 0 
                                ? `Starts ${formatDistanceToNow(nextNotification.time, { addSuffix: true })}`
                                : `Notification ${formatDistanceToNow(nextNotification.time, { addSuffix: true })}`
                              }
                            </span>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            All notifications have passed
                          </p>
                        )}
                        {notificationTimes.length > 1 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {notificationTimes.length} notifications scheduled
                          </p>
                        )}
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Event starts at {format(event.startTime, 'h:mm a')}
                        </p>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => onEventClick(event)}
                      className="w-full text-sm text-blue-600 dark:text-gray-400 font-medium hover:underline"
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
                  className="bg-white dark:bg-gray-900 rounded-lg p-4 border border-gray-200 dark:border-gray-700 opacity-60"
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

      {/* Add Event Modal */}
      <AddEventModal
        isOpen={showAddEventModal}
        onClose={() => setShowAddEventModal(false)}
        onSuccess={() => {
          // Refresh events list after successful creation
          window.dispatchEvent(new CustomEvent('refreshEvents'));
        }}
      />

      {/* Floating Button Pair */}
      <MenuButton onClick={() => setIsMenuOpen(true)} />
      <AddEventButton onClick={() => setShowAddEventModal(true)} />
    </MobileLayout>
  );
}