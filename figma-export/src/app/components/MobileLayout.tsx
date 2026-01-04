import { ReactNode, useState, useEffect, useRef } from 'react';
import { Calendar, Map, List, Bell, Settings, ArrowLeft, Search, Camera, X, Clock } from 'lucide-react';
import appLogo from '@/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png';
import { getRecentSearches, saveRecentSearch } from '../../utils/recentSearches';
import { Event } from '../data/mockData';
import { getApiUrl } from '@/utils/api';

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
  // Autocomplete props
  events?: Event[];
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
  searchPlaceholder = 'Search events...',
  events = []
}: MobileLayoutProps) {
  const [showTechStack, setShowTechStack] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Load recent searches on mount
  useEffect(() => {
    if (showSearchBar) {
      setRecentSearches(getRecentSearches());
    }
  }, [showSearchBar]);

  // Generate autocomplete suggestions based on events
  useEffect(() => {
    if (showSearchBar && searchValue && searchValue.trim().length > 0 && isSearchFocused && events.length > 0) {
      const query = searchValue.toLowerCase().trim();
      const suggestions = new Set<string>();
      
      events.forEach(event => {
        // Match title
        if (event.title.toLowerCase().includes(query)) {
          suggestions.add(event.title);
        }
        // Match location
        if (event.location.toLowerCase().includes(query)) {
          suggestions.add(event.location);
        }
        // Match description keywords
        if (event.description && event.description.toLowerCase().includes(query)) {
          // Extract relevant words from description
          const words = event.description.toLowerCase().split(/\s+/);
          words.forEach(word => {
            if (word.includes(query) && word.length > query.length) {
              suggestions.add(word);
            }
          });
        }
      });
      
      // Convert to array and limit to 5
      const suggestionsArray = Array.from(suggestions).slice(0, 5);
      setAutocompleteSuggestions(suggestionsArray);
    } else {
      setAutocompleteSuggestions([]);
    }
  }, [searchValue, events, isSearchFocused, showSearchBar]);

  // Handle clicks outside search dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };

    if (isSearchFocused) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchFocused]);

  const handleSearchFocus = () => {
    setIsSearchFocused(true);
    setRecentSearches(getRecentSearches());
  };

  const handleSearchBlur = () => {
    // Delay to allow clicking on suggestions
    setTimeout(() => {
      setIsSearchFocused(false);
    }, 200);
  };

  const handleSelectSuggestion = (suggestion: string) => {
    onSearchChange?.(suggestion);
    setIsSearchFocused(false);
    saveRecentSearch(suggestion);
    setRecentSearches(getRecentSearches());
    searchInputRef.current?.blur();
  };

  const handleSelectRecentSearch = (query: string) => {
    onSearchChange?.(query);
    setIsSearchFocused(false);
    saveRecentSearch(query);
    setRecentSearches(getRecentSearches());
    searchInputRef.current?.blur();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchValue && searchValue.trim().length > 0) {
      saveRecentSearch(searchValue);
      setRecentSearches(getRecentSearches());
      setIsSearchFocused(false);
      searchInputRef.current?.blur();
    }
  };

  return (
    <div className="h-screen w-full bg-gray-50 dark:bg-[#0d1b2a]">
      <div className="h-full flex flex-col max-w-md md:max-w-none mx-auto w-full overflow-hidden">
        {/* Header */}
        {showHeader && (
        <header className="bg-white dark:bg-[#1e2a3a] border-b border-gray-200 dark:border-[#2d4a6f] px-4 py-3 shadow-sm relative z-40 overflow-visible">
          {showSearchBar ? (
            <div className="flex items-center gap-2 relative">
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
                  className="p-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors flex-shrink-0"
                >
                  <Camera className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                </button>
              )}
              {/* Full Search Bar */}
              <div className="relative flex-1" ref={searchContainerRef}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-[#1e3a5f] rounded-lg bg-white dark:bg-[#1e2a3a] text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-all text-sm"
                />
                {searchValue && onSearchChange && (
                  <button
                    onClick={() => {
                      onSearchChange('');
                      setIsSearchFocused(false);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors z-10"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
                
                {/* Autocomplete Dropdown */}
                {isSearchFocused && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-[#1e2a3a] border border-gray-200 dark:border-[#1e3a5f] rounded-lg shadow-lg z-[60] max-h-64 overflow-y-auto">
                    {searchValue.trim().length === 0 ? (
                      // Show recent searches when no query
                      recentSearches.length > 0 ? (
                        <div>
                          <div className="px-3 py-2 border-b border-gray-200 dark:border-[#1e3a5f]">
                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                              Recent Searches
                            </p>
                          </div>
                          {recentSearches.map((query, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectRecentSearch(query)}
                              className="w-full px-3 py-2.5 flex items-center gap-2 text-left hover:bg-gray-50 dark:hover:bg-[#2d4a6f] transition-colors"
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                              <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{query}</span>
                            </button>
                          ))}
                        </div>
                      ) : null
                    ) : (
                      // Show autocomplete suggestions when typing
                      autocompleteSuggestions.length > 0 && (
                        <div>
                          <div className="px-3 py-2 border-b border-gray-200 dark:border-[#1e3a5f]">
                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                              Suggestions
                            </p>
                          </div>
                          {autocompleteSuggestions.map((suggestion, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectSuggestion(suggestion)}
                              className="w-full px-3 py-2.5 flex items-center gap-2 text-left hover:bg-gray-50 dark:hover:bg-[#2d4a6f] transition-colors"
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                              <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{suggestion}</span>
                            </button>
                          ))}
                        </div>
                      )
                    )}
                  </div>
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
                    className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors"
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
        <nav className="bg-white dark:bg-[#1e2a3a] border-t border-gray-200 dark:border-[#2d4a6f] px-2 py-2 safe-area-inset-bottom shadow-lg">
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
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#1e3a5f]'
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
        // Use the API URL from utility function
        const apiUrl = getApiUrl();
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
        className="bg-white dark:bg-[#1e2a3a] rounded-2xl shadow-2xl max-w-sm w-full mx-4 max-h-[80vh] overflow-y-auto border border-gray-200 dark:border-[#2d4a6f]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-[#1e2a3a] border-b border-gray-200 dark:border-[#2d4a6f] px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Tech Stack</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-[#2d4a6f] rounded-full transition-colors"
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
        <div className="px-6 py-4 border-t border-gray-200 dark:border-[#2d4a6f] bg-gray-50 dark:bg-[#0d1b2a] rounded-b-2xl">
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