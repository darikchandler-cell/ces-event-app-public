import { User, Bell, MapPin, Database, Info, LogOut, RefreshCw, Trash2, Moon, Sun } from 'lucide-react';
import { MobileLayout } from '../MobileLayout';
import { Event } from '../../data/mockData';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';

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
  const [versionInfo, setVersionInfo] = useState<{
    version: string;
    git?: { shortSha?: string; branch?: string };
    environment?: string;
  } | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const loadVersionInfo = async () => {
      try {
        // Use the API URL from environment or default to localhost
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
        const response = await fetch(`${apiUrl}/version`);
        if (response.ok) {
          const data = await response.json();
          setVersionInfo(data);
        } else {
          // Fallback to package.json version
          setVersionInfo({ version: '1.0.0' });
        }
      } catch (error) {
        console.error('Error loading version info:', error);
        // Fallback to package.json version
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
      <div className="p-4 space-y-6 pb-24">
        {/* Account Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Account
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f]">
            <div className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
                <p className="font-medium text-gray-900 dark:text-white">{userEmail}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Notifications Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Notifications
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f]">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="font-medium text-gray-900 dark:text-white">
                    Notification Timing
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <input
                  type="range"
                  min="15"
                  max="60"
                  step="15"
                  value={notificationTime}
                  onChange={(e) => setNotificationTime(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                  <span>15 min</span>
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {notificationTime} min before
                  </span>
                  <span>60 min</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Location Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Location
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f]">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="font-medium text-gray-900 dark:text-white">
                    Proximity Radius
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={proximityRadius}
                  onChange={(e) => setProximityRadius(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                  <span>1 mile</span>
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {proximityRadius} miles
                  </span>
                  <span>10 miles</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Appearance Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Appearance
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f]">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5 text-gray-700" />
                ) : (
                  <Moon className="w-5 h-5 text-gray-600" />
                )}
                <span className="font-medium text-gray-900 dark:text-white">
                  Dark Mode
                </span>
              </div>
              <div className={`w-11 h-6 rounded-full transition-colors ${
                theme === 'dark' ? 'bg-blue-600' : 'bg-gray-300'
              }`}>
                <div className={`w-5 h-5 rounded-full bg-white transition-transform mt-0.5 ${
                  theme === 'dark' ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                }`} />
              </div>
            </button>
          </div>
        </section>

        {/* Data Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Data & Sync
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f] divide-y divide-gray-200 dark:divide-[#2d4a6f]">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Calendar Sync</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Last sync: {format(lastSync, 'MMM d • h:mm a')}
                  </p>
                </div>
                <button
                  onClick={onSyncNow}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-sm font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
                >
                  <RefreshCw className="w-4 h-4" />
                  Sync Now
                </button>
              </div>
            </div>
            
            <button className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
              <Trash2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              <span className="text-gray-900 dark:text-white">Clear Cached Events</span>
            </button>
          </div>
        </section>

        {/* Skipped Events Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            Skipped Events
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f]">
            <button
              onClick={() => setShowSkippedEvents(!showSkippedEvents)}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <span className="text-gray-900 dark:text-white">
                  View Skipped Events ({skippedEvents.length})
                </span>
              </div>
              <span className="text-gray-400">
                {showSkippedEvents ? '−' : '+'}
              </span>
            </button>
            
            {showSkippedEvents && skippedEvents.length > 0 && (
              <div className="border-t border-gray-200 dark:border-[#2d4a6f] p-4 space-y-2">
                {skippedEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {event.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {event.location}
                      </p>
                    </div>
                    <button
                      onClick={() => onRestoreEvent(event.id)}
                      className="px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-md text-xs font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg flex-shrink-0"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            {showSkippedEvents && skippedEvents.length === 0 && (
              <div className="border-t border-gray-200 dark:border-[#2d4a6f] p-4 text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No skipped events
                </p>
              </div>
            )}
          </div>
        </section>

        {/* About Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
            About
          </h2>
          <div className="bg-white dark:bg-[#1e2a3a] rounded-lg border border-gray-200 dark:border-[#2d4a6f] divide-y divide-gray-200 dark:divide-[#2d4a6f]">
            <div className="w-full p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Info className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                <span className="text-gray-900 dark:text-white">App Version</span>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {versionInfo?.version || '1.0.0'}
                  {versionInfo?.git?.shortSha && ` (${versionInfo.git.shortSha})`}
                </div>
                {versionInfo?.git?.branch && (
                  <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                    Branch: {versionInfo.git.branch}
                  </div>
                )}
                {versionInfo?.environment && versionInfo.environment !== 'production' && (
                  <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                    Env: {versionInfo.environment}
                  </div>
                )}
              </div>
            </div>
            <button className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              <span className="text-gray-900 dark:text-white">Privacy Policy</span>
            </button>
            <button className="w-full p-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              <span className="text-gray-900 dark:text-white">Terms of Service</span>
            </button>
          </div>
        </section>

        {/* Sign Out Button */}
        <button
          onClick={onSignOut}
          className="w-full bg-red-500 text-white py-3 px-4 rounded-lg font-semibold hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </MobileLayout>
  );
}