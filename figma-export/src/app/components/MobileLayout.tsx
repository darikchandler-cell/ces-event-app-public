import { ReactNode } from 'react';
import { Calendar, Map, List, Bell, Settings, ArrowLeft } from 'lucide-react';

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
  headerActions
}: MobileLayoutProps) {
  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-[#0a0a0f] max-w-md mx-auto">
      {/* Header */}
      {showHeader && (
        <header className="bg-white dark:bg-[#1a1a24] border-b border-gray-200 dark:border-gray-800 px-4 py-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            {showBackButton && onBack && (
              <button
                onClick={onBack}
                className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            )}
            <h1 className="text-xl font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-purple-400">
              {headerTitle || 'CES Navigator'}
            </h1>
          </div>
          {headerActions}
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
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
      <span className="text-xs font-medium">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  );
}