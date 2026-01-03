import React from 'react';
import Animated from 'react-native-reanimated';
import { useListItemAnimation } from '../utils/listAnimations';
import EventCard from './EventCard';
import { Event } from '../types';

interface AnimatedEventCardProps {
  event: Event;
  index: number;
  onPress?: () => void;
  onSkip?: () => void;
  onAddToRoute?: () => void;
  onStar?: () => void;
  showDistance?: boolean;
  distance?: number;
  isSelected?: boolean;
  compact?: boolean;
  showActions?: boolean;
}

export default function AnimatedEventCard({
  event,
  index,
  ...props
}: AnimatedEventCardProps) {
  const animatedStyle = useListItemAnimation(index);

  return (
    <Animated.View style={animatedStyle}>
      <EventCard event={event} {...props} />
    </Animated.View>
  );
}


