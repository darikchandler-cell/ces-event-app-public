import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { authService } from '../services/auth';
import { storage } from '../utils/storage';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any | null;
  login: (email: string, accessCode?: string) => Promise<void>;
  register: (email: string, accessCode: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuthToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Synchronously check for tokens on web platform to set initial auth state
 * This prevents the welcome screen flash on page refresh
 */
const getInitialAuthState = (): boolean => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const token = localStorage.getItem('authToken');
      const refreshToken = localStorage.getItem('refreshToken');
      const hasTokens = !!(token || refreshToken);
      if (hasTokens) {
        console.log('🔍 Initial sync check: Tokens found in localStorage');
      }
      return hasTokens;
    } catch (e) {
      console.warn('⚠️ Initial sync check failed:', e);
      return false;
    }
  }
  return false;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(getInitialAuthState());
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any | null>(null);

  // Define refreshAuthToken first so it can be used in checkAuth
  const refreshAuthToken = async (): Promise<boolean> => {
    try {
      const refreshToken = await storage.getItem('refreshToken');
      if (!refreshToken) {
        console.log('❌ No refresh token found');
        return false;
      }

      console.log('🔄 Attempting to refresh token...');
      const result = await authService.refreshToken(refreshToken);
      
      // Store new tokens with verification
      console.log('💾 Storing new access token...');
      await storage.setItem('authToken', result.token);
      console.log('💾 Storing new refresh token...');
      await storage.setItem('refreshToken', result.refreshToken);
      
      // Wait for storage to settle
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verify tokens were stored
      const storedToken = await storage.getItem('authToken');
      const storedRefreshToken = await storage.getItem('refreshToken');
      
      if (storedToken === result.token && storedRefreshToken === result.refreshToken) {
        console.log('✅ New tokens stored and verified');
        setUser(result.user);
        setIsAuthenticated(true);
        return true;
      } else {
        console.error('❌ Failed to verify refreshed tokens!');
        throw new Error('Failed to verify refreshed tokens');
      }
    } catch (error: any) {
      console.error('❌ Token refresh failed:', error);
      // Only clear tokens if it's a 401 (unauthorized) - means refresh token is invalid
      // For other errors (network, 500, etc.), keep tokens and let user try again
      if (error?.statusCode === 401 || error?.message?.includes('401')) {
        console.log('🔄 Refresh token is invalid, clearing tokens');
        await storage.removeItem('authToken');
        await storage.removeItem('refreshToken');
        setUser(null);
        setIsAuthenticated(false);
      } else {
        console.log('⚠️ Refresh failed but keeping tokens (might be network issue)');
        // Keep tokens - might be a temporary network issue
      }
      return false;
    }
  };

  const checkAuth = async () => {
    console.log('🔐 [checkAuth] Starting authentication check...');
    
    // Declare tokens outside try block so they're accessible in catch block
    let token: string | null = null;
    let refreshToken: string | null = null;
    
    try {
      // Check storage availability first
      console.log('🔍 [checkAuth] Checking storage availability...');
      let storageAvailable = false;
      try {
        storageAvailable = await storage.testStorage();
        if (storageAvailable) {
          console.log('✅ [checkAuth] Storage is available');
        } else {
          console.warn('⚠️ [checkAuth] Storage test failed, but continuing...');
        }
      } catch (storageTestError) {
        console.error('❌ [checkAuth] Storage test error:', storageTestError);
        // Continue anyway - might still be able to read tokens
      }
      
      // Get tokens from storage
      console.log('🔍 [checkAuth] Retrieving tokens from storage...');
      
      try {
        token = await storage.getItem('authToken');
        console.log('📦 [checkAuth] Access token retrieved:', !!token, token ? `(${token.substring(0, 20)}...)` : 'null');
      } catch (tokenError) {
        console.error('❌ [checkAuth] Error getting access token:', tokenError);
        // Continue to check refresh token
      }
      
      try {
        refreshToken = await storage.getItem('refreshToken');
        console.log('📦 [checkAuth] Refresh token retrieved:', !!refreshToken, refreshToken ? `(${refreshToken.substring(0, 20)}...)` : 'null');
      } catch (refreshTokenError) {
        console.error('❌ [checkAuth] Error getting refresh token:', refreshTokenError);
        // Continue with what we have
      }

      // CRITICAL: If we have ANY tokens, we MUST authenticate the user
      // This ensures session persistence across app refreshes
      if (token || refreshToken) {
        // First, set authenticated immediately to prevent logout
        // This ensures the user stays logged in even if verification fails temporarily
        setIsAuthenticated(true);
        console.log('✅ Tokens found - user authenticated (session restored)');
        
        // Try to verify the token first to get fresh user data
        if (token) {
          console.log('🔄 Verifying token with backend...');
          try {
            const userData = await authService.verifyToken(token);
            if (userData) {
              console.log('✅ Token is valid, user data restored:', userData.email);
              setUser(userData);
              setIsLoading(false);
              return; // Success with user data, exit early
            }
          } catch (verifyError: any) {
            // If it's a 401, token is expired - we'll try refresh below
            if (verifyError?.statusCode === 401 || verifyError?.message?.includes('401')) {
              console.log('⚠️ Token expired (401), will attempt refresh...');
            } else {
              // Network error or other issue - keep authenticated, API calls will handle refresh
              console.log('⚠️ Token verification error (network issue?), keeping authenticated:', verifyError?.message);
            }
          }
        }
        
        // If we have a refresh token, try to refresh (in case access token is expired)
        if (refreshToken) {
          console.log('🔄 Attempting to refresh token...');
          const refreshed = await refreshAuthToken();
          if (refreshed) {
            console.log('✅ Successfully refreshed token and restored user data');
            setIsLoading(false);
            return; // Already set authenticated and user in refreshAuthToken
          } else {
            // Refresh failed - check if tokens still exist
            // If refreshAuthToken cleared them (401), we should log out
            const stillHasToken = await storage.getItem('authToken');
            const stillHasRefreshToken = await storage.getItem('refreshToken');
            
            if (!stillHasToken && !stillHasRefreshToken) {
              // Tokens were cleared (likely 401), user should be logged out
              console.log('⚠️ Refresh failed and tokens were cleared - user logged out');
              setIsAuthenticated(false);
              setUser(null);
              setIsLoading(false);
              return;
            }
            
            // Refresh failed but tokens still exist (network error, etc.)
            // Keep authenticated - the token might still be valid, or API calls will handle refresh
            console.log('⚠️ Refresh failed, but tokens still exist - keeping authenticated (will refresh on API calls if needed)');
            // Try to get user data from token if possible (even if expired, we can decode it)
            if (stillHasToken) {
              try {
                // Decode token without verification to get user ID (for fallback)
                const tokenParts = stillHasToken.split('.');
                if (tokenParts.length === 3) {
                  const payload = JSON.parse(atob(tokenParts[1]));
                  console.log('📋 Token payload decoded, user ID:', payload.userId);
                  // Keep authenticated - user data will be populated by API calls
                }
              } catch (e) {
                // Ignore decode errors
              }
            }
          }
        }
        
        // At this point, we're authenticated but might not have user data
        // This is OK - API calls will populate user data or trigger refresh
        console.log('✅ Session restored - authenticated with tokens');
      } else {
        // No tokens at all - user needs to sign in
        console.log('ℹ️ No tokens found, user not authenticated');
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      // Comprehensive error handling - log everything
      console.error('❌ [checkAuth] Auth check failed with error:', error);
      console.error('❌ [checkAuth] Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        name: error instanceof Error ? error.name : undefined,
      });
      
      // On error, check if we have tokens - if yes, authenticate anyway
      // This handles cases where storage might be slow or network is down
      // CRITICAL: Never log out if tokens exist, even on errors
      console.log('🔍 [checkAuth] Attempting recovery - checking for tokens...');
      
      // First, use tokens we already retrieved (if any)
      if (token || refreshToken) {
        console.log('✅ [checkAuth] Recovery: Using tokens already retrieved - KEEPING USER AUTHENTICATED');
        setIsAuthenticated(true);
      } else {
        // If we don't have tokens from earlier, try to get them again
        try {
          const hasToken = await storage.getItem('authToken');
          const hasRefreshToken = await storage.getItem('refreshToken');
          
          console.log('🔍 [checkAuth] Recovery check - tokens found:', {
            accessToken: !!hasToken,
            refreshToken: !!hasRefreshToken,
          });
          
          if (hasToken || hasRefreshToken) {
            console.log('✅ [checkAuth] Recovery: Tokens exist - KEEPING USER AUTHENTICATED');
            setIsAuthenticated(true);
            // Don't clear user - keep existing state if available
          } else {
            console.log('ℹ️ [checkAuth] Recovery: No tokens found - user not authenticated');
            setIsAuthenticated(false);
            setUser(null);
          }
        } catch (storageError) {
          console.error('❌ [checkAuth] Recovery: Error checking storage:', storageError);
          // Even on storage error, if we had tokens before, keep authenticated
          // This prevents logout on temporary storage issues
          if (token || refreshToken) {
            console.log('✅ [checkAuth] Recovery: Storage error but had tokens - KEEPING USER AUTHENTICATED');
            setIsAuthenticated(true);
          } else {
            console.log('ℹ️ [checkAuth] Recovery: No tokens and storage error - user not authenticated');
            setIsAuthenticated(false);
            setUser(null);
          }
        }
      }
    } finally {
      // ALWAYS set loading to false, no matter what happens
      console.log('🏁 [checkAuth] Authentication check complete, setting isLoading = false');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email: string, accessCode?: string) => {
    try {
      console.log('🔐 Starting login...');
      const result = await authService.login(email, accessCode);
      console.log('✅ Login API call successful, storing tokens...');
      
      // Store tokens with retry logic (handled in storage.setItem)
      console.log('💾 Storing access token...');
      await storage.setItem('authToken', result.token);
      console.log('💾 Storing refresh token...');
      await storage.setItem('refreshToken', result.refreshToken);
      
      // Wait a moment for storage to settle (especially on native)
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verify tokens were stored correctly
      console.log('🔍 Verifying tokens were stored...');
      const storedToken = await storage.getItem('authToken');
      const storedRefreshToken = await storage.getItem('refreshToken');
      
      console.log('📦 Stored token exists:', !!storedToken, storedToken ? `(${storedToken.substring(0, 20)}...)` : '');
      console.log('📦 Stored refresh token exists:', !!storedRefreshToken, storedRefreshToken ? `(${storedRefreshToken.substring(0, 20)}...)` : '');
      
      // Verify tokens match what we tried to store
      const tokenMatches = storedToken === result.token;
      const refreshTokenMatches = storedRefreshToken === result.refreshToken;
      
      if (storedToken && storedRefreshToken && tokenMatches && refreshTokenMatches) {
        console.log('✅ Tokens stored and verified successfully');
        setUser(result.user);
        setIsAuthenticated(true);
      } else {
        console.error('❌ Token verification failed!');
        console.error('  Token matches:', tokenMatches);
        console.error('  Refresh token matches:', refreshTokenMatches);
        throw new Error('Failed to store or verify authentication tokens');
      }
    } catch (error) {
      console.error('❌ Login failed:', error);
      // Clear any partially stored tokens
      try {
        await storage.removeItem('authToken');
        await storage.removeItem('refreshToken');
      } catch (clearError) {
        console.error('Failed to clear tokens after login error:', clearError);
      }
      throw error;
    }
  };

  const register = async (email: string, accessCode: string) => {
    try {
      console.log('📝 Starting registration...');
      const result = await authService.register(email, accessCode);
      console.log('✅ Registration API call successful, storing tokens...');
      
      // Store tokens with retry logic (handled in storage.setItem)
      console.log('💾 Storing access token...');
      await storage.setItem('authToken', result.token);
      console.log('💾 Storing refresh token...');
      await storage.setItem('refreshToken', result.refreshToken);
      
      // Wait a moment for storage to settle (especially on native)
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verify tokens were stored correctly
      console.log('🔍 Verifying tokens were stored...');
      const storedToken = await storage.getItem('authToken');
      const storedRefreshToken = await storage.getItem('refreshToken');
      
      console.log('📦 Stored token exists:', !!storedToken, storedToken ? `(${storedToken.substring(0, 20)}...)` : '');
      console.log('📦 Stored refresh token exists:', !!storedRefreshToken, storedRefreshToken ? `(${storedRefreshToken.substring(0, 20)}...)` : '');
      
      // Verify tokens match what we tried to store
      const tokenMatches = storedToken === result.token;
      const refreshTokenMatches = storedRefreshToken === result.refreshToken;
      
      if (storedToken && storedRefreshToken && tokenMatches && refreshTokenMatches) {
        console.log('✅ Tokens stored and verified successfully');
        setUser(result.user);
        setIsAuthenticated(true);
      } else {
        console.error('❌ Token verification failed!');
        console.error('  Token matches:', tokenMatches);
        console.error('  Refresh token matches:', refreshTokenMatches);
        throw new Error('Failed to store or verify authentication tokens');
      }
    } catch (error) {
      console.error('❌ Registration failed:', error);
      // Clear any partially stored tokens
      try {
        await storage.removeItem('authToken');
        await storage.removeItem('refreshToken');
      } catch (clearError) {
        console.error('Failed to clear tokens after registration error:', clearError);
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await storage.removeItem('authToken');
      await storage.removeItem('refreshToken');
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, register, logout, refreshAuthToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


