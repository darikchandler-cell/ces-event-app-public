import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import AnimatedModal from './AnimatedModal';
import { Event } from '../types';
import { format } from 'date-fns';
import { usePressAnimation, ANIMATION_DURATION } from '../utils/animations';

interface EventPreviewPopupProps {
  event: Event | null;
  visible: boolean;
  onClose: () => void;
  onView: () => void;
  isDark?: boolean;
}

export default function EventPreviewPopup({
  event,
  visible,
  onClose,
  onView,
  isDark = false,
}: EventPreviewPopupProps) {
  if (!event) return null;

  const formatStartTime = (date: Date) => {
    return format(date, 'EEEE, MMMM d • h:mm a');
  };

  const handleView = () => {
    onView();
    onClose();
  };

  return (
    <AnimatedModal
      visible={visible}
      onClose={onClose}
      animationType="scale"
      overlayOpacity={0.5}
      contentStyle={styles.modalContent}
    >
      <View style={[styles.container, isDark && styles.containerDark]}>
        <View style={styles.header}>
          <Text style={[styles.title, isDark && styles.titleDark]} numberOfLines={2}>
            {event.title}
          </Text>
        </View>

        <View style={styles.timeContainer}>
          <Ionicons name="time-outline" size={18} color={isDark ? '#9ca3af' : '#6b7280'} />
          <Text style={[styles.timeText, isDark && styles.timeTextDark]}>
            {formatStartTime(new Date(event.startTime))}
          </Text>
        </View>

        <View style={styles.actions}>
          <AnimatedButton
            style={[styles.closeButton, isDark && styles.closeButtonDark]}
            onPress={onClose}
          >
            <Text style={[styles.closeButtonText, isDark && styles.closeButtonTextDark]}>
              Close
            </Text>
          </AnimatedButton>
          <AnimatedButton style={styles.viewButton} onPress={handleView}>
            <Text style={styles.viewButtonText}>View</Text>
          </AnimatedButton>
        </View>
      </View>
    </AnimatedModal>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    width: '85%',
    maxWidth: 400,
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  containerDark: {
    backgroundColor: '#1e2a3a',
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 28,
  },
  titleDark: {
    color: '#ffffff',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
    paddingVertical: 8,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  timeTextDark: {
    color: '#9ca3af',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  closeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  closeButtonDark: {
    backgroundColor: '#374151',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  closeButtonTextDark: {
    color: '#d1d5db',
  },
  viewButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
});

// Animated button component with press feedback
function AnimatedButton({ style, onPress, children }: { style: any; onPress: () => void; children: React.ReactNode }) {
  const { animatedStyle, pressHandlers } = usePressAnimation(0.95, ANIMATION_DURATION.QUICK);

  return (
    <Pressable onPress={onPress} {...pressHandlers}>
      <Animated.View style={[style, animatedStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

