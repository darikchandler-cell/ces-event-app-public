import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, withTiming, interpolate, Easing } from 'react-native-reanimated';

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
import { ToastProvider } from './contexts/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { analytics } from './services/analytics';

// Transitions
import { defaultScreenOptions, fadeTransition, modalTransition } from './utils/transitions';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Initialize analytics
analytics.initialize();

// Animated tab bar icon component
const AnimatedTabIcon = ({ focused, route, color, size }: any) => {
  const scale = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: withTiming(focused ? 1.15 : 1, {
            duration: 250,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1),
          }),
        },
      ],
    };
  });

  const opacity = useAnimatedStyle(() => {
    return {
      opacity: withTiming(focused ? 1 : 0.6, {
        duration: 250,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      }),
    };
  });

  return (
    <Animated.View style={[scale, opacity]}>
      {getTabIcon(route.name.toLowerCase(), color, size)}
    </Animated.View>
  );
};

function MainTabs() {
  const { theme } = useTheme();
  const isDark = theme.colors.background === '#111827';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false, // Hide labels, show only icons
        tabBarActiveTintColor: '#3b82f6', // Updated to match Figma blue-600
        tabBarInactiveTintColor: isDark ? '#9ca3af' : '#6b7280',
        tabBarStyle: {
          backgroundColor: isDark ? '#1f2937' : '#ffffff',
          borderTopColor: isDark ? '#374151' : '#e5e7eb',
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
        },
        tabBarIcon: ({ color, size, focused }) => (
          <AnimatedTabIcon focused={focused} route={route} color={color} size={size} />
        ),
        // Smooth tab transitions
        animationEnabled: true,
        lazy: true,
        tabBarHideOnKeyboard: true,
        tabBarAnimationEnabled: true,
      })}
    >
      <Tab.Screen 
        name="Events" 
        component={EventsListScreen}
      />
      <Tab.Screen 
        name="Map" 
        component={MapScreen}
      />
      <Tab.Screen 
        name="Plan" 
        component={RoutePlanningScreen}
      />
      <Tab.Screen 
        name="Notifications" 
        component={NotificationsScreen}
      />
    </Tab.Navigator>
  );
}

// Tab icon mapping
const getTabIcon = (name: string, color: string, size: number) => {
  const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
    events: 'calendar-outline',
    map: 'map-outline',
    plan: 'navigate-outline',
    notifications: 'notifications-outline',
    calendar: 'calendar-outline',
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
      <Stack.Navigator screenOptions={defaultScreenOptions}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen 
              name="Welcome" 
              component={WelcomeScreen}
              options={{
                ...fadeTransition,
                gestureEnabled: false,
              }}
            />
            <Stack.Screen 
              name="AccessCode" 
              component={AccessCodeScreen}
              options={defaultScreenOptions}
            />
            <Stack.Screen 
              name="EmailRegistration" 
              component={EmailRegistrationScreen}
              options={defaultScreenOptions}
            />
            <Stack.Screen 
              name="EmailSignIn" 
              component={EmailSignInScreen}
              options={defaultScreenOptions}
            />
          </>
        ) : (
          <>
            <Stack.Screen 
              name="MainTabs" 
              component={MainTabs}
              options={{
                ...fadeTransition,
                gestureEnabled: false,
              }}
            />
            <Stack.Screen 
              name="Search" 
              component={require('./app/tabs/SearchScreen').default}
              options={defaultScreenOptions}
            />
            <Stack.Screen 
              name="NearestEvent" 
              component={require('./app/tabs/NearestEventScreen').default}
              options={defaultScreenOptions}
            />
            <Stack.Screen 
              name="EventDetail" 
              component={require('./app/tabs/EventDetailScreen').default}
              options={modalTransition}
            />
            <Stack.Screen 
              name="ConflictResolution" 
              component={require('./app/tabs/ConflictResolutionScreen').default}
              options={modalTransition}
            />
            <Stack.Screen 
              name="Settings" 
              component={SettingsScreen}
              options={defaultScreenOptions}
            />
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
          <ToastProvider>
            <AuthProvider>
              <AppNavigator />
              <StatusBar style="auto" />
            </AuthProvider>
          </ToastProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
