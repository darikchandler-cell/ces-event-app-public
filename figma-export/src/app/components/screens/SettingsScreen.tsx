import { User, Bell, MapPin } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { useState } from 'react';
import { MenuButton } from '../MenuButton';
import { AddEventButton } from '../AddEventButton';
import { AddEventModal } from '../AddEventModal';
import { Slider } from '../ui/slider';

interface SettingsScreenProps {
  userEmail: string;
  onSignOut: () => void;
  onBack: () => void;
  skippedEvents: any[];
  onRestoreEvent: (eventId: string) => void;
  lastSync: Date;
  onSyncNow: () => void;
}

export function SettingsScreen({
  userEmail,
  onSignOut,
  onBack,
  skippedEvents,
  onRestoreEvent,
  lastSync,
  onSyncNow
}: SettingsScreenProps) {
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [notificationTime, setNotificationTime] = useState(30);
  const [proximityRadius, setProximityRadius] = useState(5);

  return (
    <MobileLayout
      showHeader={true}
      headerTitle="Settings"
      showBackButton={true}
      onBack={onBack}
      showTabBar={false}
    >
      <div className="p-4 space-y-4 pb-24">
        {/* Account Info */}
        <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="w-10 h-10 bg-blue-100 dark:bg-gray-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-blue-600 dark:text-gray-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{userEmail}</p>
          </div>
        </div>

        {/* Settings Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Notifications */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
            <div className="flex items-center gap-2 mb-2">
              <Bell className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-xs font-medium text-gray-900 dark:text-white">Notifications</span>
            </div>
            <div className="space-y-2">
              <Slider
                min={15}
                max={60}
                step={15}
                value={[notificationTime]}
                onValueChange={(values) => setNotificationTime(values[0])}
              />
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">15</span>
                <span className="font-medium text-blue-600 dark:text-gray-400">{notificationTime}m</span>
                <span className="text-gray-500 dark:text-gray-400">60</span>
              </div>
            </div>
          </div>

          {/* Proximity */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-xs font-medium text-gray-900 dark:text-white">Proximity</span>
            </div>
            <div className="space-y-2">
              <Slider
                min={1}
                max={10}
                step={1}
                value={[proximityRadius]}
                onValueChange={(values) => setProximityRadius(values[0])}
              />
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">1mi</span>
                <span className="font-medium text-blue-600 dark:text-gray-400">{proximityRadius}mi</span>
                <span className="text-gray-500 dark:text-gray-400">10mi</span>
              </div>
            </div>
          </div>
        </div>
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
      <MenuButton onClick={() => {}} />
      <AddEventButton onClick={() => setShowAddEventModal(true)} />
    </MobileLayout>
  );
}
