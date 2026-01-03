import React, { createContext, useContext, useState, useEffect } from 'react';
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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
    try {
      console.log('🔐 Checking authentication...');
      
      // Test storage first to make sure it's working
      const storageWorking = await storage.testStorage();
      if (!storageWorking) {
        console.warn('⚠️ Storage test failed, but continuing...');
      }
      
      const token = await storage.getItem('authToken');
      const refreshToken = await storage.getItem('refreshToken');
      
      console.log('📦 Token exists:', !!token, token ? `(${token.substring(0, 20)}...)` : '');
      console.log('📦 Refresh token exists:', !!refreshToken, refreshToken ? `(${refreshToken.substring(0, 20)}...)` : '');

      if (token) {
        // Verify token with backend
        console.log('✅ Verifying token with backend...');
        try {
          const userData = await authService.verifyToken(token);
          if (userData) {
            console.log('✅ Token is valid, user authenticated:', userData.email);
            setUser(userData);
            setIsAuthenticated(true);
            return; // Success, exit early
          } else {
            console.log('⚠️ Token verification returned null, attempting refresh...');
          }
        } catch (verifyError: any) {
          // If it's a 401, token is expired - try refresh
          // If it's a network error, still try refresh but don't fail completely
          if (verifyError?.statusCode === 401 || verifyError?.message?.includes('401')) {
            console.log('⚠️ Token expired (401), attempting refresh...');
          } else {
            console.log('⚠️ Token verification error (might be network), attempting refresh...', verifyError);
          }
        }
        
        // Token is invalid or verification failed, try to refresh
        const refreshed = await refreshAuthToken();
        if (refreshed) {
          console.log('✅ Successfully refreshed token');
        } else {
          // If refresh failed but we still have a token, try to use it anyway
          // (might be a network issue, token might still work)
          console.log('⚠️ Refresh failed, but keeping existing token for now');
          // Don't set isAuthenticated to false here - let the API calls handle it
          // This way if it's just a network issue, user can still use the app
        }
      } else if (refreshToken) {
        // No access token, but we have refresh token - try to refresh
        console.log('🔄 No access token, but refresh token exists. Attempting refresh...');
        const refreshed = await refreshAuthToken();
        if (!refreshed) {
          console.log('❌ Refresh failed, user needs to sign in');
        }
      } else {
        console.log('ℹ️ No tokens found, user not authenticated');
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('❌ Auth check failed with error:', error);
      // Don't clear tokens on unexpected errors - might be network issue
      // Only clear if we're certain they're invalid
      const hasTokens = await storage.getItem('authToken') || await storage.getItem('refreshToken');
      if (!hasTokens) {
        setIsAuthenticated(false);
      }
    } finally {
      console.log('🏁 Auth check complete, isLoading = false');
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


