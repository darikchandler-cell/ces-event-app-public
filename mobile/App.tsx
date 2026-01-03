import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Screens
import WelcomeScreen from './app/auth/WelcomeScreen';
import AccessCodeScreen from './app/auth/AccessCodeScreen';
import EmailRegistrationScreen from './app/auth/EmailRegistrationScreen';
import EmailSignInScreen from './app/auth/EmailSignInScreen';

// Tab Screens
import EventsListScreen from './app/tabs/EventsListScreen';
import MapScreen from './app/tabs/MapScreen';
import RoutePlanningScreen from './app/tabs/RoutePlanningScreen';
import NotificationsScreen from './app/tabs/NotificationsScreen';
import SettingsScreen from './app/tabs/SettingsScreen';

// Context
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { analytics } from './services/analytics';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Initialize analytics
analytics.initialize();

function MainTabs() {
  const { theme } = useTheme();
  const isDark = theme.colors.background === '#111827';

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false, // Hide labels, show only icons
        tabBarActiveTintColor: '#3b82f6', // Updated to match Figma blue-600
        tabBarInactiveTintColor: isDark ? '#9ca3af' : '#6b7280',
        tabBarStyle: {
          backgroundColor: isDark ? '#1f2937' : '#ffffff',
          borderTopColor: isDark ? '#374151' : '#e5e7eb',
        },
      }}
    >
      <Tab.Screen 
        name="Events" 
        component={EventsListScreen}
        options={{
          tabBarIcon: ({ color, size }) => getTabIcon('calendar', color, size),
        }}
      />
      <Tab.Screen 
        name="Map" 
        component={MapScreen}
        options={{
          tabBarIcon: ({ color, size }) => getTabIcon('map', color, size),
        }}
      />
      <Tab.Screen 
        name="Plan" 
        component={RoutePlanningScreen}
        options={{
          tabBarIcon: ({ color, size }) => getTabIcon('route', color, size),
        }}
      />
      <Tab.Screen 
        name="Notifications" 
        component={NotificationsScreen}
        options={{
          tabBarIcon: ({ color, size }) => getTabIcon('bell', color, size),
        }}
      />
    </Tab.Navigator>
  );
}

// Tab icon mapping
const getTabIcon = (name: string, color: string, size: number) => {
  const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
    calendar: 'calendar-outline',
    map: 'map-outline',
    route: 'navigate-outline',
    bell: 'notifications-outline',
  };
  return <Ionicons name={iconMap[name] || 'help-outline'} size={size} color={color} />;
};

function AppNavigator() {
  const { isAuthenticated, isLoading } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return null; // Show splash screen
  }

  return (
    <NavigationContainer
      theme={{
        dark: theme.colors.background === '#111827',
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.border,
          notification: theme.colors.primary,
        },
        fonts: {
          regular: {
            fontFamily: 'System',
            fontWeight: '400' as const,
          },
          medium: {
            fontFamily: 'System',
            fontWeight: '500' as const,
          },
          bold: {
            fontFamily: 'System',
            fontWeight: '700' as const,
          },
          heavy: {
            fontFamily: 'System',
            fontWeight: '900' as const,
          },
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="AccessCode" component={AccessCodeScreen} />
            <Stack.Screen name="EmailRegistration" component={EmailRegistrationScreen} />
            <Stack.Screen name="EmailSignIn" component={EmailSignInScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Search" component={require('./app/tabs/SearchScreen').default} />
            <Stack.Screen name="NearestEvent" component={require('./app/tabs/NearestEventScreen').default} />
            <Stack.Screen name="EventDetail" component={require('./app/tabs/EventDetailScreen').default} />
            <Stack.Screen name="ConflictResolution" component={require('./app/tabs/ConflictResolutionScreen').default} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <SafeAreaProvider>
          <AuthProvider>
            <AppNavigator />
      <StatusBar style="auto" />
          </AuthProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
