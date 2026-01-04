import { Calendar, Map, List, Bell, Settings, LogOut, X, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState, useRef } from 'react';

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab?: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange?: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  onSignOut: () => void;
  onSettingsClick?: () => void;
}

export function MenuDrawer({
  isOpen,
  onClose,
  currentTab,
  onTabChange,
  onSignOut,
  onSettingsClick
}: MenuDrawerProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Close settings menu when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setShowSettingsMenu(false);
    }
  }, [isOpen]);

  // Close settings menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setShowSettingsMenu(false);
      }
    };

    if (showSettingsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showSettingsMenu]);

  const handleTabClick = (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => {
    onTabChange?.(tab);
    onClose();
  };

  const handleSettingsIconClick = () => {
    setShowSettingsMenu(!showSettingsMenu);
  };

  const handleSettingsClick = () => {
    if (onSettingsClick) {
      onSettingsClick();
    } else {
      handleTabClick('settings');
    }
    setShowSettingsMenu(false);
    onClose();
  };

  const handleSignOut = () => {
    onSignOut();
    setShowSettingsMenu(false);
    onClose();
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  if (!mounted) {
    return null;
  }

  return (
    <>
      {/* Backdrop - no blur */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer - positioned above menu button */}
      <div
        className={`fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-white dark:bg-[#1e2a3a] shadow-2xl z-50 transform transition-all duration-300 ease-out rounded-lg border border-gray-200 dark:border-[#2d4a6f] ${
          isOpen ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#2d4a6f]">
          <div className="flex-1"></div>
          <div className="flex items-center gap-2 relative">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-lg transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              ) : (
                <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              )}
            </button>
            
            {/* Settings Icon Button */}
            <div className="relative" ref={settingsMenuRef}>
              <button
                onClick={handleSettingsIconClick}
                className="p-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-lg transition-colors"
                aria-label="Settings"
                title="Settings"
              >
                <Settings className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
              
              {/* Settings Dropdown Menu */}
              {showSettingsMenu && (
                <div className="absolute bottom-full right-0 mb-2 w-48 bg-white dark:bg-[#1e2a3a] rounded-lg shadow-lg border border-gray-200 dark:border-[#2d4a6f] overflow-hidden z-50">
                  <button
                    onClick={handleSettingsClick}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 dark:hover:bg-[#2d4a6f] transition-colors text-gray-700 dark:text-gray-300"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-sm font-medium">Settings</span>
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors text-red-600 dark:text-red-400 border-t border-gray-200 dark:border-[#2d4a6f]"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="text-sm font-medium">Sign Out</span>
                  </button>
                </div>
              )}
            </div>
            
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-lg transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Menu Items - Compact Grid */}
        <div className="px-4 pb-3 pt-3">
          <div className="grid grid-cols-4 gap-2">
            <MenuItem
              icon={Calendar}
              label="Events"
              active={currentTab === 'events'}
              onClick={() => handleTabClick('events')}
            />
            <MenuItem
              icon={Map}
              label="Map"
              active={currentTab === 'map'}
              onClick={() => handleTabClick('map')}
            />
            <MenuItem
              icon={List}
              label="Plan"
              active={currentTab === 'plan'}
              onClick={() => handleTabClick('plan')}
            />
            <MenuItem
              icon={Bell}
              label="Alerts"
              active={currentTab === 'notifications'}
              onClick={() => handleTabClick('notifications')}
            />
          </div>
        </div>
      </div>
    </>
  );
}

interface MenuItemProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick: () => void;
}

function MenuItem({ icon: Icon, label, active, onClick }: MenuItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full px-2 py-3 flex flex-col items-center gap-1.5 rounded-lg transition-colors ${
        active
          ? 'bg-blue-50 dark:bg-gray-900/20 text-blue-600 dark:text-gray-400'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
      }`}
    >
      <Icon className={`w-5 h-5 ${active ? 'text-blue-600 dark:text-gray-400' : ''}`} />
      <span className="text-xs font-medium">{label}</span>
    </button>
  );
}

