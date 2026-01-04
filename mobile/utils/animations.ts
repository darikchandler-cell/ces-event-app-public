import React from 'react';
import { useSharedValue, useAnimatedStyle, withTiming, withSpring, Easing } from 'react-native-reanimated';

/**
 * Standard animation durations
 */
export const ANIMATION_DURATION = {
  QUICK: 150, // Button presses
  NORMAL: 250, // State changes
  SLOW: 350, // Screen transitions
} as const;

/**
 * Standard easing curves (Material Design)
 */
export const EASING = {
  STANDARD: Easing.bezier(0.4, 0.0, 0.2, 1),
  DECELERATE: Easing.bezier(0.0, 0.0, 0.2, 1),
  ACCELERATE: Easing.bezier(0.4, 0.0, 1, 1),
  SHARP: Easing.bezier(0.4, 0.0, 0.6, 1),
} as const;

/**
 * Standard spring configurations
 */
export const SPRING_CONFIG = {
  GENTLE: {
    damping: 15,
    stiffness: 150,
  },
  BOUNCY: {
    damping: 10,
    stiffness: 200,
  },
  SMOOTH: {
    damping: 20,
    stiffness: 100,
  },
} as const;

/**
 * Hook for smooth press feedback animations
 * Returns animated style and press handlers
 */
export const usePressAnimation = (scale: number = 0.95, duration: number = ANIMATION_DURATION.QUICK) => {
  const pressed = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: withTiming(pressed.value ? scale : 1, {
            duration,
            easing: EASING.STANDARD,
          }),
        },
      ],
      opacity: withTiming(pressed.value ? 0.8 : 1, {
        duration,
        easing: EASING.STANDARD,
      }),
    };
  });

  const pressHandlers = {
    onPressIn: () => {
      pressed.value = true;
    },
    onPressOut: () => {
      pressed.value = false;
    },
  };

  return { animatedStyle, pressHandlers };
};

/**
 * Hook for fade-in animations
 */
export const useFadeInAnimation = (
  delay: number = 0,
  duration: number = ANIMATION_DURATION.NORMAL
) => {
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    opacity.value = withTiming(1, {
      duration,
      easing: EASING.DECELERATE,
    });
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  return animatedStyle;
};

/**
 * Hook for slide animations (up/down)
 */
export const useSlideAnimation = (
  direction: 'up' | 'down' = 'up',
  distance: number = 50,
  delay: number = 0,
  duration: number = ANIMATION_DURATION.NORMAL
) => {
  const translateY = useSharedValue(direction === 'up' ? distance : -distance);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      translateY.value = withSpring(0, SPRING_CONFIG.GENTLE);
      opacity.value = withTiming(1, {
        duration,
        easing: EASING.DECELERATE,
      });
    }, delay);

    return () => clearTimeout(timer);
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
      opacity: opacity.value,
    };
  });

  return animatedStyle;
};

/**
 * Hook for scale animations
 */
export const useScaleAnimation = (
  initialScale: number = 0.9,
  delay: number = 0,
  duration: number = ANIMATION_DURATION.NORMAL
) => {
  const scale = useSharedValue(initialScale);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      scale.value = withSpring(1, SPRING_CONFIG.GENTLE);
      opacity.value = withTiming(1, {
        duration,
        easing: EASING.DECELERATE,
      });
    }, delay);

    return () => clearTimeout(timer);
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    };
  });

  return animatedStyle;
};

/**
 * Hook for conditional visibility animations (fade + slide)
 */
export const useVisibilityAnimation = (
  visible: boolean,
  direction: 'up' | 'down' = 'up',
  distance: number = 20
) => {
  const opacity = useSharedValue(visible ? 1 : 0);
  const translateY = useSharedValue(visible ? 0 : (direction === 'up' ? distance : -distance));

  React.useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, {
      duration: ANIMATION_DURATION.NORMAL,
      easing: EASING.STANDARD,
    });
    translateY.value = withTiming(visible ? 0 : (direction === 'up' ? distance : -distance), {
      duration: ANIMATION_DURATION.NORMAL,
      easing: EASING.STANDARD,
    });
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    };
  });

  return animatedStyle;
};

/**
 * Hook for state-based color transitions
 */
export const useColorTransition = (
  active: boolean,
  activeColor: string,
  inactiveColor: string,
  duration: number = ANIMATION_DURATION.NORMAL
) => {
  const colorProgress = useSharedValue(active ? 1 : 0);

  React.useEffect(() => {
    colorProgress.value = withTiming(active ? 1 : 0, {
      duration,
      easing: EASING.STANDARD,
    });
  }, [active]);

  // Note: Color interpolation requires a helper function
  // For now, we'll return the progress value and handle color in component
  return colorProgress;
};

