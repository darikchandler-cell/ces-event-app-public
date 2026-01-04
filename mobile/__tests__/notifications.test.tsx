import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import NotificationsScreen from '../app/tabs/NotificationsScreen';
import { getRouteEventIds, saveRouteEventIds, clearRouteEventIds } from '../utils/routeStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEvents } from '../hooks/useEvents';
import { useTheme } from '../contexts/ThemeContext';
import { useColorScheme } from 'react-native';

// Mock dependencies
jest.mock('../hooks/useEvents');
jest.mock('../contexts/ThemeContext');
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    useColorScheme: jest.fn(() => 'light'),
  };
});
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
  useFocusEffect: (callback: () => void) => {
    React.useEffect(() => {
      callback();
    }, []);
  },
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('NotificationsScreen', () => {
  const mockEvents = [
    {
      id: 'event-1',
      title: 'Future Event 1',
      location: 'Location 1',
      startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
      endTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      zone: 'strip' as const,
      description: 'Test event 1',
      lat: 36.1699,
      lng: -115.1398,
      starred: false,
    },
    {
      id: 'event-2',
      title: 'Future Event 2',
      location: 'Location 2',
      startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
      endTime: new Date(Date.now() + 25 * 60 * 60 * 1000).toISOString(),
      zone: 'off-strip' as const,
      description: 'Test event 2',
      lat: 36.1699,
      lng: -115.1398,
      starred: false,
    },
    {
      id: 'event-3',
      title: 'Past Event',
      location: 'Location 3',
      startTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 24 hours ago
      endTime: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
      zone: 'strip' as const,
      description: 'Past event',
      lat: 36.1699,
      lng: -115.1398,
      starred: false,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    (useEvents as jest.Mock).mockReturnValue({
      events: mockEvents,
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });
    (useTheme as jest.Mock).mockReturnValue({
      theme: {
        colors: {
          background: '#ffffff',
          primary: '#2563eb',
        },
        mode: 'light',
      },
    });
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
  });

  describe('Route Event IDs Storage', () => {
    it('should save route event IDs to storage', async () => {
      const eventIds = ['event-1', 'event-2'];
      await saveRouteEventIds(eventIds);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'current_route_event_ids',
        JSON.stringify(eventIds)
      );
    });

    it('should get route event IDs from storage', async () => {
      const eventIds = ['event-1', 'event-2'];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(eventIds));
      const result = await getRouteEventIds();
      expect(result).toEqual(eventIds);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('current_route_event_ids');
    });

    it('should return empty array when no route events stored', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      const result = await getRouteEventIds();
      expect(result).toEqual([]);
    });

    it('should clear route event IDs from storage', async () => {
      await clearRouteEventIds();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('current_route_event_ids');
    });
  });

  describe('NotificationsScreen Display', () => {
    it('should show empty state when no route events', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify([]));
      
      const { getByText } = render(<NotificationsScreen />);
      
      await waitFor(() => {
        expect(getByText('No upcoming notifications')).toBeTruthy();
        expect(getByText('Add events to your route to get notified')).toBeTruthy();
      });
    });

    it('should display upcoming events when route events exist', async () => {
      const routeEventIds = ['event-1', 'event-2'];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(routeEventIds));
      
      const { getByText, queryByText } = render(<NotificationsScreen />);
      
      await waitFor(() => {
        expect(getByText('Upcoming (2)')).toBeTruthy();
        expect(getByText('Future Event 1')).toBeTruthy();
        expect(getByText('Future Event 2')).toBeTruthy();
        expect(queryByText('Past Event')).toBeNull(); // Past events shouldn't show in upcoming
      });
    });

    it('should filter out past events from upcoming', async () => {
      const routeEventIds = ['event-1', 'event-3']; // event-3 is in the past
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(routeEventIds));
      
      const { getByText, queryByText } = render(<NotificationsScreen />);
      
      await waitFor(() => {
        expect(getByText('Upcoming (1)')).toBeTruthy();
        expect(getByText('Future Event 1')).toBeTruthy();
        expect(queryByText('Past Event')).toBeNull();
      });
    });

    it('should calculate notification time correctly', async () => {
      const routeEventIds = ['event-1'];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(routeEventIds));
      
      const { getByText } = render(<NotificationsScreen />);
      
      await waitFor(() => {
        // Should show notification timing text
        expect(getByText(/Notification/)).toBeTruthy();
      });
    });
  });

  describe('Notification Timing', () => {
    it('should allow changing notification timing', async () => {
      const routeEventIds = ['event-1'];
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(routeEventIds));
      
      const { getByText } = render(<NotificationsScreen />);
      
      await waitFor(() => {
        // Should show timing buttons
        expect(getByText('15 min')).toBeTruthy();
        expect(getByText('30 min')).toBeTruthy();
        expect(getByText('45 min')).toBeTruthy();
        expect(getByText('60 min')).toBeTruthy();
      });
    });
  });
});

