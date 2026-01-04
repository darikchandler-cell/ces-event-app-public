import { User, Bell, MapPin, Database, Info, LogOut, RefreshCw, Trash2, Moon, Sun, Calendar, Shield, FileText } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event } from '../../data/mockData';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { getApiUrl } from '@/utils/api';
import { MenuButton } from '../MenuButton';
import { AddEventButton } from '../AddEventButton';
import { AddEventModal } from '../AddEventModal';
import { Slider } from '../ui/slider';

interface SettingsScreenProps {
  userEmail: string;
  onSignOut: () => void;
  onBack: () => void;
  skippedEvents: Event[];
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
  const [showSkippedEvents, setShowSkippedEvents] = useState(false);
  const [notificationTime, setNotificationTime] = useState(30);
  const [proximityRadius, setProximityRadius] = useState(5);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [versionInfo, setVersionInfo] = useState<{
    version: string;
    git?: { shortSha?: string; branch?: string };
    environment?: string;
  } | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const loadVersionInfo = async () => {
      try {
        const apiUrl = getApiUrl();
        const response = await fetch(`${apiUrl}/version`);
        if (response.ok) {
          const data = await response.json();
          setVersionInfo(data);
        } else {
          setVersionInfo({ version: '1.0.0' });
        }
      } catch (error) {
        console.error('Error loading version info:', error);
        setVersionInfo({ version: '1.0.0' });
      }
    };

    loadVersionInfo();
  }, []);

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

        {/* Settings Grid - Icon-based like events */}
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

          {/* Location */}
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

          {/* Appearance */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3 flex flex-col items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            ) : (
              <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            )}
            <span className="text-xs font-medium text-gray-900 dark:text-white">
              {theme === 'dark' ? 'Light' : 'Dark'} Mode
            </span>
          </button>

          {/* Calendar Sync */}
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-xs font-medium text-gray-900 dark:text-white">Sync</span>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {format(lastSync, 'MMM d • h:mm a')}
              </p>
              <button
                onClick={onSyncNow}
                className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 bg-blue-600 text-white rounded-md text-xs font-medium hover:bg-blue-700 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                Sync Now
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={() => setShowSkippedEvents(!showSkippedEvents)}
            className="w-full flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Skipped Events ({skippedEvents.length})
              </span>
            </div>
            <span className="text-gray-400 text-sm">
              {showSkippedEvents ? '−' : '+'}
            </span>
          </button>

          {showSkippedEvents && skippedEvents.length > 0 && (
            <div className="space-y-2 pl-4">
              {skippedEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex items-start justify-between gap-2 p-2 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                      {event.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {event.location}
                    </p>
                  </div>
                  <button
                    onClick={() => onRestoreEvent(event.id)}
                    className="px-2 py-1 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors flex-shrink-0"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}

          {showSkippedEvents && skippedEvents.length === 0 && (
            <div className="p-3 text-center bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400">No skipped events</p>
            </div>
          )}

          <button className="w-full flex items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <Trash2 className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Clear Cache</span>
          </button>
        </div>

        {/* About Section */}
        <div className="space-y-2">
          <div className="p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              <span className="text-xs font-medium text-gray-900 dark:text-white">Version</span>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {versionInfo?.version || '1.0.0'}
              {versionInfo?.git?.shortSha && ` (${versionInfo.git.shortSha})`}
            </div>
            {versionInfo?.git?.branch && (
              <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Branch: {versionInfo.git.branch}
              </div>
            )}
          </div>

          <button className="w-full flex items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <Shield className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Privacy Policy</span>
          </button>

          <button className="w-full flex items-center gap-2 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <FileText className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            <span className="text-sm font-medium text-gray-900 dark:text-white">Terms of Service</span>
          </button>
        </div>

        {/* Sign Out */}
        <button
          onClick={onSignOut}
          className="w-full bg-red-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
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
