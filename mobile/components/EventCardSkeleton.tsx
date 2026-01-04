import React from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, withDelay } from 'react-native-reanimated';
import SkeletonLoader from './SkeletonLoader';
import { useFadeInAnimation, ANIMATION_DURATION } from '../utils/animations';

export default function EventCardSkeleton({ index = 0 }: { index?: number }) {
  const animatedStyle = useFadeInAnimation(index * 50, ANIMATION_DURATION.NORMAL);

  return (
    <Animated.View style={[styles.card, animatedStyle]}>
      {/* Color border skeleton */}
      <View style={styles.colorBorder} />
      
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <SkeletonLoader width="70%" height={20} borderRadius={4} />
            <SkeletonLoader width="25%" height={16} borderRadius={4} style={styles.titleSpacer} />
          </View>
          <View style={styles.badgeContainer}>
            <SkeletonLoader width={60} height={24} borderRadius={12} />
          </View>
        </View>

        {/* Location */}
        <View style={styles.locationRow}>
          <SkeletonLoader width="80%" height={16} borderRadius={4} />
        </View>

        {/* Time and details */}
        <View style={styles.footer}>
          <SkeletonLoader width={100} height={16} borderRadius={4} />
          <SkeletonLoader width={120} height={16} borderRadius={4} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  colorBorder: {
    width: 4,
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  content: {
    flex: 1,
    padding: 16,
    paddingLeft: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleRow: {
    flex: 1,
    marginRight: 8,
  },
  titleSpacer: {
    marginTop: 4,
  },
  badgeContainer: {
    alignItems: 'flex-end',
  },
  locationRow: {
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
});

