import { ReactNode, useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, Map, List, Bell, Settings, ArrowLeft, Search, Camera, X, Clock } from 'lucide-react';
import { getRecentSearches, saveRecentSearch } from '../../utils/recentSearches';
import { Event } from '../data/mockData';
import { getApiUrl } from '@/utils/api';
import { MenuDrawer } from './MenuDrawer';

interface MobileLayoutProps {
  children: ReactNode;
  currentTab?: 'events' | 'map' | 'plan' | 'notifications' | 'settings';
  onTabChange?: (tab: 'events' | 'map' | 'plan' | 'notifications' | 'settings') => void;
  showHeader?: boolean;
  headerTitle?: string;
  headerTitleClassName?: string;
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
  // Menu drawer props
  onSignOut?: () => void;
  onSettingsClick?: () => void;
  isMenuOpen?: boolean;
  onMenuToggle?: (open: boolean) => void;
}

export function MobileLayout({
  children,
  currentTab,
  onTabChange,
  showHeader = true,
  headerTitle,
  headerTitleClassName,
  showBackButton = false,
  onBack,
  showTabBar = true,
  headerActions,
  showSearchBar = false,
  searchValue = '',
  onSearchChange,
  onCameraClick,
  searchPlaceholder = 'Search events...',
  events = [],
  onSignOut,
  onSettingsClick,
  isMenuOpen = false,
  onMenuToggle
}: MobileLayoutProps) {
  const [showTechStack, setShowTechStack] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const longPressDetectedRef = useRef<boolean>(false);
  const longPressDuration = 500; // 500ms for long press

  // Use controlled menu state if provided, otherwise use internal state
  const isMenuDrawerOpen = isMenuOpen !== undefined ? isMenuOpen : menuOpen;
  const handleMenuToggle = (open: boolean) => {
    if (onMenuToggle) {
      onMenuToggle(open);
    } else {
      setMenuOpen(open);
    }
  };

  // Load recent searches on mount
  useEffect(() => {
    if (showSearchBar) {
      setRecentSearches(getRecentSearches());
    }
  }, [showSearchBar]);

  // Generate autocomplete suggestions based on events using useMemo to prevent infinite loops
  const autocompleteSuggestions = useMemo(() => {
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
      return Array.from(suggestions).slice(0, 5);
    }
    return [];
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

  // Cleanup long press timer on unmount
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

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

  // Handle logo click - navigate to home (events tab)
  const handleLogoClick = () => {
    // Don't navigate if long press was detected
    if (longPressDetectedRef.current) {
      longPressDetectedRef.current = false;
      return;
    }
    if (onTabChange) {
      onTabChange('events');
    }
  };

  // Handle long press start
  const handleLongPressStart = () => {
    longPressDetectedRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      longPressDetectedRef.current = true;
      setShowTechStack(true);
      longPressTimerRef.current = null;
    }, longPressDuration);
  };

  // Handle long press end/cancel
  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    // Reset after a short delay to allow click handler to check
    setTimeout(() => {
      longPressDetectedRef.current = false;
    }, 100);
  };

  return (
    <div className="h-screen w-full bg-gray-50 dark:bg-black">
      <div className="h-full flex flex-col w-full relative" style={{ overflow: currentTab === 'map' ? 'visible' : 'hidden' }}>
        {/* Header */}
        {showHeader && (
        <header className="backdrop-blur-md border-b border-gray-200 dark:border-gray-700 px-4 py-3 shadow-sm absolute top-0 left-0 right-0 z-40 overflow-visible rounded-b-lg bg-gradient-to-b from-white/85 via-white/85 to-transparent dark:from-gray-900/85 dark:via-gray-900/85 dark:to-transparent">
          {showSearchBar ? (
            <div className="flex items-center gap-2 relative z-10">
              {/* CB Bible Icon on the left */}
              <button
                onClick={handleLogoClick}
                onMouseDown={handleLongPressStart}
                onMouseUp={handleLongPressEnd}
                onMouseLeave={handleLongPressEnd}
                onTouchStart={handleLongPressStart}
                onTouchEnd={handleLongPressEnd}
                className="flex-shrink-0 h-[38px] w-[38px] rounded-full bg-white dark:bg-white flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity cursor-pointer relative z-20"
                style={{ height: '38px' }}
              >
                <img 
                  src="/logo.png" 
                  alt="CES Navigator Logo" 
                  className="w-full h-full object-cover rounded-full" 
                  style={{ height: '38px' }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    // Fallback to favicon if logo fails
                    if (target.src !== '/favicon-256x256.png') {
                      target.src = '/favicon-256x256.png';
                    }
                  }}
                  loading="eager"
                />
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
              <div className="relative flex-1 animate-in fade-in slide-in-from-right-4 duration-500" ref={searchContainerRef}>
                <Search 
                  className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 z-10 transition-all duration-300 ${
                    isSearchFocused 
                      ? 'text-blue-500 dark:text-blue-400 scale-110 animate-pulse' 
                      : 'text-gray-400'
                  }`} 
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={searchPlaceholder}
                  style={{ fontSize: '16px' }}
                  className={`w-full pl-10 pr-10 py-2 border rounded-full bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 text-base transition-all duration-300 ease-out ${
                    isSearchFocused
                      ? 'border-blue-500 dark:border-blue-400 shadow-lg shadow-blue-500/20 dark:shadow-blue-500/30 scale-[1.02] ring-2 ring-blue-500/50 dark:ring-blue-400/50'
                      : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600 hover:shadow-md'
                  } focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent`}
                />
                {searchValue && onSearchChange && (
                  <button
                    onClick={() => {
                      onSearchChange('');
                      setIsSearchFocused(false);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors z-10"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
                
                {/* Autocomplete Dropdown */}
                {isSearchFocused && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-[60] max-h-64 overflow-y-auto overflow-x-hidden box-border">
                    {searchValue.trim().length === 0 ? (
                      // Show recent searches when no query
                      recentSearches.length > 0 ? (
                        <div>
                          <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                              Recent Searches
                            </p>
                          </div>
                          {recentSearches.map((query, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectRecentSearch(query)}
                              className="w-full px-3 py-2.5 flex items-center gap-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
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
                          <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                              Suggestions
                            </p>
                          </div>
                          {autocompleteSuggestions.map((suggestion, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectSuggestion(suggestion)}
                              className="w-full px-3 py-2.5 flex items-center gap-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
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
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {showBackButton && onBack && (
                  <button
                    onClick={onBack}
                    className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  </button>
                )}
                {/* Show CB icon for all tabs - click to go home, long press for tech stack */}
                <button
                  onClick={handleLogoClick}
                  onMouseDown={handleLongPressStart}
                  onMouseUp={handleLongPressEnd}
                  onMouseLeave={handleLongPressEnd}
                  onTouchStart={handleLongPressStart}
                  onTouchEnd={handleLongPressEnd}
                  className="flex-shrink-0 h-[38px] w-[38px] rounded-full bg-white dark:bg-white flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity cursor-pointer relative z-20"
                >
                  <img 
                    src="/logo.png" 
                    alt="CES Navigator Logo" 
                    className="w-full h-full object-cover rounded-full"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      // Fallback to favicon if logo fails
                      if (target.src !== '/favicon-256x256.png') {
                        target.src = '/favicon-256x256.png';
                      }
                    }}
                    loading="eager"
                  />
                </button>
                <h1 className={`${headerTitleClassName || "text-xl font-semibold text-gray-900 dark:text-white"} transition-all duration-300 ease-in-out truncate min-w-0 flex-1`}>
                  {headerTitle || 'CES Navigator'}
                </h1>
              </div>
              {headerActions}
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main className={`flex-1 w-full box-border ${currentTab === 'map' ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'} ${showHeader && currentTab !== 'map' ? 'pt-[63px]' : ''}`} style={currentTab === 'map' ? { display: 'flex', flexDirection: 'column' } : {}}>
        {children}
      </main>

      {/* Menu Drawer */}
      {onSignOut && (
        <MenuDrawer
          isOpen={isMenuDrawerOpen}
          onClose={() => handleMenuToggle(false)}
          currentTab={currentTab}
          onTabChange={onTabChange}
          onSignOut={onSignOut}
          onSettingsClick={onSettingsClick}
        />
      )}

        {/* Tech Stack Popup */}
        {showTechStack && (
          <TechStackPopup onClose={() => setShowTechStack(false)} />
        )}
      </div>
    </div>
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
      'React Native Maps',
      'AsyncStorage',
      'Expo Secure Store',
      'React Native Gesture Handler',
      'React Native Reanimated'
    ],
    backend: [
      'Vercel Serverless Functions',
      'Neon PostgreSQL',
      'Google Calendar API',
      'Google Maps API',
      'JWT Authentication',
      'Zod Validation',
      'bcryptjs',
      'Google Maps Services JS'
    ]
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-sm w-full mx-4 border border-gray-200 dark:border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 py-2 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Tech Stack</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 py-3 space-y-3">
          {/* Mobile Section */}
          <div>
            <h3 className="text-xs font-semibold text-blue-600 dark:text-gray-400 uppercase tracking-wide mb-2">
              Mobile
            </h3>
            <ul className="space-y-1.5">
              {techStack.mobile.map((tech, index) => (
                <li
                  key={index}
                  className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"
                >
                  <span className="w-1 h-1 rounded-full bg-blue-500 dark:bg-gray-400 flex-shrink-0" />
                  <span className="text-xs">{tech}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Backend Section */}
          <div>
            <h3 className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide mb-2">
              Backend
            </h3>
            <ul className="space-y-1.5">
              {techStack.backend.map((tech, index) => (
                <li
                  key={index}
                  className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"
                >
                  <span className="w-1 h-1 rounded-full bg-purple-500 dark:bg-purple-400 flex-shrink-0" />
                  <span className="text-xs">{tech}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-black rounded-b-2xl">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}