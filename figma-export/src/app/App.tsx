import { useState, useEffect, useRef } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster, toast } from 'sonner';
import { MobileLayout } from './components/MobileLayout';
import { WelcomeScreen } from './components/screens/WelcomeScreen';
import { AccessCodeScreen } from './components/screens/AccessCodeScreen';
import { EmailRegistrationScreen } from './components/screens/EmailRegistrationScreen';
import { EventsListScreen } from './components/screens/EventsListScreen';
import { EventDetailScreen } from './components/screens/EventDetailScreen';
import { MapScreen } from './components/screens/MapScreen';
import { RoutePlanningScreen } from './components/screens/RoutePlanningScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { SearchScreen } from './components/screens/SearchScreen';
import { ConflictResolutionScreen } from './components/screens/ConflictResolutionScreen';
import { NearestEventScreen } from './components/screens/NearestEventScreen';
import { Event } from './data/mockData';
import { apiFetch } from '../utils/api';

type Screen =
  | 'welcome'
  | 'access-code'
  | 'email-registration'
  | 'events'
  | 'event-detail'
  | 'map'
  | 'plan'
  | 'notifications'
  | 'settings'
  | 'search'
  | 'conflict-resolution'
  | 'nearest-event';

type Tab = 'events' | 'map' | 'plan' | 'notifications' | 'settings';

/**
 * Synchronously check for tokens in localStorage to set initial auth state
 * This prevents the welcome screen flash on page refresh
 */
const getInitialAuthState = (): boolean => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  
  try {
    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');
    const hasTokens = !!(token || refreshToken);
    if (hasTokens) {
      console.log('[App] 🔍 Initial sync check: Tokens found in localStorage');
    }
    return hasTokens;
  } catch (e) {
    console.warn('[App] ⚠️ Initial sync check failed:', e);
    return false;
  }
};

function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('welcome');
  
  // Fix toast positioning after Sonner initializes (overrides inline styles)
  useEffect(() => {
    // Inject a style tag with maximum specificity to override Sonner's inline styles
    const styleId = 'sonner-toast-position-fix';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        [data-sonner-toaster] {
          left: 0 !important;
          right: 0 !important;
          transform: none !important;
          bottom: 80px !important;
          top: auto !important;
          margin-left: 0 !important;
          margin-right: 0 !important;
          padding-left: 1rem !important;
          padding-right: 1rem !important;
          position: fixed !important;
          width: 100% !important;
          max-width: 100vw !important;
          box-sizing: border-box !important;
          display: flex !important;
          justify-content: center !important;
          pointer-events: none !important;
        }
        [data-sonner-toast] {
          pointer-events: auto !important;
        }
      `;
      document.head.appendChild(style);
    }
    
    const fixToastPosition = () => {
      const toaster = document.querySelector('[data-sonner-toaster]') as HTMLElement;
      if (toaster) {
        // Directly set styles - will be overridden by CSS but helps with timing
        requestAnimationFrame(() => {
          toaster.style.left = '0';
          toaster.style.right = '0';
          toaster.style.transform = 'none';
          toaster.style.bottom = '80px';
          toaster.style.top = 'auto';
          toaster.style.marginLeft = '0';
          toaster.style.marginRight = '0';
          toaster.style.paddingLeft = '1rem';
          toaster.style.paddingRight = '1rem';
          toaster.style.position = 'fixed';
          toaster.style.width = '100%';
          toaster.style.maxWidth = '100vw';
          toaster.style.boxSizing = 'border-box';
          toaster.style.display = 'flex';
          toaster.style.justifyContent = 'center';
          toaster.style.pointerEvents = 'none';
        });
      }
    };
    
    // Run immediately and after delays to catch all render phases
    fixToastPosition();
    setTimeout(fixToastPosition, 0);
    setTimeout(fixToastPosition, 100);
    setTimeout(fixToastPosition, 300);
    
    // Use MutationObserver to catch when Sonner creates/updates the toaster
    const observer = new MutationObserver(() => {
      requestAnimationFrame(() => {
        fixToastPosition();
      });
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    
    // Also fix on window resize
    const handleResize = () => {
      requestAnimationFrame(() => {
        fixToastPosition();
      });
    };
    window.addEventListener('resize', handleResize);
    
    // Periodic check to ensure positioning stays correct
    const interval = setInterval(() => {
      requestAnimationFrame(fixToastPosition);
    }, 200);
    
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      clearInterval(interval);
    };
  }, []);
  const [currentTab, setCurrentTab] = useState<Tab>('events');
  const [isAuthenticated, setIsAuthenticated] = useState(getInitialAuthState());
  const [userEmail, setUserEmail] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [skippedEvents, setSkippedEvents] = useState<string[]>([]);
  const [starredEvents, setStarredEvents] = useState<string[]>([]);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());
  const [routeEvents, setRouteEvents] = useState<string[]>([]);
  const [conflictingEvents, setConflictingEvents] = useState<[Event, Event] | null>(null);
  const [accessCode, setAccessCode] = useState<string>('');
  const [apiEvents, setApiEvents] = useState<Event[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const loadingToastIdRef = useRef<string | number | null>(null);

  // Check for existing authentication tokens on mount to restore session
  useEffect(() => {
    const checkAuthTokens = async () => {
      const isProduction = typeof window !== 'undefined' && 
        (window.location.hostname.includes('vercel.app') || 
         window.location.hostname.includes('thecesbible.com'));
      
      console.log('[App] 🔐 Starting authentication check...', { isProduction });
      
      try {
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        const refreshToken = localStorage.getItem('refreshToken');
        
        console.log('[App] 📦 Token check:', {
          hasAccessToken: !!token,
          hasRefreshToken: !!refreshToken,
          accessTokenPreview: token ? `${token.substring(0, 20)}...` : null,
        });
        
        if (token || refreshToken) {
          console.log('[App] ✅ Tokens found in localStorage, restoring session...');
          
          // CRITICAL: Set authenticated immediately to prevent logout flash
          // This ensures the user stays logged in even if verification fails temporarily
          setIsAuthenticated(true);
          
          // If we have a token, verify it's still valid
          if (token) {
            try {
              console.log('[App] 🔄 Verifying access token with backend...');
              const response = await apiFetch('/auth/verify', {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              if (response.ok) {
                const userData = await response.json();
                console.log('[App] ✅ Token is valid, user data restored:', userData.email);
                setIsAuthenticated(true);
                setUserEmail(userData.email || '');
                setCurrentScreen('events');
                return;
              } else if (response.status === 401) {
                // Token expired (401), try to refresh if we have refresh token
                console.log('[App] ⚠️ Access token expired (401), will attempt refresh...');
                // Continue to refresh logic below
              } else {
                // Other error (network, 500, etc.) - keep authenticated, API calls will handle refresh
                console.warn('[App] ⚠️ Token verification returned status:', response.status, '- keeping authenticated (might be network issue)');
                setIsAuthenticated(true);
                setCurrentScreen('events');
                return;
              }
            } catch (verifyError: any) {
              // Network error or other issue - keep authenticated, API calls will handle refresh
              console.warn('[App] ⚠️ Token verification error (network issue?), keeping authenticated:', verifyError?.message || verifyError);
              setIsAuthenticated(true);
              setCurrentScreen('events');
              // Continue to try refresh if we have refresh token
            }
          }
          
          // If we have a refresh token, try to refresh (in case access token is expired)
          if (refreshToken) {
            console.log('[App] 🔄 Attempting to refresh token...');
            try {
              const refreshResponse = await apiFetch('/auth/refresh', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ refreshToken }),
              });

              if (refreshResponse.ok) {
                const refreshData = await refreshResponse.json();
                console.log('[App] ✅ Token refreshed successfully');
                
                // Store new tokens
                localStorage.setItem('authToken', refreshData.token);
                if (refreshData.refreshToken) {
                  localStorage.setItem('refreshToken', refreshData.refreshToken);
                }
                
                // Verify tokens were stored
                const storedToken = localStorage.getItem('authToken');
                if (storedToken === refreshData.token) {
                  console.log('[App] ✅ New tokens stored and verified');
                  setIsAuthenticated(true);
                  setUserEmail(refreshData.user?.email || '');
                  setCurrentScreen('events');
                  return;
                } else {
                  console.error('[App] ❌ Failed to verify stored tokens after refresh');
                  // Keep authenticated anyway - tokens might still work
                  setIsAuthenticated(true);
                  setCurrentScreen('events');
                  return;
                }
              } else if (refreshResponse.status === 401) {
                // Refresh token is invalid/expired (401) - this is definitive, clear tokens
                console.log('[App] ❌ Refresh token is invalid/expired (401), clearing tokens');
                localStorage.removeItem('authToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('token'); // Also clear legacy token
                setIsAuthenticated(false);
                setUserEmail('');
                return;
              } else {
                // Other error (network, 500, etc.) - keep authenticated, tokens might still be valid
                console.warn('[App] ⚠️ Token refresh failed with status:', refreshResponse.status, '- keeping authenticated (might be network issue)');
                setIsAuthenticated(true);
                setCurrentScreen('events');
                return;
              }
            } catch (refreshError: any) {
              // Network error or other exception - keep authenticated, tokens might still be valid
              console.warn('[App] ⚠️ Token refresh error (network issue?), keeping authenticated:', refreshError?.message || refreshError);
              
              // Only clear tokens if it's a definitive 401 error
              if (refreshError?.statusCode === 401 || refreshError?.message?.includes('401')) {
                console.log('[App] ❌ Refresh token is invalid (401), clearing tokens');
                localStorage.removeItem('authToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('token');
                setIsAuthenticated(false);
                setUserEmail('');
              } else {
                // Network error or other issue - keep authenticated
                setIsAuthenticated(true);
                setCurrentScreen('events');
              }
              return;
            }
          } else {
            // No refresh token, but we had an access token that failed verification
            // If it was a 401, the token is expired and we can't refresh
            // Keep authenticated anyway - might be a temporary network issue
            console.log('[App] ⚠️ Access token verification failed but no refresh token - keeping authenticated');
            setIsAuthenticated(true);
            setCurrentScreen('events');
            return;
          }
        } else {
          // No tokens at all - user needs to sign in
          console.log('[App] ℹ️ No tokens found, user not authenticated');
          setIsAuthenticated(false);
        }
      } catch (error: any) {
        console.error('[App] ❌ Error checking authentication tokens:', error);
        console.error('[App] Error details:', {
          message: error?.message || String(error),
          name: error?.name,
          stack: error?.stack,
        });
        
        // On error, check if tokens exist anyway - if yes, keep authenticated
        // This handles cases where storage might be slow or network is down
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        const refreshToken = localStorage.getItem('refreshToken');
        
        if (token || refreshToken) {
          console.log('[App] ✅ Error occurred but tokens exist - KEEPING USER AUTHENTICATED');
          setIsAuthenticated(true);
          setCurrentScreen('events');
        } else {
          console.log('[App] ℹ️ No tokens found after error - user not authenticated');
          setIsAuthenticated(false);
        }
      }
    };

    checkAuthTokens();
  }, []); // Run only once on mount

  // SSE connection for real-time updates
  useEffect(() => {
    if (!isAuthenticated) return;

    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    if (!token) return;

    const apiUrl = typeof window !== 'undefined' && 
      (window.location.hostname.includes('vercel.app') || 
       window.location.hostname.includes('thecesbible.com'))
      ? '/api'
      : 'http://localhost:3000/api';

    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let reconnectAttempts = 0;
    const maxReconnectAttempts = 10;

    const connectSSE = () => {
      try {
        // EventSource doesn't support custom headers, so we use query parameter
        const url = `${apiUrl}/events/stream?token=${encodeURIComponent(token)}`;
        console.log('[SSE] Connecting to event stream');
        
        eventSource = new EventSource(url);

        eventSource.onopen = () => {
          console.log('[SSE] Connected to event stream');
          reconnectAttempts = 0;
        };

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            console.log('[SSE] Received message:', data);
            
            if (data.message === 'Connected to event stream') {
              // Connection established
              return;
            }
          } catch (e) {
            console.error('[SSE] Error parsing message:', e);
          }
        };

        eventSource.addEventListener('connected', (event: any) => {
          console.log('[SSE] Connection confirmed');
        });

        eventSource.addEventListener('event-change', (event: any) => {
          try {
            const change = JSON.parse(event.data);
            console.log('[SSE] Event change received:', change);
            
            // Refresh events when changes are detected
            if (change.changeType === 'insert' || change.changeType === 'update' || change.changeType === 'delete') {
              toast.info(
                change.changeType === 'insert' ? 'New event added' :
                change.changeType === 'update' ? 'Event updated' :
                'Event removed',
                { duration: 3000 }
              );
              
              // Trigger custom event to refresh events (fetchEvents is defined later)
              window.dispatchEvent(new CustomEvent('refreshEvents'));
            }
          } catch (e) {
            console.error('[SSE] Error parsing event-change:', e);
          }
        });

        eventSource.onerror = (error) => {
          console.error('[SSE] Connection error:', error);
          eventSource?.close();
          
          // Reconnect with exponential backoff
          if (reconnectAttempts < maxReconnectAttempts) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
            reconnectAttempts++;
            console.log(`[SSE] Reconnecting in ${delay}ms (attempt ${reconnectAttempts})`);
            
            reconnectTimeout = setTimeout(() => {
              connectSSE();
            }, delay);
          } else {
            console.error('[SSE] Max reconnect attempts reached');
          }
        };
      } catch (error) {
        console.error('[SSE] Error setting up connection:', error);
      }
    };

    // Start connection
    connectSSE();

    // Cleanup on unmount
    return () => {
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [isAuthenticated]);

  // Fetch events from API when authenticated
  const fetchEvents = async () => {
      setIsLoadingEvents(true);
      setEventsError(null);

      try {
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        if (!token) {
          console.warn('[App] No auth token found - cannot fetch events from API');
          console.warn('[App] User needs to log in to see all 163 events');
          // Don't set apiEvents to empty - let it fall back to mock for now
          // But log a warning that they need to log in
          setApiEvents([]);
          setIsLoadingEvents(false);
          return;
        }

        console.log('[App] Fetching events from API with token...');

        let allEvents: any[] = [];
        let currentPage = 1;
        let totalPages = 1;
        let totalEvents = 0;
        const maxPages = 10;

        // Fetch all events with pagination
        do {
          const endpoint = `/calendar/events?limit=500&page=${currentPage}&includeSkipped=true`;
          console.log(`[App] Fetching from: ${endpoint}`);
          
          const response = await apiFetch(endpoint, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          console.log(`[App] Response status: ${response.status}`);

          if (!response.ok) {
            const errorText = await response.text().catch(() => 'Unknown error');
            console.error(`[App] API error: ${response.status} - ${errorText}`);
            
            // Handle 401 Unauthorized - token expired or invalid
            if (response.status === 401) {
              console.warn('[App] Authentication failed - token may be expired');
              // Clear invalid token
              localStorage.removeItem('authToken');
              localStorage.removeItem('refreshToken');
              // Show user-friendly message
              toast.error('Session expired. Please log in again.');
              // Don't throw error - let it fall back to mock events
              setApiEvents([]);
              setIsLoadingEvents(false);
              return;
            }
            
            throw new Error(`Failed to fetch events: ${response.status} - ${errorText}`);
          }

          const data = await response.json();
          if (data.events && Array.isArray(data.events)) {
            allEvents = allEvents.concat(data.events);
            totalPages = data.totalPages || 1;
            totalEvents = data.total || 0;
            const hasMore = data.hasMore !== false;
            const limit = data.limit || 500;

            console.log(`[App] Page ${currentPage}: Got ${data.events.length} events, total: ${totalEvents}, accumulated: ${allEvents.length}`);

            // CRITICAL FIX: If we got exactly 12 events with limit=500, continue fetching
            if (limit === 500 && data.events.length === 12 && totalEvents === 12 && allEvents.length === 12) {
              console.warn(`[App] ⚠️ Got exactly 12 events with limit=500. This is likely a bug. Continuing to fetch...`);
              currentPage++;
              if (currentPage <= 5) {
                continue; // Force continue to next page
              } else {
                console.error(`[App] ❌ Stopped after 5 pages - still only getting 12 events per page`);
                break;
              }
            }

            // Stop if we've fetched all events or reached max pages
            if (totalEvents > 0 && allEvents.length >= totalEvents) {
              console.log(`[App] ✅ All events fetched: ${allEvents.length} >= ${totalEvents}`);
              break;
            }

            if (!hasMore && allEvents.length > 12) {
              // If API says no more and we have more than 12, trust it
              break;
            }

            if (!hasMore && allEvents.length === 12 && limit === 500) {
              // If API says no more but we only have 12 with limit=500, try one more page
              console.warn(`[App] ⚠️ API says no more but we only have 12 events. Trying one more page...`);
              currentPage++;
              if (currentPage <= 3) {
                continue;
              }
            }

            currentPage++;
          } else {
            break;
          }
        } while (currentPage <= maxPages);

        console.log(`[App] Fetched ${allEvents.length} total events across ${currentPage - 1} page(s)`);
        
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.tsx:361',message:'Events fetched from API',data:{totalEvents:allEvents.length,pagesFetched:currentPage-1,totalPages,totalEvents},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        // Transform API events to match Event interface
        const transformedEvents: Event[] = allEvents.map((e: any) => {
          // Parse coordinates - preserve null values, don't default to 0
          let lat: number | null = null;
          let lng: number | null = null;
          
          if (e.lat !== null && e.lat !== undefined) {
            const parsedLat = typeof e.lat === 'string' ? parseFloat(e.lat) : e.lat;
            if (!isNaN(parsedLat) && parsedLat !== 0) {
              lat = parsedLat;
            }
          }
          
          if (e.lng !== null && e.lng !== undefined) {
            const parsedLng = typeof e.lng === 'string' ? parseFloat(e.lng) : e.lng;
            if (!isNaN(parsedLng) && parsedLng !== 0) {
              lng = parsedLng;
            }
          }
          
          return {
            id: e.id,
            title: e.title || 'Untitled Event',
            location: e.location || 'Location TBD',
            address: e.address || e.location || 'Location TBD',
            startTime: new Date(e.startTime),
            endTime: new Date(e.endTime),
            zone: (e.zone || 'off-strip') as StripZone,
            description: e.description || '',
            lat,
            lng,
          };
        });

        console.log(`[App] Fetched ${transformedEvents.length} events from API`);
        
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.tsx:378',message:'Transformed events ready',data:{transformedCount:transformedEvents.length,eventsWithCoords:transformedEvents.filter(e=>e.lat&&e.lng&&e.lat!==0&&e.lng!==0).length,eventsWithoutCoords:transformedEvents.filter(e=>!e.lat||!e.lng||e.lat===0||e.lng===0).length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        
        setApiEvents(transformedEvents);
        setLastSync(new Date());
      } catch (err: any) {
        console.error('[App] Error fetching events:', err);
        console.error('[App] Error details:', err.message, err.stack);
        
        // Provide helpful error messages based on error type
        let errorMessage = err.message || 'Failed to load events';
        if (err.message?.includes('Failed to fetch') || err.message?.includes('ERR_CONNECTION_REFUSED') || err.message?.includes('ERR_CONNECTION_RESET')) {
          errorMessage = 'Unable to connect to the API server. Please ensure the API server is running on localhost:3000 or check your internet connection.';
          console.error('[App] Connection error - API server may not be running. Start it with: ./start-api.sh');
        } else if (err.message?.includes('Unable to connect to the server')) {
          errorMessage = 'Unable to connect to the server. Please check your internet connection or try again later.';
        }
        
        setEventsError(errorMessage);
        // Don't fall back to mock events - show error instead
        // This way user knows there's an issue
        setApiEvents([]);
        // Removed toast.error - user doesn't want to see toast banner for event loading errors
      } finally {
        setIsLoadingEvents(false);
      }
    };

  // Show/hide loading toast when isLoadingEvents changes
  useEffect(() => {
    if (isLoadingEvents) {
      // Show loading toast at bottom with standard colors
      loadingToastIdRef.current = toast.loading('Loading events...');
    } else {
      // Dismiss loading toast when done
      if (loadingToastIdRef.current) {
        toast.dismiss(loadingToastIdRef.current);
        loadingToastIdRef.current = null;
      }
    }
  }, [isLoadingEvents]);

  useEffect(() => {
    if (!isAuthenticated) {
      setApiEvents([]);
      return;
    }

    fetchEvents();

    // Listen for refresh events
    const handleRefresh = () => {
      fetchEvents();
    };
    window.addEventListener('refreshEvents', handleRefresh);
    return () => {
      window.removeEventListener('refreshEvents', handleRefresh);
    };
  }, [isAuthenticated]);

  // Simulate network status
  useEffect(() => {
    let syncToastId: string | number | undefined;
    
    const handleOnline = () => {
      setIsOffline(false);
      // Dismiss any existing sync toasts
      if (syncToastId) toast.dismiss(syncToastId);
      syncToastId = toast.success('Back online - Syncing events...');
      setTimeout(() => {
        setLastSync(new Date());
        // Dismiss the syncing toast before showing complete
        if (syncToastId) toast.dismiss(syncToastId);
        toast.success('Sync complete');
      }, 1500);
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error('No internet connection');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAccessCodeSubmit = (code: string) => {
    // Code is already validated by AccessCodeScreen via API
    setAccessCode(code);
    setCurrentScreen('email-registration');
  };

  const handleEmailSubmit = (email: string) => {
    // Verify tokens were stored (EmailRegistrationScreen should have stored them)
    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    const refreshToken = localStorage.getItem('refreshToken');
    
    if (!token && !refreshToken) {
      console.warn('[App] handleEmailSubmit called but no tokens found in localStorage');
      toast.error('Authentication error. Please try logging in again.');
      return;
    }
    
    setUserEmail(email);
    setIsAuthenticated(true);
    setCurrentScreen('events');
    toast.success('Welcome to CES Navigator!');
  };

  const handleTabChange = (tab: Tab) => {
    setCurrentTab(tab);
    switch (tab) {
      case 'events':
        setCurrentScreen('events');
        break;
      case 'map':
        setCurrentScreen('map');
        break;
      case 'plan':
        setCurrentScreen('plan');
        break;
      case 'notifications':
        setCurrentScreen('notifications');
        break;
      case 'settings':
        setCurrentScreen('settings');
        break;
    }
  };

  const handleEventClick = (event: Event) => {
    setSelectedEvent(event);
    setCurrentScreen('event-detail');
  };

  const skipEventDebounceRef = useRef<{ [key: string]: NodeJS.Timeout }>({});
  
  const handleSkipEvent = async (eventId: string) => {
    // Clear any existing debounce timer for this event
    if (skipEventDebounceRef.current[eventId]) {
      clearTimeout(skipEventDebounceRef.current[eventId]);
    }
    
    // Debounce skip event to prevent multiple rapid calls
    skipEventDebounceRef.current[eventId] = setTimeout(async () => {
      try {
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        if (!token) {
          toast.error('Please log in to skip events');
          return;
        }

        const response = await apiFetch('/user/skip-event', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ eventId }),
        });

        if (response.ok) {
          setSkippedEvents([...skippedEvents, eventId]);
          toast.success('Event skipped');
        } else {
          const errorData = await response.json().catch(() => ({ error: 'Failed to skip event' }));
          toast.error(errorData.error || 'Failed to skip event');
        }
      } catch (err: any) {
        console.error('Error skipping event:', err);
        toast.error('Failed to skip event. Please try again.');
      } finally {
        // Clean up debounce timer
        delete skipEventDebounceRef.current[eventId];
      }
    }, 300);
  };

  const handleAddToRoute = (eventId: string) => {
    if (!routeEvents.includes(eventId)) {
      setRouteEvents([...routeEvents, eventId]);
      toast.success('Added to route');
    }
  };

  const handleStarEvent = (eventId: string) => {
    if (!starredEvents.includes(eventId)) {
      setStarredEvents([...starredEvents, eventId]);
      toast.success('Event starred');
    }
  };

  const handleUnstarEvent = (eventId: string) => {
    setStarredEvents(starredEvents.filter(id => id !== eventId));
    toast.success('Event unstarred');
  };

  const handleRemoveFromRoute = (eventId: string) => {
    setRouteEvents(routeEvents.filter(id => id !== eventId));
    toast.success('Removed from route');
  };

  const handleSelectAllEvents = (eventIds: string[]) => {
    const newEvents = eventIds.filter(id => !routeEvents.includes(id));
    if (newEvents.length > 0) {
      setRouteEvents([...routeEvents, ...newEvents]);
      toast.success(`Added ${newEvents.length} event${newEvents.length === 1 ? '' : 's'} to route`);
    }
  };

  const handleDeselectAllEvents = (eventIds: string[]) => {
    const removedCount = eventIds.filter(id => routeEvents.includes(id)).length;
    if (removedCount > 0) {
      setRouteEvents(routeEvents.filter(id => !eventIds.includes(id)));
      toast.success(`Removed ${removedCount} event${removedCount === 1 ? '' : 's'} from route`);
    }
  };

  const handleOptimizeRoute = () => {
    // Simulate route optimization
    const optimizeToastId = toast.info('Optimizing route...');
    setTimeout(() => {
      // Sort by time for simple optimization
      const sortedEvents = [...routeEvents].sort((a, b) => {
        const eventA = apiEvents.find(e => e.id === a);
        const eventB = apiEvents.find(e => e.id === b);
        return (eventA?.startTime.getTime() || 0) - (eventB?.startTime.getTime() || 0);
      });
      setRouteEvents(sortedEvents);
      toast.dismiss(optimizeToastId);
      toast.success('Route optimized - Saves 45 minutes!');
    }, 2000);
  };

  const handleSignOut = () => {
    // Clear tokens from localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('token'); // Also clear legacy token key if it exists
    
    // Clear state
    setIsAuthenticated(false);
    setUserEmail('');
    setCurrentScreen('welcome');
    setSelectedEvents([]);
    setSkippedEvents([]);
    setStarredEvents([]);
    setRouteEvents([]);
    setApiEvents([]);
    
    toast.success('Signed out successfully');
  };

  // Use only API events - no mock data fallback
  // Filter out skipped events
  const availableEvents = apiEvents.filter(e => !skippedEvents.includes(e.id));
  
  // Log API events status
  useEffect(() => {
    if (isAuthenticated && apiEvents.length > 0) {
      console.log(`[App] ✅ Using ${apiEvents.length} events from API`);
      console.log(`[App] Available events (after filtering skipped): ${availableEvents.length}`);
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.tsx:614',message:'Available events for MapScreen',data:{apiEventsCount:apiEvents.length,skippedCount:skippedEvents.length,availableCount:availableEvents.length,isMapScreen:currentScreen==='map'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      
      if (currentScreen === 'map') {
        console.log(`[App] MapScreen is active with ${availableEvents.length} events`);
      }
    }
    // Removed warning logs for no events - user doesn't want to see this notification
  }, [isAuthenticated, apiEvents.length, isLoadingEvents, availableEvents.length, currentScreen]);

  // Removed error toast when eventsError changes - user doesn't want to see toast banner
  // useEffect(() => {
  //   if (eventsError) {
  //     toast.error(`Failed to load events: ${eventsError}. Please check your connection and try refreshing.`);
  //   }
  // }, [eventsError]);

  // Removed warning toast for no events - user doesn't want to see this notification

  // Render screens based on authentication
  if (!isAuthenticated) {
    switch (currentScreen) {
      case 'welcome':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <WelcomeScreen onGetStarted={() => setCurrentScreen('access-code')} />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      case 'access-code':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <AccessCodeScreen
              onSubmit={handleAccessCodeSubmit}
              onBack={() => setCurrentScreen('welcome')}
            />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      case 'email-registration':
        return (
          <ThemeProvider attribute="class" defaultTheme="dark">
            <EmailRegistrationScreen
              onSubmit={handleEmailSubmit}
              onBack={() => setCurrentScreen('access-code')}
              accessCode={accessCode}
            />
            <Toaster 
              richColors 
              position="bottom-center"
            />
          </ThemeProvider>
        );
      default:
        return null;
    }
  }

  // Main app screens
  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      {currentScreen === 'events' && (
        <>
          <EventsListScreen
            events={availableEvents}
            onEventClick={handleEventClick}
            onSkipEvent={handleSkipEvent}
            onAddToRoute={handleAddToRoute}
            onSearch={() => setCurrentScreen('search')}
            currentTab={currentTab}
            onTabChange={handleTabChange}
            isOffline={isOffline}
            lastSync={lastSync}
            starredEvents={starredEvents}
            skippedEvents={skippedEvents.map(id => apiEvents.find(e => e.id === id)!).filter(Boolean)}
            onStarEvent={handleStarEvent}
            onUnstarEvent={handleUnstarEvent}
            onSignOut={handleSignOut}
            onSettingsClick={() => setCurrentScreen('settings')}
          />
        </>
      )}

      {currentScreen === 'event-detail' && selectedEvent && (
        <EventDetailScreen
          event={selectedEvent}
          onBack={() => setCurrentScreen('events')}
          onSkip={() => {
            handleSkipEvent(selectedEvent.id);
            setCurrentScreen('events');
          }}
          onAddToRoute={() => {
            handleAddToRoute(selectedEvent.id);
            setCurrentScreen('events');
          }}
          isInRoute={routeEvents.includes(selectedEvent.id)}
        />
      )}

      {currentScreen === 'map' && (
        <MapScreen
          events={availableEvents}
          routeEvents={routeEvents}
          onEventClick={handleEventClick}
          onRemoveFromRoute={handleRemoveFromRoute}
          onOptimizeRoute={handleOptimizeRoute}
          onFindNearestEvent={() => setCurrentScreen('nearest-event')}
          currentTab={currentTab}
          onTabChange={handleTabChange}
          onSignOut={handleSignOut}
          onSettingsClick={() => setCurrentScreen('settings')}
        />
      )}

      {currentScreen === 'plan' && (
        <RoutePlanningScreen
          events={availableEvents}
          selectedEvents={routeEvents}
          onToggleEvent={(eventId) => {
            if (routeEvents.includes(eventId)) {
              handleRemoveFromRoute(eventId);
            } else {
              handleAddToRoute(eventId);
            }
          }}
          onSelectAll={handleSelectAllEvents}
          onDeselectAll={handleDeselectAllEvents}
          onOptimizeRoute={handleOptimizeRoute}
          onViewOnMap={() => setCurrentScreen('map')}
          currentTab={currentTab}
          onTabChange={handleTabChange}
          onSignOut={handleSignOut}
          onSettingsClick={() => setCurrentScreen('settings')}
        />
      )}

      {currentScreen === 'notifications' && (
        <NotificationsScreen
          events={availableEvents}
          routeEvents={routeEvents}
          onEventClick={handleEventClick}
          currentTab={currentTab}
          onTabChange={handleTabChange}
          onSignOut={handleSignOut}
          onSettingsClick={() => setCurrentScreen('settings')}
        />
      )}

      {currentScreen === 'settings' && (
        <SettingsScreen
          userEmail={userEmail}
          onSignOut={handleSignOut}
          onBack={() => setCurrentScreen('events')}
          skippedEvents={skippedEvents.map(id => apiEvents.find(e => e.id === id)!).filter(Boolean)}
          onRestoreEvent={async (eventId) => {
            try {
              const token = localStorage.getItem('authToken') || localStorage.getItem('token');
              if (!token) {
                toast.error('Please log in to restore events');
                return;
              }

              const response = await apiFetch('/user/restore-event', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ eventId }),
              });

              if (response.ok) {
                setSkippedEvents(skippedEvents.filter(id => id !== eventId));
                toast.success('Event restored');
              } else {
                const errorData = await response.json().catch(() => ({ error: 'Failed to restore event' }));
                toast.error(errorData.error || 'Failed to restore event');
              }
            } catch (err: any) {
              console.error('Error restoring event:', err);
              toast.error('Failed to restore event. Please try again.');
            }
          }}
          lastSync={lastSync}
          onSyncNow={async () => {
            const syncToastId = toast.info('Syncing events from Google Calendar...');
            
            try {
              const token = localStorage.getItem('authToken') || localStorage.getItem('token');
              if (!token) {
                toast.error('Please log in to sync events');
                return;
              }

              const response = await apiFetch('/calendar/sync', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                },
              });

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Failed to sync events' }));
                throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
              }

              const data = await response.json();
              toast.dismiss(syncToastId);
              
              // Refresh events after sync
              await fetchEvents();
              
              setLastSync(new Date());
              toast.success(`Sync complete! ${data.synced || 0} events synced, ${data.updated || 0} updated`);
            } catch (err: any) {
              console.error('Error syncing events:', err);
              toast.dismiss(syncToastId);
              toast.error(err.message || 'Failed to sync events. Please try again.');
            }
          }}
        />
      )}

      {currentScreen === 'search' && (
        <SearchScreen
          events={availableEvents}
          onEventClick={handleEventClick}
          onBack={() => setCurrentScreen('events')}
          onSkipEvent={handleSkipEvent}
          onAddToRoute={handleAddToRoute}
        />
      )}

      {currentScreen === 'conflict-resolution' && conflictingEvents && (
        <ConflictResolutionScreen
          event1={conflictingEvents[0]}
          event2={conflictingEvents[1]}
          onKeepEvent={(eventId) => {
            const otherEventId = conflictingEvents[0].id === eventId
              ? conflictingEvents[1].id
              : conflictingEvents[0].id;
            handleRemoveFromRoute(otherEventId);
            setCurrentScreen('plan');
            toast.success('Conflict resolved');
          }}
          onSkipBoth={() => {
            handleRemoveFromRoute(conflictingEvents[0].id);
            handleRemoveFromRoute(conflictingEvents[1].id);
            setCurrentScreen('plan');
            toast.success('Both events removed from route');
          }}
          onBack={() => setCurrentScreen('plan')}
        />
      )}

      {currentScreen === 'nearest-event' && (
        <NearestEventScreen
          events={availableEvents}
          onEventClick={handleEventClick}
          onBack={() => setCurrentScreen('map')}
          onNavigate={(eventId) => {
            handleAddToRoute(eventId);
            toast.success('Navigation started');
          }}
        />
      )}

      <Toaster 
        richColors 
        position="bottom-center"
      />
    </ThemeProvider>
  );
}

export default App;