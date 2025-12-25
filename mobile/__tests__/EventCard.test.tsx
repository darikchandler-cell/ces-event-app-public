import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import EventCard from '../components/EventCard';
import { Event } from '../types';

// Mock date-fns
jest.mock('date-fns', () => ({
  format: jest.fn((date) => date.toString()),
  formatDistanceToNow: jest.fn(() => 'in 2 hours'),
}));

const mockEvent: Event = {
  id: '1',
  title: 'Test Event',
  location: 'Las Vegas Strip',
  address: '123 Main St',
  startTime: new Date('2024-01-15T10:00:00'),
  endTime: new Date('2024-01-15T12:00:00'),
  zone: 'central',
  description: 'Test description',
  lat: 36.1147,
  lng: -115.1728,
};

describe('EventCard', () => {
  it('renders event title correctly', () => {
    const { getByText } = render(<EventCard event={mockEvent} />);
    expect(getByText('Test Event')).toBeTruthy();
  });

  it('renders location correctly', () => {
    const { getByText } = render(<EventCard event={mockEvent} />);
    expect(getByText(/Las Vegas Strip/)).toBeTruthy();
  });

  it('calls onPress when card is pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(<EventCard event={mockEvent} onPress={onPress} />);
    fireEvent.press(getByText('Test Event'));
    expect(onPress).toHaveBeenCalled();
  });

  it('shows skip button when onSkip is provided', () => {
    const onSkip = jest.fn();
    const { getByText } = render(<EventCard event={mockEvent} onSkip={onSkip} />);
    expect(getByText('Skip')).toBeTruthy();
  });

  it('shows add to route button when onAddToRoute is provided', () => {
    const onAddToRoute = jest.fn();
    const { getByText } = render(<EventCard event={mockEvent} onAddToRoute={onAddToRoute} />);
    expect(getByText('Add to Route')).toBeTruthy();
  });

  it('displays distance when provided', () => {
    const { getByText } = render(
      <EventCard event={mockEvent} showDistance={true} distance={2.5} />
    );
    expect(getByText(/2.5 miles/)).toBeTruthy();
  });
});

