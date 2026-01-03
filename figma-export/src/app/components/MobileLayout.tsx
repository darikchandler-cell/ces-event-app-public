import { ReactNode, useState, useEffect } from 'react';
import { Calendar, Map, List, Bell, Settings, ArrowLeft, Search, Camera, X } from 'lucide-react';
import appLogo from '@/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png';

interface MobileLayoutProps {
  children: ReactNode;
  currentTab?: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange?: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  showHeader?: boolean;
  headerTitle?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  showTabBar?: boolean;
  headerActions?: ReactNode;
  // Search bar props
  showSearchBar?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onCameraClick?: () => void;
  searchPlaceholder?: string;
}

export function MobileLayout({
  children,
  currentTab,
  onTabChange,
  showHeader = true,
  headerTitle,
  showBackButton = false,
  onBack,
  showTabBar = true,
  headerActions,
  showSearchBar = false,
  searchValue = '',
  onSearchChange,
  onCameraClick,
  searchPlaceholder = 'Search events...'
}: MobileLayoutProps) {
  const [showTechStack, setShowTechStack] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-[#0a0a0f] max-w-md mx-auto">
      {/* Header */}
      {showHeader && (
        <header className="bg-white dark:bg-[#1a1a24] border-b border-gray-200 dark:border-gray-800 px-4 py-3 shadow-sm">
          {showSearchBar ? (
            <div className="flex items-center gap-2">
              {/* CB Bible Icon on the left */}
              <button
                onClick={() => setShowTechStack(true)}
                className="flex-shrink-0 h-[38px] w-[38px] rounded-lg bg-white dark:bg-white flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity cursor-pointer"
              >
                <img src={appLogo} alt="CES Navigator Logo" className="w-full h-full object-cover" />
              </button>
              {/* Camera Icon */}
              {onCameraClick && (
                <button
                  onClick={onCameraClick}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors flex-shrink-0"
                >
                  <Camera className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                </button>
              )}
              {/* Full Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-[#1a1a24] text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all text-sm"
                />
                {searchValue && onSearchChange && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
              {/* Header Actions on the right */}
              {headerActions}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {showBackButton && onBack && (
                  <button
                    onClick={onBack}
                    className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  </button>
                )}
                {/* Show CB icon for all tabs (map, plan, notifications) with white text */}
                {currentTab === 'map' || currentTab === 'plan' || currentTab === 'notifications' ? (
                  <>
                    <button
                      onClick={() => setShowTechStack(true)}
                      className="flex-shrink-0 h-[38px] w-[38px] rounded-lg bg-white dark:bg-white flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <img src={appLogo} alt="CES Navigator Logo" className="w-full h-full object-cover" />
                    </button>
                    <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                      {headerTitle || 'CES Navigator'}
                    </h1>
                  </>
                ) : (
                  <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {headerTitle || 'CES Navigator'}
                  </h1>
                )}
              </div>
              {headerActions}
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto" style={{ scrollbarGutter: 'stable' }}>
        {children}
      </main>

      {/* Tab Bar */}
      {showTabBar && onTabChange && (
        <nav className="bg-white dark:bg-[#1a1a24] border-t border-gray-200 dark:border-gray-800 px-2 py-2 safe-area-inset-bottom shadow-lg">
          <div className="flex items-center justify-around">
            <TabButton
              icon={Calendar}
              label="Events"
              active={currentTab === 'events'}
              onClick={() => onTabChange('events')}
            />
            <TabButton
              icon={Map}
              label="Map"
              active={currentTab === 'map'}
              onClick={() => onTabChange('map')}
            />
            <TabButton
              icon={List}
              label="Plan"
              active={currentTab === 'plan'}
              onClick={() => onTabChange('plan')}
            />
            <TabButton
              icon={Bell}
              label="Alerts"
              active={currentTab === 'notifications'}
              onClick={() => onTabChange('notifications')}
            />
          </div>
        </nav>
      )}

      {/* Tech Stack Popup */}
      {showTechStack && (
        <TechStackPopup onClose={() => setShowTechStack(false)} />
      )}
    </div>
  );
}

interface TabButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: number;
}

function TabButton({ icon: Icon, label, active, onClick, badge }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-lg min-w-[60px]
        transition-colors relative
        ${active
          ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
        }
      `}
    >
      <Icon className="w-5 h-5" />
      {/* Label hidden - showing only icons */}
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  );
}

interface TechStackPopupProps {
  onClose: () => void;
}

function TechStackPopup({ onClose }: TechStackPopupProps) {
  const [versionInfo, setVersionInfo] = useState<{
    version?: string;
    git?: { shortSha?: string; branch?: string; commitSha?: string };
    vercel?: { url?: string; deploymentUrl?: string; isVercel?: boolean };
    environment?: string;
  } | null>(null);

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
          // Fallback to default version
          setVersionInfo({ version: '1.0.0' });
        }
      } catch (error) {
        console.error('Error loading version info:', error);
        // Fallback to default version
        setVersionInfo({ version: '1.0.0' });
      }
    };

    loadVersionInfo();
  }, []);

  const techStack = {
    mobile: [
      'React Native (Expo)',
      'TypeScript',
      'React Navigation',
      'Expo Location',
      'Expo Notifications',
      'React Native Maps'
    ],
    backend: [
      'Vercel Serverless Functions',
      'Neon PostgreSQL',
      'Google Calendar API',
      'Google Maps API',
      'JWT Authentication'
    ]
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1a1a24] rounded-2xl shadow-2xl max-w-sm w-full mx-4 max-h-[80vh] overflow-y-auto border border-gray-200 dark:border-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-[#1a1a24] border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Tech Stack</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6">
          {/* Mobile Section */}
          <div>
            <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-3">
              Mobile
            </h3>
            <ul className="space-y-2">
              {techStack.mobile.map((tech, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-gray-700 dark:text-gray-300"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400 flex-shrink-0" />
                  <span className="text-sm">{tech}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Backend Section */}
          <div>
            <h3 className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide mb-3">
              Backend
            </h3>
            <ul className="space-y-2">
              {techStack.backend.map((tech, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-gray-700 dark:text-gray-300"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 dark:bg-purple-400 flex-shrink-0" />
                  <span className="text-sm">{tech}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#0a0a0f] rounded-b-2xl">
          <p className="text-xs text-center text-gray-500 dark:text-gray-400 mb-2">
            CES Event Navigator
          </p>
          {versionInfo && (
            <div className="space-y-1 text-center">
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Version {versionInfo.version || '1.0.0'}
                {versionInfo.git?.shortSha && (
                  <span className="ml-1 font-mono">({versionInfo.git.shortSha})</span>
                )}
              </p>
              {versionInfo.git?.branch && (
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  Branch: {versionInfo.git.branch}
                </p>
              )}
              {versionInfo.environment && (
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  {versionInfo.vercel?.isVercel ? 'Vercel' : 'Local'} • {versionInfo.environment}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}