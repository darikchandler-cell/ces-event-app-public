import React from 'react';
import { Text, StyleSheet, ViewStyle, TextStyle, Pressable } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, interpolateColor } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { usePressAnimation, ANIMATION_DURATION, EASING } from '../utils/animations';

interface FilterButtonProps {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  activeIconColor?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function FilterButton({
  label,
  active,
  onPress,
  icon,
  iconColor = '#6b7280',
  activeIconColor = '#92400e',
  style,
  textStyle,
}: FilterButtonProps) {
  const { animatedStyle: pressStyle, pressHandlers } = usePressAnimation(0.95, ANIMATION_DURATION.QUICK);
  const activeProgress = useSharedValue(active ? 1 : 0);

  React.useEffect(() => {
    activeProgress.value = withTiming(active ? 1 : 0, {
      duration: ANIMATION_DURATION.NORMAL,
      easing: EASING.STANDARD,
    });
  }, [active]);

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      activeProgress.value,
      [0, 1],
      ['#ffffff', '#fef3c7']
    );
    const borderColor = interpolateColor(
      activeProgress.value,
      [0, 1],
      ['#e5e7eb', '#fbbf24']
    );

    return {
      backgroundColor,
      borderColor,
    };
  });

  const textAnimatedStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      activeProgress.value,
      [0, 1],
      ['#6b7280', '#92400e']
    );

    return {
      color,
    };
  });

  const iconColorValue = active ? activeIconColor : iconColor;

  return (
    <Pressable onPress={onPress} {...pressHandlers}>
      <Animated.View
        style={[
          styles.filterButton,
          containerAnimatedStyle,
          pressStyle,
          style,
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={iconColorValue}
            style={styles.icon}
          />
        )}
        <Animated.Text
          style={[
            styles.filterText,
            textAnimatedStyle,
            textStyle,
          ]}
        >
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  filterButtonActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  icon: {
    marginRight: 0,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterTextActive: {
    color: '#92400e',
  },
});


